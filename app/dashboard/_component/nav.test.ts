import { findActiveItem, getMenuItems, groupMenu, isItemActive, isMessagePath } from "./nav";

describe("dashboard nav model", () => {
  it("has the per-role link counts from the spec", () => {
    expect(getMenuItems("admin", false)).toHaveLength(12);
    expect(getMenuItems("consultant", false)).toHaveLength(7);
    expect(getMenuItems("consultant", true)).toHaveLength(8);
    expect(getMenuItems("student", false)).toHaveLength(8);
    expect(getMenuItems(undefined, false)).toHaveLength(8);
  });

  it("only shows Site Content to a consultant with access", () => {
    expect(getMenuItems("consultant", false).some((i) => i.key === "siteContent")).toBe(false);
    expect(getMenuItems("consultant", true).some((i) => i.key === "siteContent")).toBe(true);
    expect(groupMenu(getMenuItems("consultant", false)).some((g) => g.group === "content")).toBe(false);
  });

  it("never leaks another role's routes", () => {
    const hrefs = (r: string) => getMenuItems(r, true).map((i) => i.href);
    expect(hrefs("student").some((h) => h.includes("/admin") || h.includes("danisman"))).toBe(false);
    expect(hrefs("consultant").some((h) => h.includes("/admin"))).toBe(false);
  });

  it("keeps every admin route from master", () => {
    expect(getMenuItems("admin", false).map((i) => i.href)).toEqual([
      "/dashboard/admin",
      "/dashboard/admin/ogrenciler",
      "/dashboard/admin/basvurular",
      "/dashboard/admin/danismanlar",
      "/dashboard/admin/courses",
      "/dashboard/admin/randevular",
      "/dashboard/admin/payments",
      "/dashboard/admin/kassenbuch",
      "/dashboard/admin/rechnung",
      "/dashboard/site-content",
      "/dashboard/admin/retention",
      "/dashboard/profile",
    ]);
  });

  it("matches the dashboard roots exactly and nested routes by prefix", () => {
    expect(isItemActive("/dashboard/admin", "/dashboard/admin")).toBe(true);
    expect(isItemActive("/dashboard/admin/courses", "/dashboard/admin")).toBe(false);
    expect(isItemActive("/dashboard/admin/courses/123", "/dashboard/admin/courses")).toBe(true);
    expect(isItemActive("/dashboard/applications", "/dashboard")).toBe(false);
  });

  it("marks exactly one item active on nested routes", () => {
    const items = getMenuItems("admin", false);
    expect(findActiveItem("/dashboard/admin/courses/123", items)?.key).toBe("kurslarim");
    expect(findActiveItem("/dashboard/admin", items)?.key).toBe("dashboard");
    expect(findActiveItem("/dashboard/unknown", items)).toBeUndefined();
  });

  it("detects the full-height message pages", () => {
    expect(isMessagePath("/dashboard/messages")).toBe(true);
    expect(isMessagePath("/dashboard/danisman-mesajlar")).toBe(true);
    expect(isMessagePath("/dashboard/payments")).toBe(false);
  });
});
