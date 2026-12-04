// Clean-browser check of what the site stores in the browser, compared with
// Datenschutz sections 4-5 (cookies, local storage, service worker, Cloudflare
// Web Analytics). Runs only in GitHub Actions (.github/workflows/privacy-storage-check.yml).
//
// Usage: node scripts/privacy-storage-check.mjs <base-url> <expect-rum: true|false>
// Writes privacy-storage-report.json and exits 1 if anything differs from the text.

import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const base = (process.argv[2] || "").replace(/\/$/, "");
const expectRum = process.argv[3] === "true";
if (!/^https:\/\//.test(base)) {
  console.error("usage: privacy-storage-check.mjs <https-base-url> <expect-rum>");
  process.exit(2);
}
const host = new URL(base).host;
const DAY = 24 * 60 * 60;
// Hosts the text allows the page to contact: our own host and Cloudflare Web Analytics.
const ALLOWED_HOSTS = new Set([host, "static.cloudflareinsights.com", "cloudflareinsights.com"]);

const deviations = [];
const report = { base, expectRum, startedAt: new Date().toISOString(), steps: [] };

const browser = await chromium.launch();
// A fresh context is a clean profile: no cookies, storage or service workers.
const context = await browser.newContext({ locale: "de-DE", serviceWorkers: "allow" });
const requestHosts = new Set();
const rumRequests = [];
context.on("request", (req) => {
  const url = new URL(req.url());
  if (url.protocol === "data:" || url.protocol === "blob:") return;
  requestHosts.add(url.host);
  if (url.host.endsWith("cloudflareinsights.com") || url.pathname.startsWith("/cdn-cgi/rum")) {
    rumRequests.push(`${req.method()} ${url.origin}${url.pathname}`);
  }
});

async function snapshot(page, label) {
  const now = Date.now() / 1000;
  const cookies = (await context.cookies()).map((c) => ({
    name: c.name,
    domain: c.domain,
    httpOnly: c.httpOnly,
    secure: c.secure,
    sameSite: c.sameSite,
    days: c.expires > 0 ? Math.round((c.expires - now) / DAY) : "session",
  }));
  const storage = await page.evaluate(async () => ({
    localStorage: Object.keys(localStorage),
    sessionStorage: Object.keys(sessionStorage),
    indexedDB: indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : "unsupported",
    serviceWorkers: "serviceWorker" in navigator
      ? (await navigator.serviceWorker.getRegistrations()).map((r) => ({
          scope: r.scope,
          script: (r.active || r.waiting || r.installing)?.scriptURL || null,
        }))
      : "unsupported",
  }));
  const step = { label, url: page.url(), cookies, ...storage };
  report.steps.push(step);
  return step;
}

function checkStep(step, { pwaAllowed }) {
  for (const c of step.cookies) {
    if (c.name === "NEXT_LOCALE") {
      if (c.days === "session" || c.days < 360 || c.days > 366) {
        deviations.push(`${step.label}: NEXT_LOCALE lifetime is ${c.days} days, text says 365`);
      }
    } else if (/better-auth/.test(c.name)) {
      deviations.push(`${step.label}: session cookie ${c.name} present while logged out`);
    } else {
      deviations.push(`${step.label}: cookie ${c.name} (${c.domain}, ${c.days} days) is not listed in section 5`);
    }
  }
  for (const k of step.localStorage) {
    if (k === "pwa-install-v1" && pwaAllowed) continue;
    deviations.push(`${step.label}: local storage key ${k} ${k === "pwa-install-v1" ? "written before dismiss/install" : "is not listed in section 5"}`);
  }
  for (const k of step.sessionStorage) deviations.push(`${step.label}: session storage key ${k} is not listed in section 5`);
  if (Array.isArray(step.indexedDB)) {
    for (const k of step.indexedDB) deviations.push(`${step.label}: IndexedDB database ${k} is not listed in section 5`);
  }
  if (Array.isArray(step.serviceWorkers)) {
    for (const r of step.serviceWorkers) {
      if (r.script && !new URL(r.script).pathname.endsWith("/sw.js")) {
        deviations.push(`${step.label}: service worker ${r.script} is not /sw.js`);
      }
    }
  }
}

const page = await context.newPage();
const mainResponse = await page.goto(`${base}/`, { waitUntil: "networkidle" });
report.rootStatus = mainResponse?.status();
report.rootSetCookie = (await mainResponse?.headerValue("set-cookie"))?.split("\n").map((v) => v.split(";").slice(0, 1).join("").split("=")[0]) ?? [];
await page.waitForTimeout(4000);
await page.screenshot({ path: "screenshot-root.png", fullPage: false });
const first = await snapshot(page, "1 first visit /");
checkStep(first, { pwaAllowed: false });
const swOk = Array.isArray(first.serviceWorkers) && first.serviceWorkers.some((r) => r.script?.endsWith("/sw.js"));
report.serviceWorkerRegistered = swOk;
if (!swOk) deviations.push("1 first visit /: no /sw.js registration found (section 5 lists it)");

for (const path of ["/datenschutz", "/impressum", "/dashboard"]) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  checkStep(await snapshot(page, `2 visit ${path} (logged out)`), { pwaAllowed: false });
}

// Dismiss the install hint if it is shown; pwa-install-v1 may only appear after this.
await page.goto(`${base}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
const later = page.getByRole("button", { name: /Jetzt nicht|Not now|Şimdi değil|Schließen|Close|Kapat/ }).first();
report.pwaPromptShown = await later.isVisible().catch(() => false);
if (report.pwaPromptShown) {
  await later.click();
  await page.waitForTimeout(500);
  const afterDismiss = await snapshot(page, "3 after dismissing the install hint");
  checkStep(afterDismiss, { pwaAllowed: true });
  report.pwaWrittenOnDismiss = afterDismiss.localStorage.includes("pwa-install-v1");
}

report.requestHosts = [...requestHosts].sort();
report.rumRequests = [...new Set(rumRequests)];
for (const h of report.requestHosts) {
  // Our own subdomains are first party (same controller and server, section 3); /dashboard on the
  // apex redirects to app.akkusstudio.com.
  if (h === "akkusstudio.com" || h.endsWith(".akkusstudio.com")) continue;
  if (!ALLOWED_HOSTS.has(h)) deviations.push(`third-party request host ${h} is not covered by sections 2-4`);
}
const rumPresent = report.rumRequests.some((r) => r.includes("beacon") || r.includes("/cdn-cgi/rum"));
report.rumPresent = rumPresent;
if (expectRum && !rumPresent) deviations.push("Cloudflare Web Analytics beacon expected (section 4) but not loaded");

report.deviations = deviations;
report.finishedAt = new Date().toISOString();
await browser.close();

writeFileSync("privacy-storage-report.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (deviations.length) {
  console.error(`\n${deviations.length} deviation(s) from Datenschutz sections 4-5:`);
  for (const d of deviations) console.error(` - ${d}`);
  process.exit(1);
}
console.log("\nNo deviations from Datenschutz sections 4-5.");
