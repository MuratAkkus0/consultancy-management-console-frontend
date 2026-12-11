import * as fs from "node:fs";
import * as path from "node:path";
import { format } from "node:url";
import { getRedirectStatus } from "next/dist/lib/redirect-status";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { prepareDestination } from "next/dist/shared/lib/router/utils/prepare-destination";
import nextConfig from "./next.config";

// AKK-369: `/` (the landing page) is the only home page; the old CMS page at
// /home must permanently redirect to it on the server. The redirect is
// resolved here with the same Next.js helpers the server uses
// (path matching, destination building, status code).

async function resolveRedirect(path: string): Promise<{ status: number; location: string } | null> {
  const url = new URL(path, "https://example.test");
  const query = Object.fromEntries(url.searchParams);
  for (const route of (await nextConfig.redirects?.()) ?? []) {
    const params = getPathMatch(route.source, { removeUnnamedParams: true, strict: true })(url.pathname);
    if (!params) continue;
    const { parsedDestination } = prepareDestination({
      appendParamsToQuery: false,
      destination: route.destination,
      params,
      query,
    });
    return {
      status: getRedirectStatus(route as Parameters<typeof getRedirectStatus>[0]),
      location: format({ ...parsedDestination, search: undefined }),
    };
  }
  return null;
}

describe("next.config redirects", () => {
  it("declares /home -> / as a permanent redirect", async () => {
    expect(await nextConfig.redirects?.()).toContainEqual({ source: "/home", destination: "/", permanent: true });
  });

  it("redirects /home to / with 308", async () => {
    expect(await resolveRedirect("/home")).toEqual({ status: 308, location: "/" });
  });

  it("keeps the query string: /home?x=1 -> /?x=1", async () => {
    expect(await resolveRedirect("/home?x=1")).toEqual({ status: 308, location: "/?x=1" });
  });

  it("does not redirect / or other pages", async () => {
    expect(await resolveRedirect("/")).toBeNull();
    expect(await resolveRedirect("/homepage")).toBeNull();
    expect(await resolveRedirect("/services")).toBeNull();
  });
});

describe("next.config headers", () => {
  it("disables the X-Powered-By header (AKK-439)", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});

// AKK-874: every /api/v1/<prefix> the browser client calls must be rewritten to
// the backend, otherwise Next.js answers 404 itself.
describe("next.config rewrites cover every API prefix used in lib/api", () => {
  async function loadRewrites() {
    const prev = process.env.NEXT_PUBLIC_BACKEND_URL;
    process.env.NEXT_PUBLIC_BACKEND_URL = "http://backend.test";
    try {
      let rewrites: unknown[] = [];
      await jest.isolateModulesAsync(async () => {
        const mod = (await import("./next.config")).default;
        rewrites = (await mod.rewrites?.()) as unknown[];
      });
      return rewrites as { source: string; destination: string }[];
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_BACKEND_URL;
      else process.env.NEXT_PUBLIC_BACKEND_URL = prev;
    }
  }

  const dir = path.join(__dirname, "lib/api");
  const prefixes = new Set<string>();
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    for (const m of text.matchAll(/\/api\/v1\/([a-z0-9-]+)/g)) prefixes.add(m[1]);
  }

  it("finds the prefixes used by the client (sanity)", () => {
    expect(prefixes.has("students")).toBe(true);
    expect(prefixes.has("admin")).toBe(true);
  });

  it.each([...prefixes].sort())("/api/v1/%s/... is rewritten to the backend", async (prefix) => {
    const rewrites = await loadRewrites();
    // Some endpoints are exact paths (e.g. /api/v1/languages), others take a
    // sub-path; the prefix is covered if either form is rewritten.
    const probes = [`/api/v1/${prefix}`, `/api/v1/${prefix}/probe`];
    const hit = rewrites.some(
      (r) =>
        r.destination.startsWith("http://backend.test/api/v1/") &&
        probes.some((p) => getPathMatch(r.source, { removeUnnamedParams: true, strict: true })(p) !== false),
    );
    expect(hit).toBe(true);
  });
});
