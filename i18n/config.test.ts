import { parseDefaultLocale } from "./config";

describe("parseDefaultLocale", () => {
  it("accepts a supported locale", () => {
    expect(parseDefaultLocale("de")).toBe("de");
    expect(parseDefaultLocale("en")).toBe("en");
  });

  it("falls back to Turkish when unset or invalid", () => {
    expect(parseDefaultLocale(undefined)).toBe("tr");
    expect(parseDefaultLocale("")).toBe("tr");
    expect(parseDefaultLocale("fr")).toBe("tr");
  });
});
