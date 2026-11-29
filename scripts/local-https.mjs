/**
 * Runs the frontend at https://<LOCAL_HTTPS_HOST>:3000 so it can talk to the
 * production API of an installation.
 *
 * The API sets its session cookie with `Domain=.<its domain>; Secure`, which a
 * browser rejects on http://localhost. Serving the app from a subdomain of
 * that domain over HTTPS makes the cookie valid for both the proxied HTTP calls
 * and the direct socket connection.
 *
 *   setup  Map LOCAL_HTTPS_HOST to 127.0.0.1 in the hosts file, download
 *          mkcert, trust its local CA and generate a certificate. Idempotent;
 *          `npm run dev:https` runs it before every start.
 *   clean  Undo everything setup did. The mkcert CA and binary are only
 *          removed when setup created them, so other projects using mkcert
 *          keep working.
 *
 * Usage:
 *   npm run dev:https
 *   npm run local-https:clean
 */

import { spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync, chmodSync } from "node:fs";
import { lookup } from "node:dns/promises";
import { homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

// Must be a subdomain of the API's cookie domain; set it per installation.
const HOST = process.env.LOCAL_HTTPS_HOST ?? "local.example.com";
const HOSTS_ENTRY = `127.0.0.1 ${HOST}`;
const PLATFORM = process.platform;
const IS_WINDOWS = PLATFORM === "win32";
const HOSTS_PATH = IS_WINDOWS
  ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "drivers", "etc", "hosts")
  : "/etc/hosts";

const CERT_DIR = join(ROOT, "certificates");
const CERT_FILE = join(CERT_DIR, "local-https.pem");
const KEY_FILE = join(CERT_DIR, "local-https-key.pem");
const STATE_FILE = join(CERT_DIR, "local-https-state.json");

// Same version, file name and cache directory as `next dev --experimental-https`,
// so the binary is shared with Next instead of downloaded twice.
const MKCERT_VERSION = "v1.4.4";
const MKCERT_BIN = join(cacheDirectory(), "mkcert", mkcertBinaryName());

function cacheDirectory() {
  if (IS_WINDOWS) return process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");
  if (PLATFORM === "darwin") return join(homedir(), "Library", "Caches");
  return process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache");
}

function mkcertBinaryName() {
  const arch = process.arch === "x64" ? "amd64" : process.arch;
  if (IS_WINDOWS) return `mkcert-${MKCERT_VERSION}-windows-${arch}.exe`;
  return `mkcert-${MKCERT_VERSION}-${PLATFORM}-${arch}`;
}

/* ---------------------------------------------------------------- helpers */

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function run(command, args, env = process.env) {
  return spawnSync(command, args, { stdio: "inherit", env });
}

// Browsers only need the system store (and NSS for Firefox). Without this,
// mkcert also targets the Java store whenever JAVA_HOME is set, and fails
// the whole install if that JDK has no cacerts file.
function mkcert(...args) {
  return run(MKCERT_BIN, args, { ...process.env, TRUST_STORES: "system,nss" });
}

function mkcertCaroot() {
  return spawnSync(MKCERT_BIN, ["-CAROOT"], { encoding: "utf8" }).stdout.trim();
}

function readState() {
  if (!existsSync(STATE_FILE)) return null;
  return JSON.parse(readFileSync(STATE_FILE, "utf8"));
}

// Flags are only ever switched on, so a later no-op setup run never forgets
// that an earlier run created something.
function recordState(flags) {
  mkdirSync(CERT_DIR, { recursive: true });
  const state = { hostsAdded: false, caCreated: false, binaryDownloaded: false, ...readState() };
  for (const [key, value] of Object.entries(flags)) state[key] ||= value;
  writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
}

function removeIfExists(path) {
  if (existsSync(path)) rmSync(path, { force: true });
}

function removeDirIfEmpty(path) {
  if (existsSync(path) && readdirSync(path).length === 0) rmdirSync(path);
}

/* ------------------------------------------------------------- hosts file */

function hostsHasEntry() {
  const line = readFileSync(HOSTS_PATH, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => !l.startsWith("#") && l.split(/\s+/).slice(1).includes(HOST));

  if (line && !line.startsWith("127.0.0.1")) {
    fail(`${HOSTS_PATH} already maps ${HOST} elsewhere:\n  ${line}\nFix or remove that line, then re-run.`);
  }
  return Boolean(line);
}

// Only the hosts edit needs admin rights, so on Windows it runs in its own
// UAC-elevated PowerShell instead of requiring the whole script to run as
// admin. EncodedCommand (UTF-16LE base64) sidesteps nested quoting.
function runElevatedPowerShell(script) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return run("powershell", [
    "-NoProfile",
    "-Command",
    `Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-EncodedCommand','${encoded}'`,
  ]);
}

function runWithSudo(script) {
  console.log(`  sudo is needed to edit ${HOSTS_PATH}.`);
  const flushDns = PLATFORM === "darwin" ? "; dscacheutil -flushcache; killall -HUP mDNSResponder" : "";
  return run("sudo", ["sh", "-c", `${script}${flushDns}`]);
}

function addHostsEntry() {
  if (IS_WINDOWS) {
    return runElevatedPowerShell(
      `Add-Content -LiteralPath '${HOSTS_PATH}' -Value "\`r\`n${HOSTS_ENTRY}"; ipconfig /flushdns | Out-Null`,
    );
  }
  return runWithSudo(`printf '\\n%s\\n' '${HOSTS_ENTRY}' >> ${HOSTS_PATH}`);
}

