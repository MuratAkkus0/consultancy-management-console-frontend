jest.mock("react", () => ({ ...jest.requireActual("react"), cache: <T,>(fn: T) => fn }));
import { getDictionary } from "./loader";
import { LEGAL_CONTACT_EMAIL, LEGAL_CONTACT_URL, SITE_NAME } from "@/lib/site-config";

describe("legal placeholders (AKK-748)", () => {
  it("defaults the brand to Akkus Studio", () => {
    expect(SITE_NAME).toBe("Akkus Studio");
  });

  it.each(["de", "en", "tr"] as const)("resolves {{contactEmail}}, {{contactUrl}} and {{siteName}} (%s)", async (locale) => {
    const dictionary = await getDictionary(locale, ["impressum", "datenschutz"]);
    const json = JSON.stringify(dictionary);
    expect(json).not.toContain("{{");
    expect(json).toContain(LEGAL_CONTACT_EMAIL);
    expect(json).toContain(LEGAL_CONTACT_URL);
    expect(json).toContain("Akkus Studio");
    expect(json).not.toMatch(/EduDan|Consultancy Console/);
  });
});
