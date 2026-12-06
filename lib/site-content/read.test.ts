import { entries, isEmail, list, num, obj, paragraphs, safeHref, str, strings } from "./read";
import {
  isContentLocale,
  isLegalPageKey,
  isPageKey,
  slugify,
} from "./constants";
import type { JsonValue } from "./types";

const content: JsonValue = {
  hero: { title: "Hello", count: 3, stats: [{ label: "A", target: 5 }], badges: ["x", "", 4, "y"] },
  details: { bachelor: { title: "B" } },
  numeric: "42",
  broken: [1, 2],
};

describe("content readers", () => {
  it("reads nested strings and tolerates missing or wrong types", () => {
    expect(str(content, "hero.title")).toBe("Hello");
    expect(str(content, "hero.count")).toBe("3");
    expect(str(content, "hero.missing")).toBe("");
    expect(str(content, "broken.title")).toBe("");
    expect(str(undefined, "a")).toBe("");
    expect(str(content, "hero.stats")).toBe("");
  });

  it("reads numbers", () => {
    expect(num(content, "hero.count")).toBe(3);
    expect(num(content, "numeric")).toBe(42);
    expect(num(content, "hero.title")).toBeNull();
    expect(num(content, "nope")).toBeNull();
  });

  it("reads lists, strings, objects and entries", () => {
    expect(list(content, "hero.stats")).toHaveLength(1);
    expect(list(content, "hero.title")).toEqual([]);
    expect(strings(content, "hero.badges")).toEqual(["x", "y"]);
    expect(obj(content, "hero")?.title).toBe("Hello");
    expect(obj(content, "broken")).toBeNull();
    expect(entries(content, "details").map(([k]) => k)).toEqual(["bachelor"]);
    expect(entries(content, "missing")).toEqual([]);
  });

  it("splits paragraphs", () => {
    expect(paragraphs(" a \n\n b\n")).toEqual(["a", "b"]);
  });
});

describe("isEmail", () => {
  it("accepts plain addresses only", () => {
    expect(isEmail(" info@example.com ")).toBe(true);
    expect(isEmail("first.last+tag@mail.example.co")).toBe(true);
    expect(isEmail("a@b")).toBe(false);
    expect(isEmail("a@example.com?cc=evil@x.com")).toBe(false);
    expect(isEmail("a@example.com&body=x")).toBe(false);
    expect(isEmail("a b@example.com")).toBe(false);
    expect(isEmail("a%40b@example.com")).toBe(false);
  });
});

describe("safeHref", () => {
  it("keeps same-site paths, anchors and safe protocols", () => {
    expect(safeHref("/services")).toBe("/services");
    expect(safeHref("#faq")).toBe("#faq");
    expect(safeHref("https://example.com")).toBe("https://example.com");
    expect(safeHref("mailto:a@b.c")).toBe("mailto:a@b.c");
    expect(safeHref("tel:+491")).toBe("tel:+491");
  });

  it("drops script, data and protocol-relative URLs", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref(" JAVASCRIPT:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
    expect(safeHref("//evil.example")).toBeNull();
    // Vera (AKK-326, LOW): browsers turn these into //evil.example.
    expect(safeHref("/\\evil.example")).toBeNull();
    expect(safeHref("/\t/evil.example")).toBeNull();
    expect(safeHref("/\n/evil.example")).toBeNull();
    expect(safeHref("#\\x")).toBeNull();
    expect(safeHref("not a url")).toBeNull();
    expect(safeHref("")).toBeNull();
  });
});

describe("constants", () => {
  it("recognises page keys and locales", () => {
    expect(isPageKey("home")).toBe(true);
    expect(isPageKey("impressum")).toBe(true);
    expect(isPageKey("admin")).toBe(false);
    expect(isLegalPageKey("agb")).toBe(true);
    expect(isLegalPageKey("home")).toBe(false);
    expect(isContentLocale("de")).toBe(true);
    expect(isContentLocale("fr")).toBe(false);
  });

  it("slugifies titles in every supported language", () => {
    expect(slugify("Almanya'da Öğrenci Vizesi Işık")).toBe("almanya-da-ogrenci-vizesi-isik");
    expect(slugify("Straße & Größe")).toBe("strasse-grosse");
    expect(slugify("  --Hello  World--  ")).toBe("hello-world");
    expect(slugify("x".repeat(250))).toHaveLength(200);
  });
});