function removeHostsEntry() {
  if (IS_WINDOWS) {
    return runElevatedPowerShell(
      `$p = '${HOSTS_PATH}'; ` +
        `(Get-Content -LiteralPath $p) | Where-Object { $_.Trim() -ne '${HOSTS_ENTRY}' } | Set-Content -LiteralPath $p -Encoding ASCII; ` +
        "ipconfig /flushdns | Out-Null",
    );
  }
  // `cat >` instead of `mv` keeps the original file's owner and permissions.
  return runWithSudo(
    `tmp=$(mktemp) && grep -vxF '${HOSTS_ENTRY}' ${HOSTS_PATH} > "$tmp"; cat "$tmp" > ${HOSTS_PATH} && rm -f "$tmp"`,
  );
}

/* ------------------------------------------------------------------ setup */

async function setupHosts() {
  if (!hostsHasEntry()) {
    console.log(`→ Adding "${HOSTS_ENTRY}" to ${HOSTS_PATH}`);
    if (IS_WINDOWS) console.log("  Windows will ask for admin permission: answer \"Yes\".");
    addHostsEntry();
    if (!hostsHasEntry()) {
      fail(
        `Could not edit the hosts file. Add this line manually as admin, then re-run:\n  ${HOSTS_ENTRY}\n` +
          (IS_WINDOWS ? "(Notepad → Run as administrator → open the hosts file)" : "(sudo nano /etc/hosts)"),
      );
    }
    recordState({ hostsAdded: true });
  }

  const { address } = await lookup(HOST);
  if (address !== "127.0.0.1") {
    fail(`${HOST} resolves to ${address}, expected 127.0.0.1. Restart the terminal and re-run.`);
  }
}

async function setupMkcert() {
  if (existsSync(MKCERT_BIN)) return;

  console.log(`→ Downloading mkcert ${MKCERT_VERSION}`);
  const url = `https://github.com/FiloSottile/mkcert/releases/download/${MKCERT_VERSION}/${mkcertBinaryName()}`;
  const response = await fetch(url);
  if (!response.ok || !response.body) fail(`mkcert download failed (${response.status}): ${url}`);

  mkdirSync(dirname(MKCERT_BIN), { recursive: true });
  await pipeline(Readable.fromWeb(response.body), createWriteStream(MKCERT_BIN));
  if (!IS_WINDOWS) chmodSync(MKCERT_BIN, 0o755);
  recordState({ binaryDownloaded: true });
}

function setupCertificate() {
  if (existsSync(CERT_FILE) && existsSync(KEY_FILE)) return;

  const caExisted = existsSync(join(mkcertCaroot(), "rootCA.pem"));
  recordState({ caCreated: !caExisted });

  console.log("→ Trusting the mkcert local CA");
  if (IS_WINDOWS) console.log("  Windows will show a security warning about installing a certificate: answer \"Yes\".");
  else console.log("  This may ask for your password.");
  if (mkcert("-install").status !== 0) fail("mkcert -install failed.");

  console.log(`→ Generating a certificate for ${HOST}`);
  if (mkcert("-cert-file", CERT_FILE, "-key-file", KEY_FILE, HOST).status !== 0) {
    fail("Certificate generation failed.");
  }
}

async function setup() {
  await setupHosts();
  await setupMkcert();
  setupCertificate();
  console.log(`✓ local HTTPS ready → https://${HOST}:3000\n`);
}

/* ------------------------------------------------------------------ clean */

function clean() {
  const state = readState();

  if (hostsHasEntry()) {
    console.log(`→ Removing "${HOSTS_ENTRY}" from ${HOSTS_PATH}`);
    if (IS_WINDOWS) console.log("  Windows will ask for admin permission: answer \"Yes\".");
    removeHostsEntry();
    if (hostsHasEntry()) fail(`Could not edit the hosts file. Remove this line manually as admin:\n  ${HOSTS_ENTRY}`);
  }

  if (state?.caCreated && existsSync(MKCERT_BIN)) {
    console.log("→ Removing the mkcert local CA");
    if (IS_WINDOWS) console.log("  Windows will ask to delete a certificate: answer \"Yes\".");
    const caroot = mkcertCaroot();
    if (mkcert("-uninstall").status !== 0) fail("mkcert -uninstall failed.");
    removeIfExists(join(caroot, "rootCA.pem"));
    removeIfExists(join(caroot, "rootCA-key.pem"));
  } else {
    console.log("• mkcert local CA existed before setup (or state is unknown); left in place.");
  }

  if (state?.binaryDownloaded) {
    removeIfExists(MKCERT_BIN);
    removeDirIfEmpty(dirname(MKCERT_BIN));
  }

  removeIfExists(CERT_FILE);
  removeIfExists(KEY_FILE);
  removeIfExists(STATE_FILE);
  removeDirIfEmpty(CERT_DIR);

  console.log("✓ local HTTPS setup removed\n");
}

/* ------------------------------------------------------------------- main */

const command = process.argv[2];
if (command === "setup") await setup();
else if (command === "clean") clean();
else fail("Usage: node scripts/local-https.mjs <setup|clean>");
