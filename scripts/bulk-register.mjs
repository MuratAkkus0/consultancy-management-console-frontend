import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3001";
const ORIGIN = process.env.ORIGIN || "http://localhost:3000";

const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*";
const PASSWORD_LENGTH = 10;

function generatePassword() {
  let password = "";
  const bytes = randomBytes(PASSWORD_LENGTH);
  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    password += charset[bytes[i] % charset.length];
  }
  const guarantees = [
    charset[randomBytes(1)[0] % 26],
    charset[26 + (randomBytes(1)[0] % 26)],
    charset[52 + (randomBytes(1)[0] % 10)],
    charset[62 + (randomBytes(1)[0] % 6)],
  ];
  const arr = password.split("");
  guarantees.forEach((c, i) => (arr[i] = c));
  return arr.sort(() => randomBytes(1)[0] % 2 - 1).join("");
}

function splitName(fullName) {
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts[0] || "";
  const lastName = parts.slice(1).join(" ") || "";
  return { firstName, lastName };
}

function extractCookies(res) {
  const setCookie = res.headers.getSetCookie?.() || [];
  const cookies = [];
  for (const raw of setCookie) {
    const pair = raw.split(";")[0];
    cookies.push(pair);
  }
  return cookies.join("; ");
}

async function signIn(email, password) {
  const res = await fetch(`${BACKEND_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": ORIGIN,
    },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.message || data?.error || `Sign-in failed: ${res.status}`);
  }
  return extractCookies(res);
}

async function callOnboarding(cookies) {
  const body = {
    nationality: "TR",
    currentEducationLevel: "high_school",
    targetEducationLevel: "bachelor",
    countryOfResidence: "DE",
    isDataProcessingAccepted: true,
    hasGreenPassport: false,
    targetPrograms: [],
  };

  const res = await fetch(`${BACKEND_URL}/api/v1/onboarding`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": ORIGIN,
      "Cookie": cookies,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.message || data?.error || `Onboarding failed: ${res.status}`);
  }
  return res.json();
}

async function registerAndOnboard(user, prevMap) {
  const prev = prevMap.get(user.email);
  const password = prev?.password || generatePassword();
  const { firstName, lastName } = splitName(user.name);

  try {
    // 1. Kayit dene
    let registered = false;
    const regRes = await fetch(`${BACKEND_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": ORIGIN,
      },
      body: JSON.stringify({
        name: user.name,
        email: user.email,
        password,
        firstName,
        lastName,
      }),
    });

    if (regRes.ok) {
      registered = true;
    } else {
      const data = await regRes.json().catch(() => null);
      const msg = (data?.message || data?.error || "").toLowerCase();
      // Email zaten kayitli → devam et, giris yapmaya calis
      if (msg.includes("already") || msg.includes("exist") || regRes.status === 409) {
        registered = false;
      } else {
        return {
          name: user.name,
          email: user.email,
          password,
          firstName,
          lastName,
          register: "failed",
          onboarding: "skipped",
          error: data?.message || data?.error || `HTTP ${regRes.status}`,
        };
      }
    }

    // 2. Giris yap (session cookie al)
    const cookies = await signIn(user.email, password);

    // 3. Onboarding
    await callOnboarding(cookies);

    return {
      name: user.name,
      email: user.email,
      password,
      firstName,
      lastName,
      register: registered ? "success" : "exists",
      onboarding: "success",
    };
  } catch (err) {
    return {
      name: user.name,
      email: user.email,
      password,
      firstName,
      lastName,
      register: "unknown",
      onboarding: "failed",
      error: err.message,
    };
  }
}

async function main() {
  const usersPath = join(__dirname, "users-to-register.json");
  const users = JSON.parse(readFileSync(usersPath, "utf-8"));

  // Onceki sonuclari yukle (varsa) — ayni email ile kayitli kullanici icin eski sifreyi kullan
  const resultsPath = join(__dirname, "registration-results.json");
  let prevResults = [];
  try {
    prevResults = JSON.parse(readFileSync(resultsPath, "utf-8"));
  } catch {}
  const prevMap = new Map(prevResults.map((r) => [r.email, r]));

  console.log(`\n${"=".repeat(70)}`);
  console.log(`  Toplu Kayit + Onboarding Scripti`);
  console.log(`  Backend: ${BACKEND_URL}`);
  console.log(`  Toplam kullanici: ${users.length}`);
  console.log(`${"=".repeat(70)}\n`);

  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    process.stdout.write(`[${i + 1}/${users.length}] ${user.name} (${user.email}) ... `);

    const result = await registerAndOnboard(user, prevMap);
    results.push(result);

    if (result.register === "success" || result.register === "exists") {
      if (result.onboarding === "success") {
        successCount++;
        const label = result.register === "exists" ? "zaten kayitli + onboarding" : "kayit + onboarding";
        console.log(`OK (${label})`);
      } else {
        failCount++;
        console.log(`PARTIAL — kayit ok, onboarding basarisiz ${result.error ? "— " + result.error : ""}`);
      }
    } else {
      failCount++;
      console.log(`FAIL — ${result.register}, ${result.onboarding} ${result.error ? "— " + result.error : ""}`);
    }

    if (i < users.length - 1) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  writeFileSync(resultsPath, JSON.stringify(results, null, 2), "utf-8");

  console.log(`\n${"=".repeat(110)}`);
  console.log(
    "  #".padEnd(5) +
    "Isim".padEnd(26) +
    "Email".padEnd(32) +
    "Sifre".padEnd(14) +
    "Kayit".padEnd(10) +
    "Onboarding"
  );
  console.log(`${"-".repeat(110)}`);

  results.forEach((r, i) => {
    console.log(
      `  ${String(i + 1).padEnd(3)}${r.name.padEnd(26)}${r.email.padEnd(32)}${r.password.padEnd(14)}${r.register.padEnd(10)}${r.onboarding}`
    );
  });

  console.log(`${"-".repeat(110)}`);
  console.log(`  Toplam: ${results.length} | Basarili: ${successCount} | Basarisiz: ${failCount}`);
  console.log(`\n  Sonuclar kaydedildi: ${resultsPath}`);
  console.log(`${"=".repeat(110)}\n`);
}

main();
