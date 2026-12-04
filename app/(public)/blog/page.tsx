import type { Metadata } from "next";
import { getLocale, getTranslations } from "@/i18n/server";
import { BlogListView } from "@/components/site-content/views/BlogViews";
import { ContentUnavailable } from "@/components/site-content/views/common";
import { SLUG_PATTERN } from "@/lib/site-content/constants";
import { fetchPublicBlogList, fetchPublicCategories } from "@/lib/site-content/public";
import { NOINDEX, contentPageMetadata, loadPublicPage } from "@/lib/site-content/server";

export const revalidate = 60;

const PAGE_SIZE = 12;

type Props = { searchParams: Promise<{ category?: string | string[]; page?: string | string[] }> };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function listParams(params: Awaited<Props["searchParams"]>) {
  const rawCategory = first(params.category);
  const category = rawCategory && SLUG_PATTERN.test(rawCategory) ? rawCategory : undefined;
  const pageNumber = Math.max(1, Math.min(1000, Number.parseInt(first(params.page) ?? "1", 10) || 1));
  return { category, pageNumber };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  // The list renders without the blog-page content, so a missing one is not a 404.
  const meta = await contentPageMetadata("blog-page", "/blog", { missingIsNotFound: false });
  const { category, pageNumber } = listParams(await searchParams);
  const locale = await getLocale();
  // Same URL as the page render below, so this is served from the data cache.
  const posts = await fetchPublicBlogList(locale, { page: pageNumber, limit: PAGE_SIZE, category });
  return posts.ok ? meta : { ...meta, robots: NOINDEX };
}

export default async function BlogPage({ searchParams }: Props) {
  const { category, pageNumber } = listParams(await searchParams);

  const { locale, result: pageResult } = await loadPublicPage("blog-page");
  const [posts, categories] = await Promise.all([
    fetchPublicBlogList(locale, { page: pageNumber, limit: PAGE_SIZE, category }),
    fetchPublicCategories(locale),
  ]);

  const t = await getTranslations("errors.contentUnavailable");
  if (!posts.ok) {
    return <ContentUnavailable title={t("title")} description={t("description")} />;
  }

  return (
    <BlogListView
      page={pageResult.ok ? pageResult.data.content : null}
      posts={posts.data.data}
      categories={categories.ok ? categories.data.data : []}
      activeCategory={category}
      pagination={posts.data.pagination}
      locale={locale}
      allLabel={t("allCategories")}
    />
  );
}
