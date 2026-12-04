import type { Metadata } from "next";
import { getTranslations } from "@/i18n/server";
import { BlogListView } from "@/components/site-content/views/BlogViews";
import { ContentUnavailable } from "@/components/site-content/views/common";
import { SLUG_PATTERN } from "@/lib/site-content/constants";
import { fetchPublicBlogList, fetchPublicCategories } from "@/lib/site-content/public";
import { contentPageMetadata, loadPublicPage } from "@/lib/site-content/server";

export const revalidate = 60;

const PAGE_SIZE = 12;

type Props = { searchParams: Promise<{ category?: string | string[]; page?: string | string[] }> };

export function generateMetadata(): Promise<Metadata> {
  return contentPageMetadata("blog-page", "/blog");
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BlogPage({ searchParams }: Props) {
  const params = await searchParams;
  const rawCategory = first(params.category);
  const category = rawCategory && SLUG_PATTERN.test(rawCategory) ? rawCategory : undefined;
  const pageNumber = Math.max(1, Math.min(1000, Number.parseInt(first(params.page) ?? "1", 10) || 1));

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
