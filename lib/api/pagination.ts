import type { PaginatedResponse } from "./students";

/** Rows per request for "load everything" lists; the backend caps limit at 100. */
export const PAGE_SIZE = 100;

/**
 * Upper bound on pages for one "load everything" walk (10,000 rows at
 * PAGE_SIZE). It only exists so a wrong `total` or a backend that ignores
 * `page` can never turn into an endless request loop.
 */
export const MAX_PAGES = 100;

/**
 * Loads every page of a paginated list, one request per page.
 *
 * Stops at the first of: an empty page, a short page (fewer rows than the
 * page limit), the reported `total` reached, or `maxPages` requests.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: number, limit: number) => Promise<PaginatedResponse<T>>,
  { limit = PAGE_SIZE, maxPages = MAX_PAGES }: { limit?: number; maxPages?: number } = {}
): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchPage(page, limit);
    const batch = res.data ?? [];
    rows.push(...batch);
    // Trust the server's limit over ours: it may clamp the requested size.
    const pageLimit = res.pagination?.limit || limit;
    const total = res.pagination?.total;
    if (batch.length === 0 || batch.length < pageLimit) break;
    if (typeof total === "number" && rows.length >= total) break;
    if (page === maxPages) {
      console.error(`[fetchAllPages] stopped at the ${maxPages}-page cap with ${rows.length} rows loaded`);
    }
  }
  return rows;
}
