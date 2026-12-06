import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

// F4 test 1 (AKK-530 fix-plan §3): a deploy without the privacy-notice URL, or
// with http://, fails before SSH.
const script = path.join(__dirname, "check-privacy-url.sh");

const run = (value: string | undefined) => {
  const env: NodeJS.ProcessEnv = { NODE_ENV: "test", PATH: process.env.PATH };
  if (value !== undefined) env.NEXT_PUBLIC_ORG_PRIVACY_URL = value;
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

  it("passes for an https URL and does not echo the value", () => {
    const res = run("https://agentur.example/datenschutz?lang=de#x");
    expect(res.status).toBe(0);
    expect(res.stdout).not.toContain("agentur.example");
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

  it("reads the URL from the environment's variables and has no default", () => {
    expect(workflow).toContain(
      "NEXT_PUBLIC_ORG_PRIVACY_URL: ${{ vars.NEXT_PUBLIC_ORG_PRIVACY_URL }}",
    );
    expect(workflow).not.toMatch(/vars\.NEXT_PUBLIC_ORG_PRIVACY_URL \|\|/);
    expect(workflow).not.toMatch(/\/datenschutz/);
  });
});
