import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

/** Structure of a node with every leaf replaced by its type. */
function shape(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(shape);
  if (node !== null && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node as Record<string, unknown>).map(([k, v]) => [k, shape(v)]),
    );
  }
  return typeof node;
}

/** Every string in the tree, except optional ones that may be empty (fact units). */
function leaves(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (Array.isArray(node)) return node.flatMap(leaves);
  if (node !== null && typeof node === "object") {
    return Object.entries(node)
      .filter(([key]) => key !== "unit")
      .flatMap(([, value]) => leaves(value));
  }
  return [];
}

describe("landing locale files", () => {
  it("have the same keys, array lengths and value types in tr, en and de", () => {
    expect(shape(en.landing)).toEqual(shape(tr.landing));
    expect(shape(de.landing)).toEqual(shape(tr.landing));
  });

  it.each([
    ["tr", tr.landing],
    ["en", en.landing],
    ["de", de.landing],
  ])("contain no empty or placeholder strings (%s)", (_locale, landing) => {
    for (const text of leaves(landing)) {
      expect(text.trim()).not.toBe("");
      expect(text).not.toMatch(/lorem|ipsum|todo|tbd|xxx|placeholder/i);
    }
  });
});
