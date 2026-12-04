import { canAccessSiteContent, canEditPage, editablePageKeys } from "./access";
import { LEGAL_PAGE_KEYS, PUBLIC_PAGE_KEYS, RETIRED_PAGE_KEYS, isRetiredPageKey } from "./constants";

const ACTIVE_PUBLIC_KEYS = PUBLIC_PAGE_KEYS.filter((key) => !isRetiredPageKey(key));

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
    for (const key of ACTIVE_PUBLIC_KEYS) {
      expect(canEditPage(editor, key)).toBe(true);
      expect(canEditPage(consultant, key)).toBe(false);
    }
  });

  it("rejects unknown page keys", () => {
    expect(canEditPage(admin, "secret")).toBe(false);
  });

  it("lets nobody edit the retired home page (AKK-369)", () => {
    expect(RETIRED_PAGE_KEYS).toEqual(["home"]);
    expect(canEditPage(admin, "home")).toBe(false);
    expect(canEditPage(editor, "home")).toBe(false);
    expect(canEditPage(admin, "about")).toBe(true);
  });
});

describe("editablePageKeys", () => {
  it("lists legal pages for admins only", () => {
    expect(editablePageKeys(admin)).toEqual([...ACTIVE_PUBLIC_KEYS, ...LEGAL_PAGE_KEYS]);
    expect(editablePageKeys(editor)).toEqual(ACTIVE_PUBLIC_KEYS);
    expect(editablePageKeys(student)).toEqual([]);
  });

  it("hides the retired home page from everyone (AKK-369)", () => {
    expect(editablePageKeys(admin)).not.toContain("home");
    expect(editablePageKeys(editor)).not.toContain("home");
    expect(editablePageKeys(admin)).toContain("services");
  });
});
