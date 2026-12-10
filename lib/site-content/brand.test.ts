import { scrubBrand } from "./brand";
import { LEGAL_CONTACT_EMAIL, SITE_NAME } from "@/lib/site-config";

describe("scrubBrand", () => {
  it("replaces the old brand and placeholder mailboxes deeply", () => {
    const out = JSON.stringify(
      scrubBrand({
        brand: "EduDanışman",
        seo: { title: "İletişim — EduDanışman" },
        cards: [{ details: ["info@edudanisman.com", "+90"] }],
        form: { placeholder: "ornek@email.com" },
      }),
    );
    expect(out).not.toMatch(/EduDan|edudanisman|ornek@email/i);
    expect(out).toContain(SITE_NAME);
    expect(out).toContain(LEGAL_CONTACT_EMAIL);
  });
});
