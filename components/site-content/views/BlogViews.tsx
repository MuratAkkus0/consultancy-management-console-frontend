import Link from "next/link";
import { str } from "@/lib/site-content/read";
import type {
  PageContent,
  Pagination,
  PublicBlogListItem,
  PublicBlogPost,
  PublicCategory,
} from "@/lib/site-content/types";
import Markdown from "../Markdown";
import { ContentBanner } from "./common";

function formatDate(value: string | null, locale: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}

function blogHref(params: { category?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const s = search.toString();
  return s ? `/blog?${s}` : "/blog";
}

function Cover({ url, alt }: { url: string | null; alt: string }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  // eslint-disable-next-line @next/next/no-img-element -- backend media redirects to short-lived signed URLs
  return <img src={url} alt={alt} loading="lazy" className="h-48 w-full object-cover" />;
}

export function BlogListView({
  page,
  posts,
  categories,
  activeCategory,
  pagination,
  locale,
  allLabel,
}: {
  page: PageContent | null;
  posts: PublicBlogListItem[];
  categories: PublicCategory[];
  activeCategory?: string;
  pagination: Pagination | null;
  locale: string;
  /** Label of the "all categories" filter. */
  allLabel: string;
}) {
  const totalPages = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.limit)) : 1;
  const current = pagination?.page ?? 1;
  return (
    <>
      <ContentBanner
        badge={str(page ?? undefined, "header.badge")}
        title={str(page ?? undefined, "header.title") || "Blog"}
        subtitle={str(page ?? undefined, "header.subtitle")}
      />
      <section className="py-16">
        <div className="container">
          {categories.length > 0 && (
            <nav aria-label="Categories" className="mb-10 flex flex-wrap gap-2">
              <Link
                href={blogHref({})}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${!activeCategory ? "bg-primary text-white" : "bg-canvas text-muted hover:text-ink"}`}
              >
                {allLabel}
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={blogHref({ category: category.slug })}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${activeCategory === category.slug ? "bg-primary text-white" : "bg-canvas text-muted hover:text-ink"}`}
                >
                  {category.name}
                </Link>
              ))}
            </nav>
          )}

          {posts.length === 0 ? (
            <p className="py-12 text-center text-muted">{str(page ?? undefined, "page.noResults")}</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article key={post.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
                  <Cover url={post.coverImageUrl} alt={post.title} />
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      {post.category && <span className="font-semibold text-orange-600">{post.category.name}</span>}
                      <span>{formatDate(post.publishedAt, locale)}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-ink">
                      <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="hover:text-orange-600">
                        {post.title}
                      </Link>
                    </h2>
                    {post.excerpt && <p className="mt-2 flex-1 text-muted">{post.excerpt}</p>}
                    <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="mt-4 font-semibold text-orange-600 hover:underline">
                      {str(page ?? undefined, "page.readMore") || "→"}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-12 flex justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={blogHref({ category: activeCategory, page: n })}
                  aria-current={n === current ? "page" : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-semibold ${n === current ? "bg-primary text-white" : "bg-canvas text-muted"}`}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>
    </>
  );
}

export function BlogPostView({
  post,
  page,
  locale,
}: {
  post: PublicBlogPost;
  page: PageContent | null;
  locale: string;
}) {
  return (
    <article className="pb-16 pt-32">
      <div className="container max-w-3xl">
        <Link href="/blog" className="text-sm font-medium text-orange-600 hover:underline">
          ← {str(page ?? undefined, "header.backLink") || "Blog"}
        </Link>
        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {post.category && <span className="font-semibold text-orange-600">{post.category.name}</span>}
            <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt, locale)}</time>
          </div>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight text-ink">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-lg text-muted">{post.excerpt}</p>}
        </header>
        {post.coverImageUrl && /^https?:\/\//i.test(post.coverImageUrl) && (
          <div className="mt-8 overflow-hidden rounded-card">
            {/* eslint-disable-next-line @next/next/no-img-element -- signed media URL */}
            <img src={post.coverImageUrl} alt={post.title} className="w-full object-cover" />
          </div>
        )}
        <Markdown className="markdown-body mt-10">{post.bodyMarkdown}</Markdown>
        {post.author && (
          <footer className="mt-12 flex items-center gap-4 rounded-card bg-canvas p-6">
            {post.author.avatarUrl && /^https?:\/\//i.test(post.author.avatarUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed media URL
              <img src={post.author.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-xl font-bold text-orange-700">
                {post.author.name.slice(0, 1)}
              </span>
            )}
            <div>
              <p className="font-bold text-ink">{post.author.name}</p>
              {post.author.bio && <p className="text-sm text-muted">{post.author.bio}</p>}
            </div>
          </footer>
        )}
      </div>
    </article>
  );
}
