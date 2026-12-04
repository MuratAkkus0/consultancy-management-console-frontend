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
