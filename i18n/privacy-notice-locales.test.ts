import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

// The intake checkbox is an acknowledgement of the consultancy's privacy
// notice, not a consent (AKK-530 fix-plan §3, AKK-541). None of its strings
// may speak of consent.
const BANNED = [/einwilligung/i, /stimme\b.*\bzu\b/i, /consent/i, /onay/i];

const LOCALES = { tr, en, de } as const;

describe.each(Object.entries(LOCALES))("%s intake acknowledgement strings", (_name, dict) => {
  const strings = {
    privacyNoticeAck: dict.onboarding.fields.privacyNoticeAck,
    privacyNoticeAckLabel: dict.onboarding.fields.privacyNoticeAckLabel,
    privacyNoticeAckRequired: dict.onboarding.errors.privacyNoticeAckRequired,
    accountDataProcessing: dict.profilePage.account.dataProcessing,
    accountDataProcessingApproved: dict.profilePage.account.dataProcessingApproved,
    // Landing-page feature copy describing this step (Probe / Aegis R2, AKK-541).
    landingIntakeStep: dict.landing.how.steps[1]?.text,
    landingSecurityPoint: dict.landing.security.points[5]?.text,
  };

  it.each(Object.entries(strings))("%s contains no consent wording", (_key, value) => {
    expect(typeof value).toBe("string");
    for (const word of BANNED) expect(value).not.toMatch(word);
  });

  it("names the organisation and links its privacy notice", () => {
    expect(strings.privacyNoticeAck).toContain("{org}");
    expect(strings.privacyNoticeAck).toMatch(/<link>[^<]+<\/link>/);
  });

  it("has no leftover consentText / consentRequired keys", () => {
    expect(dict.onboarding.fields).not.toHaveProperty("consentText");
    expect(dict.onboarding.errors).not.toHaveProperty("consentRequired");
  });
});
