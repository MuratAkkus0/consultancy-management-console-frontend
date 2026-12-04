"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Send, Trash2, Undo2 } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  deleteBlogPost,
  listBlogPosts,
  publishBlogPost,
  unpublishBlogPost,
  type BlogPostFilters,
} from "@/lib/api/siteContent";
import { CONTENT_LOCALES, type ContentLocale, type ContentStatus } from "@/lib/site-content/constants";
import type { BlogPost, Pagination } from "@/lib/site-content/types";
import { Spinner } from "./ui";
import { SITE_CONTENT_BASE, StatusBadge } from "./SiteContentNav";

const PAGE_SIZE = 20;

export default function BlogPostList() {
  const t = useTranslations("siteContent");
  const [filters, setFilters] = useState<{ locale: ContentLocale | ""; status: ContentStatus | "" }>({ locale: "", status: "" });
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<BlogPost | null>(null);

  // Promise chain: state is only set in callbacks, never synchronously from the effect.
  const load = useCallback(() => {
    const query: BlogPostFilters = { ...filters, page, limit: PAGE_SIZE };
    return listBlogPosts(query)
      .then((res) => {
        setError("");
        setPosts(res.data);
        setPagination(res.pagination);
      })
      .catch((e) => {
        setPosts([]);
        setError(e instanceof Error ? e.message : t("errors.load"));
      });
  }, [filters, page, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errors.save"));
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.limit)) : 1;
  const select = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="blog-filter-locale" className="mb-1 block text-xs font-semibold text-gray-500">{t("blog.locale")}</label>
          <select id="blog-filter-locale" className={select} value={filters.locale} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, locale: e.target.value as ContentLocale | "" })); }}>
            <option value="">{t("blog.all")}</option>
            {CONTENT_LOCALES.map((l) => (
              <option key={l} value={l}>{l.toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="blog-filter-status" className="mb-1 block text-xs font-semibold text-gray-500">{t("blog.status")}</label>
          <select id="blog-filter-status" className={select} value={filters.status} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as ContentStatus | "" })); }}>
            <option value="">{t("blog.all")}</option>
            <option value="draft">{t("status.draft")}</option>
            <option value="published">{t("status.published")}</option>
          </select>
        </div>
        <Link href={`${SITE_CONTENT_BASE}/blog/new`} className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600">
          <Plus className="h-4 w-4" /> {t("blog.new")}
        </Link>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {posts === null ? (
        <Spinner />
      ) : posts.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-500">{t("blog.empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 text-xs uppercase text-gray-400">
              <tr>
                <th className="px-4 py-3">{t("blog.titleCol")}</th>
                <th className="px-4 py-3">{t("blog.locale")}</th>
                <th className="px-4 py-3">{t("blog.status")}</th>
                <th className="px-4 py-3">{t("pages.updatedAt")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{post.title}</p>
                    <p className="text-xs text-gray-400">/blog/{post.slug}</p>
                  </td>
                  <td className="px-4 py-3">{post.locale.toUpperCase()}</td>
                  <td className="px-4 py-3"><StatusBadge status={post.status} /></td>
                  <td className="px-4 py-3 text-gray-500">{new Date(post.updatedAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`${SITE_CONTENT_BASE}/blog/${post.id}`} className="rounded-lg p-1.5 text-orange-500 hover:bg-orange-50" title={t("actions.edit")} aria-label={t("actions.edit")}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                      {post.status === "published" ? (
                        <button type="button" disabled={busyId === post.id} onClick={() => act(post.id, () => unpublishBlogPost(post.id))} className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 disabled:opacity-50" title={t("actions.unpublish")} aria-label={t("actions.unpublish")}>
                          <Undo2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <button type="button" disabled={busyId === post.id} onClick={() => act(post.id, () => publishBlogPost(post.id))} className="rounded-lg p-1.5 text-green-600 hover:bg-green-50 disabled:opacity-50" title={t("actions.publish")} aria-label={t("actions.publish")}>
                          <Send className="h-4 w-4" />
                        </button>
                      )}
                      <button type="button" disabled={busyId === post.id} onClick={() => setConfirm(post)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50" title={t("actions.delete")} aria-label={t("actions.delete")}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">‹</button>
          <span>{page} / {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">›</button>
        </div>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={t("blog.deleteTitle")}
        message={t("blog.deleteMessage").replace("{title}", confirm?.title ?? "")}
        confirmLabel={t("actions.delete")}
        cancelLabel={t("actions.cancel")}
        variant="danger"
        onConfirm={() => {
          const target = confirm;
          setConfirm(null);
          if (target) void act(target.id, () => deleteBlogPost(target.id));
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
