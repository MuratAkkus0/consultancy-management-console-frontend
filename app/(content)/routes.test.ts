import { existsSync, readdirSync, statSync } from "fs";
import { join } from "path";

// Staging finding AKK-375: a route-level loading.tsx (Suspense boundary) above
// the content pages makes Next.js stream the 200 shell before the page runs,
// so notFound() for a draft/missing page answered 200 instead of 404. The
// content routes must stay in a group without any loading.tsx.

const GROUP = join(process.cwd(), "app", "(content)");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? [path, ...walk(path)] : [];
  });
}

describe("(content) route group", () => {
  it("has no loading.tsx anywhere, so notFound() yields a real 404", () => {
    const dirs = [GROUP, ...walk(GROUP)];
    const withLoading = dirs.filter((d) => ["loading.tsx", "loading.ts", "loading.jsx", "loading.js"].some((f) => existsSync(join(d, f))));
    expect(withLoading).toEqual([]);
  });

  it("holds every page that can call notFound()", () => {
    for (const route of ["services", "pricing", "about", "contact", "success-stories", "blog", join("blog", "[slug]")]) {
      expect(existsSync(join(GROUP, route, "page.tsx"))).toBe(true);
      expect(existsSync(join(process.cwd(), "app", "(public)", route))).toBe(false);
    }
  });

  it("does not bring back the retired /home route (AKK-369: /home redirects to /)", () => {
    expect(existsSync(join(GROUP, "home"))).toBe(false);
    expect(existsSync(join(process.cwd(), "app", "(public)", "home"))).toBe(false);
  });
});
