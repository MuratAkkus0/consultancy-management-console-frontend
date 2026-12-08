import { formatRelative, initialsOf, parseDay, sortByDate, localeTag } from "./dashboardFormat";

describe("dashboardFormat", () => {
  const now = new Date("2026-06-15T12:00:00");

  it("maps locales to BCP-47 tags", () => {
    expect(localeTag("tr")).toBe("tr-TR");
    expect(localeTag("de")).toBe("de-DE");
    expect(localeTag("en")).toBe("en-GB");
  });

  it("parses date-only and ISO strings and rejects garbage", () => {
    expect(parseDay("2026-06-15")).toBeInstanceOf(Date);
    expect(parseDay("2026-06-15T10:00:00.000Z")).toBeInstanceOf(Date);
    expect(parseDay("nope")).toBeNull();
    expect(parseDay("")).toBeNull();
  });

  it("formats relative time", () => {
    expect(formatRelative("2026-06-12", "en", now)).toMatch(/3 days ago/);
    expect(formatRelative("", "en", now)).toBe("");
  });

  it("sorts by ascending date and keeps unparsable dates first", () => {
    const rows = sortByDate([{ date: "2026-07-01" }, { date: "bad" }, { date: "2026-06-01" }]);
    expect(rows.map((r) => r.date)).toEqual(["bad", "2026-06-01", "2026-07-01"]);
  });

  it("builds initials", () => {
    expect(initialsOf("ada", "lovelace")).toBe("AL");
    expect(initialsOf()).toBe("?");
  });
});
