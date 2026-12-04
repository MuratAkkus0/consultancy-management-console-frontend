import { canAccessSiteContent, canEditPage, editablePageKeys } from "./access";
import { LEGAL_PAGE_KEYS, PUBLIC_PAGE_KEYS } from "./constants";

const admin = { role: "admin", canManageContent: true };
const editor = { role: "consultant", canManageContent: true };
const consultant = { role: "consultant", canManageContent: false };
const student = { role: "student", canManageContent: true };

describe("canAccessSiteContent", () => {
  it("allows admins and permitted consultants only", () => {
    expect(canAccessSiteContent(admin)).toBe(true);
    expect(canAccessSiteContent({ role: "admin" })).toBe(true);
    expect(canAccessSiteContent(editor)).toBe(true);
    expect(canAccessSiteContent(consultant)).toBe(false);
    expect(canAccessSiteContent({ role: "consultant" })).toBe(false);
    expect(canAccessSiteContent(student)).toBe(false);
    expect(canAccessSiteContent(null)).toBe(false);
    expect(canAccessSiteContent(undefined)).toBe(false);
  });
});

describe("canEditPage", () => {
  it("keeps legal pages admin-only", () => {
    for (const key of LEGAL_PAGE_KEYS) {
      expect(canEditPage(admin, key)).toBe(true);
      expect(canEditPage(editor, key)).toBe(false);
    }
  });

  it("lets permitted consultants edit the other pages", () => {
    for (const key of PUBLIC_PAGE_KEYS) {
      expect(canEditPage(editor, key)).toBe(true);
      expect(canEditPage(consultant, key)).toBe(false);
    }
  });

  it("rejects unknown page keys", () => {
    expect(canEditPage(admin, "secret")).toBe(false);
  });
});

describe("editablePageKeys", () => {
  it("lists legal pages for admins only", () => {
    expect(editablePageKeys(admin)).toEqual([...PUBLIC_PAGE_KEYS, ...LEGAL_PAGE_KEYS]);
    expect(editablePageKeys(editor)).toEqual([...PUBLIC_PAGE_KEYS]);
    expect(editablePageKeys(student)).toEqual([]);
  });
});
