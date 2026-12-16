import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

// F4 test 1 (AKK-530 fix-plan §3): a deploy without the privacy-notice URL, or
// with http://, fails before SSH.
const script = path.join(__dirname, "check-privacy-url.sh");

const VALID_URL = "https://agentur.example/datenschutz";
const VALID_ORG = "Agentur Beispiel GmbH";

const run = (
  value: string | undefined,
  org: string | undefined = VALID_ORG,
) => {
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
      workflow.indexOf(
        "- name: Check organisation name and privacy notice URL",
      ),
      workflow.indexOf("bash deploy/check-privacy-url.sh"),
    );
    expect(step).toContain(
      "NEXT_PUBLIC_ORG_NAME: ${{ vars.NEXT_PUBLIC_ORG_NAME }}",
    );
    expect(workflow).toMatch(
      /BACKEND_URL NEXT_PUBLIC_ORG_NAME NEXT_PUBLIC_ORG_PRIVACY_URL\n\s+do/,
    );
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

describe("deploy_vps.yml installations (AKK-1017)", () => {
  const workflow = readFileSync(
    path.join(__dirname, "..", ".github", "workflows", "deploy_vps.yml"),
    "utf8",
  );
  const script = readFileSync(
    path.join(__dirname, "remote-release.sh"),
    "utf8",
  );

  it("offers production and demo, each in its own environment and concurrency group", () => {
    expect(workflow).toMatch(/options:\n\s+- production\n\s+- demo/);
    expect(workflow).toContain("environment: ${{ inputs.installation }}");
    expect(workflow).toContain(
      "group: deploy-vps-frontend-${{ inputs.installation }}",
    );
  });

  it("checks the demo settings before the build and before SSH", () => {
    const check = workflow.indexOf("- name: Check installation settings");
    expect(check).toBeGreaterThan(
      workflow.indexOf("- uses: actions/checkout@"),
    );
    expect(check).toBeLessThan(workflow.indexOf("- name: Build"));
    expect(check).toBeLessThan(workflow.indexOf("- name: Configure SSH"));
    expect(workflow).toContain("run: bash deploy/check-installation.sh");
    // No prefix match anywhere (Aegis AKK-1022 F1).
    expect(workflow).not.toContain("https://demo.*");
  });

  it("passes the installation to remote-release.sh, which keeps prod's paths", () => {
    expect(workflow).toContain(
      `ssh vps 'bash -s' -- "$SHA" "$FRONTEND_PORT" "$INST" < deploy/remote-release.sh`,
    );
    expect(script).toContain('INST="${3:-prod}"');
    expect(script).toContain('prod) PREFIX="consultancy" ;;');
    expect(script).toContain('APP_ROOT="$HOME/apps/$PREFIX-frontend"');
  });
});

// Aegis AKK-1022 F1: the demo accepts exactly https://demo.akkusstudio.com, not
// any host that starts with "demo".
describe("check-installation.sh", () => {
  const script = path.join(__dirname, "check-installation.sh");
  const DEMO = {
    INST: "demo",
    ENV_INSTALLATION: "demo",
    SITE_URL: "https://demo.akkusstudio.com",
    SERVER_BACKEND_URL: "http://127.0.0.1:3040",
    CLIENT_BACKEND_URL: "http://127.0.0.1:3040",
    DEFAULT_LOCALE: "de",
  };
  const run = (vars: Record<string, string>) => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
      PATH: process.env.PATH,
      ...vars,
    };
    return spawnSync("bash", [script], { env, encoding: "utf8" });
  };

  it("accepts the demo settings", () => {
    expect(run(DEMO).status).toBe(0);
  });

  it.each([
    "https://demo.evil.com",
    "https://demo-x.other.com",
    "https://demo.akkusstudio.com.evil.com",
    "https://demo.akkusstudio.com/",
    "http://demo.akkusstudio.com",
    "https://app.akkusstudio.com",
    "",
  ])("refuses NEXT_PUBLIC_SITE_URL %p for the demo", (url) => {
    const res = run({ ...DEMO, SITE_URL: url });
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/NEXT_PUBLIC_SITE_URL/);
  });

  it.each(["SERVER_BACKEND_URL", "CLIENT_BACKEND_URL"])(
    "refuses a production %s for the demo",
    (key) => {
      const res = run({ ...DEMO, [key]: "http://127.0.0.1:3001" });
      expect(res.status).toBe(1);
      expect(res.stderr).toMatch(/demo backend/);
    },
  );

  it.each(["", "en", "tr", "de-DE"])(
    "refuses NEXT_PUBLIC_DEFAULT_LOCALE %p for the demo",
    (locale) => {
      const res = run({ ...DEMO, DEFAULT_LOCALE: locale });
      expect(res.status).toBe(1);
      expect(res.stderr).toMatch(/NEXT_PUBLIC_DEFAULT_LOCALE/);
    },
  );

  it("refuses a demo deploy without CMP_INSTALLATION=demo", () => {
    const res = run({ ...DEMO, ENV_INSTALLATION: "" });
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/CMP_INSTALLATION/);
  });

  it("accepts production and refuses CMP_INSTALLATION=demo in production", () => {
    expect(run({ INST: "prod" }).status).toBe(0);
    expect(run({ INST: "prod", ENV_INSTALLATION: "demo" }).status).toBe(1);
  });

  it("refuses an unknown installation", () => {
    expect(run({ INST: "staging" }).status).toBe(1);
  });
});
