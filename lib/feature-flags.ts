// Installation switches for the demo (AKK-1044/AKK-1049). Both default to the
// normal behaviour when unset. NEXT_PUBLIC_* values are inlined at build time,
// so each variable is read through its literal name, at call time.

// NEXT_PUBLIC_PWA_PROMPT=off hides the install prompt.
export const isPwaPromptEnabled = (): boolean =>
  process.env.NEXT_PUBLIC_PWA_PROMPT !== "off";

// NEXT_PUBLIC_SIGNUP_ENABLED=false hides the register link and the form.
export const isSignupEnabled = (): boolean =>
  process.env.NEXT_PUBLIC_SIGNUP_ENABLED !== "false";
