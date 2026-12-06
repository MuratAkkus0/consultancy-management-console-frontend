import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

// F4 test 1 (AKK-530 fix-plan §3): a deploy without the privacy-notice URL, or
// with http://, fails before SSH.
const script = path.join(__dirname, "check-privacy-url.sh");

const VALID_URL = "https://agentur.example/datenschutz";
const VALID_ORG = "Agentur Beispiel GmbH";

const run = (value: string | undefined, org: string | undefined = VALID_ORG) => {
  const env: NodeJS.ProcessEnv = { NODE_ENV: "test", PATH: process.env.PATH };
  if (value !== undefined) env.NEXT_PUBLIC_ORG_PRIVACY_URL = value;
  if (org !== undefined) env.NEXT_PUBLIC_ORG_NAME = org;
  return spawnSync("bash", [script], { env, encoding: "utf8" });
};

describe("check-privacy-url.sh", () => {
  it.each([
    ["unset", undefined],
    ["empty", ""],
    ["http", "http://agentur.example/datenschutz"],
    ["relative /datenschutz", "/datenschutz"],
    ["no host", "https://"],
    ["javascript", "javascript:alert(1)"],
    ["contains a space", "https://agentur.example/daten schutz"],
    ["contains a newline", "https://agentur.example/\nX=1"],
  ])("fails when the value is %s", (_label, value) => {
    const res = run(value);
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/NEXT_PUBLIC_ORG_PRIVACY_URL/);
  });

  // Aegis R1 (AKK-547): without an org name the text would name the platform
  // (SITE_NAME fallback) instead of the controller.
  it.each([
    ["unset", undefined],
    ["empty", ""],
    ["whitespace only", "   "],
  ])("fails when NEXT_PUBLIC_ORG_NAME is %s", (_label, org) => {
    const res = spawnSync("bash", [script], {
      env: {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        NEXT_PUBLIC_ORG_PRIVACY_URL: VALID_URL,
        ...(org === undefined ? {} : { NEXT_PUBLIC_ORG_NAME: org }),
      },
      encoding: "utf8",
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/NEXT_PUBLIC_ORG_NAME/);
  });

  it("passes for an org name and an https URL and does not echo either value", () => {
    const res = run(`${VALID_URL}?lang=de#x`);
    expect(res.status).toBe(0);
    expect(res.stdout).not.toContain("agentur.example");
    expect(res.stdout).not.toContain(VALID_ORG);
  });
});

describe("deploy_vps.yml", () => {
  const workflow = readFileSync(
    path.join(__dirname, "..", ".github", "workflows", "deploy_vps.yml"),
    "utf8",
  );

  it("runs the privacy URL check before the build and before SSH", () => {
    const check = workflow.indexOf("bash deploy/check-privacy-url.sh");
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(workflow.indexOf("- name: Build"));
    expect(check).toBeLessThan(workflow.indexOf("- name: Configure SSH"));
  });

  it("requires the org name in the check step and in the build .env", () => {
    const step = workflow.slice(
      workflow.indexOf("- name: Check organisation name and privacy notice URL"),
      workflow.indexOf("bash deploy/check-privacy-url.sh"),
    );
    expect(step).toContain("NEXT_PUBLIC_ORG_NAME: ${{ vars.NEXT_PUBLIC_ORG_NAME }}");
    expect(workflow).toMatch(/BACKEND_URL NEXT_PUBLIC_ORG_NAME NEXT_PUBLIC_ORG_PRIVACY_URL\n\s+do/);
    expect(workflow).not.toMatch(/vars\.NEXT_PUBLIC_ORG_NAME \|\|/);
  });

  it("reads the URL from the environment's variables and has no default", () => {
    expect(workflow).toContain(
      "NEXT_PUBLIC_ORG_PRIVACY_URL: ${{ vars.NEXT_PUBLIC_ORG_PRIVACY_URL }}",
    );
    expect(workflow).not.toMatch(/vars\.NEXT_PUBLIC_ORG_PRIVACY_URL \|\|/);
    expect(workflow).not.toMatch(/\/datenschutz/);
  });
});
