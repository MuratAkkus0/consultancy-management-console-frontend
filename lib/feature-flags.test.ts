import { isPwaPromptEnabled, isSignupEnabled } from "./feature-flags";

const saved = { ...process.env };
afterEach(() => {
  process.env = { ...saved };
});

describe("isPwaPromptEnabled", () => {
  it("is on when unset or empty", () => {
    delete process.env.NEXT_PUBLIC_PWA_PROMPT;
    expect(isPwaPromptEnabled()).toBe(true);
    process.env.NEXT_PUBLIC_PWA_PROMPT = "";
    expect(isPwaPromptEnabled()).toBe(true);
  });
  it("is off only for 'off'", () => {
    process.env.NEXT_PUBLIC_PWA_PROMPT = "off";
    expect(isPwaPromptEnabled()).toBe(false);
    process.env.NEXT_PUBLIC_PWA_PROMPT = "on";
    expect(isPwaPromptEnabled()).toBe(true);
  });
});

describe("isSignupEnabled", () => {
  it("is on when unset or empty", () => {
    delete process.env.NEXT_PUBLIC_SIGNUP_ENABLED;
    expect(isSignupEnabled()).toBe(true);
    process.env.NEXT_PUBLIC_SIGNUP_ENABLED = "";
    expect(isSignupEnabled()).toBe(true);
  });
  it("is off only for 'false'", () => {
    process.env.NEXT_PUBLIC_SIGNUP_ENABLED = "false";
    expect(isSignupEnabled()).toBe(false);
    process.env.NEXT_PUBLIC_SIGNUP_ENABLED = "true";
    expect(isSignupEnabled()).toBe(true);
  });
});
