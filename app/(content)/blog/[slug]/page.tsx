import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "@/i18n/server";
import { BlogPostView } from "@/components/site-content/views/BlogViews";
import { ContentUnavailable } from "@/components/site-content/views/common";
import { SLUG_PATTERN } from "@/lib/site-content/constants";
import { fetchPublicBlogPost, fetchPublicPage } from "@/lib/site-content/public";
import { NOINDEX, seoMetadata } from "@/lib/site-content/server";
import { PUBLIC_SITE_URL } from "@/lib/site-config";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const locale = await getLocale();
  if (!SLUG_PATTERN.test(slug) || slug.length > 200) {
    return { locale, post: { ok: false as const, reason: "not-found" as const } };
  }
  return { locale, post: await fetchPublicBlogPost(slug, locale) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await load(slug);
  // A draft or missing post is a 404. The (content) group has no loading.tsx,
  // so nothing is streamed before this runs and the response status is 404.
  if (!post.ok) {
    if (post.reason === "not-found") notFound();
    return { robots: NOINDEX };
  }
  const p = post.data;
  const meta = seoMetadata(
    { title: p.metaTitle || p.title, description: p.metaDescription || p.excerpt || "" },
    `/blog/${p.slug}`,
  );
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      url: `${PUBLIC_SITE_URL}/blog/${p.slug}`,
      ...(p.publishedAt ? { publishedTime: p.publishedAt } : {}),
      ...(p.coverImageUrl ? { images: [{ url: p.coverImageUrl }] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const { locale, post } = await load(slug);
  if (!post.ok) {
    if (post.reason === "not-found") notFound();
    const t = await getTranslations("errors.contentUnavailable");
    return <ContentUnavailable title={t("title")} description={t("description")} />;
  }
  const page = await fetchPublicPage("blog-page", locale);
  return <BlogPostView post={post.data} page={page.ok ? page.data.content : null} locale={locale} />;
}
