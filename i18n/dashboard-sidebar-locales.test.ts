import tr from "./locales/tr.json";
import en from "./locales/en.json";
import de from "./locales/de.json";

type Dict = Record<string, unknown>;

function leafPaths(obj: Dict, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? leafPaths(v as Dict, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}
function pick(dict: Dict, path: string): Dict {
  return path.split(".").reduce((acc, k) => acc[k] as Dict, dict);
}

const SECTIONS = [
  "dashboard.sidebar",
  "dashboard.states",
  "adminOverviewPage",
  "advisorOverviewPage",
  "overviewPage",
];

describe("AKK-680 dashboard locale keys", () => {
  it.each(SECTIONS)("%s has identical keys in tr, en and de", (section) => {
    const keys = leafPaths(pick(tr as Dict, section)).sort();
    expect(leafPaths(pick(en as Dict, section)).sort()).toEqual(keys);
    expect(leafPaths(pick(de as Dict, section)).sort()).toEqual(keys);
  });

  it("keeps the Turkish waiting copy", () => {
    expect(pick(tr as Dict, "dashboard.sidebar").waitingForAdvisor).toBe("Danışman atanması bekleniyor...");
  });

  it("keeps the existing sidebar labels", () => {
    const sb = pick(tr as Dict, "dashboard.sidebar");
    for (const k of ["dashboard", "basvurularim", "logout", "siteContent", "kassenbuch", "adminRetention"]) {
      expect(typeof sb[k]).toBe("string");
    }
  });
});
