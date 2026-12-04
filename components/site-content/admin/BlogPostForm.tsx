"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Send, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { ApiError } from "@/lib/api/client";
import {
  createBlogPost,
  getBlogPost,
  listAuthors,
  listCategories,
  publishBlogPost,
  unpublishBlogPost,
  updateBlogPost,
} from "@/lib/api/siteContent";
import {
  CONTENT_LOCALES,
  MAX_MARKDOWN_LENGTH,
  SLUG_PATTERN,
  slugify,
  type ContentLocale,
  type ContentStatus,
} from "@/lib/site-content/constants";
import type { BlogAuthor, BlogCategory, BlogPost, BlogPostInput } from "@/lib/site-content/types";
import Markdown from "../Markdown";
import ImageUpload from "./ImageUpload";
import { Spinner } from "./ui";
import { SITE_CONTENT_BASE, StatusBadge } from "./SiteContentNav";

export interface BlogFormValues {
  locale: ContentLocale;
  title: string;
  slug: string;
  excerpt: string;
  bodyMarkdown: string;
  coverImageKey: string | null;
  categoryId: string;
  authorId: string;
  metaTitle: string;
  metaDescription: string;
}

export const EMPTY_BLOG_FORM: BlogFormValues = {
  locale: "tr",
  title: "",
  slug: "",
  excerpt: "",
  bodyMarkdown: "",
  coverImageKey: null,
  categoryId: "",
  authorId: "",
  metaTitle: "",
  metaDescription: "",
};

export type BlogFormErrors = Partial<Record<keyof BlogFormValues, string>>;

/** Client-side checks mirroring the backend's zod rules; returns i18n keys. */
export function validateBlogForm(values: BlogFormValues): BlogFormErrors {
  const errors: BlogFormErrors = {};
  if (!values.title.trim()) errors.title = "validation.titleRequired";
  else if (values.title.length > 300) errors.title = "validation.titleTooLong";
  if (!values.slug) errors.slug = "validation.slugRequired";
  else if (!SLUG_PATTERN.test(values.slug) || values.slug.length > 200) errors.slug = "validation.slugInvalid";
  if (!values.bodyMarkdown.trim()) errors.bodyMarkdown = "validation.bodyRequired";
  else if (values.bodyMarkdown.length > MAX_MARKDOWN_LENGTH) errors.bodyMarkdown = "validation.bodyTooLong";
  return errors;
}

export function toBlogInput(values: BlogFormValues): BlogPostInput {
  const orNull = (s: string) => (s.trim() ? s.trim() : null);
  return {
    locale: values.locale,
    title: values.title.trim(),
    slug: values.slug,
    excerpt: orNull(values.excerpt),
    bodyMarkdown: values.bodyMarkdown,
    coverImageKey: values.coverImageKey,
    categoryId: values.categoryId || null,
    authorId: values.authorId || null,
    metaTitle: orNull(values.metaTitle),
    metaDescription: orNull(values.metaDescription),
  };
}

function fromPost(post: BlogPost): BlogFormValues {
  return {
    locale: post.locale,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    bodyMarkdown: post.bodyMarkdown,
    coverImageKey: post.coverImageKey,
    categoryId: post.categoryId ?? "",
    authorId: post.authorId ?? "",
    metaTitle: post.metaTitle ?? "",
    metaDescription: post.metaDescription ?? "",
  };
}

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200";

export default function BlogPostForm({ postId }: { postId?: string }) {
  const t = useTranslations("siteContent");
  const tf = useTranslations("formErrors");
  const { locale: uiLocale } = useLocale();
  const router = useRouter();
  const [values, setValues] = useState<BlogFormValues>(EMPTY_BLOG_FORM);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [errors, setErrors] = useState<BlogFormErrors>({});
  const [loading, setLoading] = useState(Boolean(postId));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");

  useEffect(() => {
    listCategories().then((r) => setCategories(r.data)).catch(() => setCategories([]));
    listAuthors().then((r) => setAuthors(r.data)).catch(() => setAuthors([]));
  }, []);

  useEffect(() => {
    if (!postId) return;
    getBlogPost(postId)
      .then((p) => {
        setPost(p);
        setValues(fromPost(p));
        setCoverUrl(p.coverImageUrl);
      })
      .catch((e) => setError(e instanceof Error ? e.message : t("errors.load")))
      .finally(() => setLoading(false));
  }, [postId, t]);

  const set = <K extends keyof BlogFormValues>(key: K, value: BlogFormValues[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "title" && !slugTouched) next.slug = slugify(String(value));
      return next;
    });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const save = async (status?: ContentStatus) => {
    const found = validateBlogForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const input = toBlogInput(values);
      let saved: BlogPost;
      if (post) {
        saved = await updateBlogPost(post.id, input);
        if (status === "published" && saved.status !== "published") saved = await publishBlogPost(post.id);
      } else {
        saved = await createBlogPost({ ...input, status: status ?? "draft" });
      }
      setPost(saved);
      setValues(fromPost(saved));
      setCoverUrl(saved.coverImageUrl);
      setNotice(status === "published" ? t("editor.published") : t("editor.savedDraft"));
      if (!post) router.replace(`${SITE_CONTENT_BASE}/blog/${saved.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setErrors({ slug: "validation.slugTaken" });
      } else {
        setError(getFormErrorSummary(e, { t: tf, fallback: t("errors.save") }));
      }
    } finally {
      setBusy(false);
    }
  };

  const unpublish = async () => {
    if (!post) return;
    setBusy(true);
    setError("");
    try {
      const saved = await unpublishBlogPost(post.id);
      setPost(saved);
      setNotice(t("editor.unpublished"));
    } catch (e) {
      setError(getFormErrorSummary(e, { t: tf, fallback: t("errors.save") }));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save(post?.status === "published" ? "published" : "draft");
  };

  if (loading) return <Spinner />;

  const fieldError = (key: keyof BlogFormValues) =>
    errors[key] ? <p className="mt-1 text-xs text-red-600">{t(errors[key] as string)}</p> : null;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Link href={`${SITE_CONTENT_BASE}/blog`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> {t("tabs.blog")}
      </Link>
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-gray-900">{post ? t("blog.edit") : t("blog.new")}</h2>
        {post && <StatusBadge status={post.status} />}
      </div>

      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div>
            <label htmlFor="blog-title" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.title")}</label>
            <input id="blog-title" className={inputClass} value={values.title} onChange={(e) => set("title", e.target.value)} />
            {fieldError("title")}
          </div>
          <div>
            <label htmlFor="blog-slug" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.slug")}</label>
            <input
              id="blog-slug"
              className={inputClass}
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase());
              }}
            />
            {fieldError("slug")}
          </div>
          <div>
            <label htmlFor="blog-excerpt" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.excerpt")}</label>
            <textarea id="blog-excerpt" rows={2} className={inputClass} value={values.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="blog-body" className="text-xs font-semibold text-gray-600">{t("blog.fields.body")}</label>
              <div role="tablist" className="inline-flex rounded-lg bg-gray-100 p-0.5 text-xs">
                {(["write", "preview"] as const).map((key) => (
                  <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-md px-2.5 py-1 font-semibold ${tab === key ? "bg-white text-orange-600 shadow-sm" : "text-gray-500"}`}>
                    {t(`blog.${key}`)}
                  </button>
                ))}
              </div>
            </div>
            {tab === "write" ? (
              <textarea id="blog-body" rows={18} className={`${inputClass} font-mono`} value={values.bodyMarkdown} onChange={(e) => set("bodyMarkdown", e.target.value)} />
            ) : (
              <div className="min-h-[20rem] rounded-lg border border-gray-200 p-4">
                <Markdown className="markdown-body">{values.bodyMarkdown}</Markdown>
              </div>
            )}
            <p className="mt-1 text-xs text-gray-400">{t("blog.markdownHint")} · {values.bodyMarkdown.length.toLocaleString(uiLocale)} / {MAX_MARKDOWN_LENGTH.toLocaleString(uiLocale)}</p>
            {fieldError("bodyMarkdown")}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div>
              <label htmlFor="blog-locale" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.locale")}</label>
              <select id="blog-locale" className={inputClass} value={values.locale} onChange={(e) => set("locale", e.target.value as ContentLocale)}>
                {CONTENT_LOCALES.map((l) => (
                  <option key={l} value={l}>{l.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="blog-category" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.category")}</label>
              <select id="blog-category" className={inputClass} value={values.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name[values.locale] || c.name.tr || c.name.en || c.name.de || c.slug}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="blog-author" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.author")}</label>
              <select id="blog-author" className={inputClass} value={values.authorId} onChange={(e) => set("authorId", e.target.value)}>
                <option value="">—</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-gray-600">{t("blog.fields.cover")}</p>
              <ImageUpload
                purpose="blog-cover"
                previewUrl={values.coverImageKey ? coverUrl : null}
                disabled={busy}
                onUploaded={(key, url) => {
                  set("coverImageKey", key);
                  setCoverUrl(url);
                }}
                onClear={() => {
                  set("coverImageKey", null);
                  setCoverUrl(null);
                }}
              />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-gray-800">SEO</p>
            <div>
              <label htmlFor="blog-meta-title" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.metaTitle")}</label>
              <input id="blog-meta-title" className={inputClass} value={values.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
            </div>
            <div>
              <label htmlFor="blog-meta-description" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.metaDescription")}</label>
              <textarea id="blog-meta-description" rows={3} className={inputClass} value={values.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void save("draft")} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              <Save className="h-4 w-4" /> {post?.status === "published" ? t("actions.save") : t("actions.saveDraft")}
            </button>
            <button type="button" disabled={busy} onClick={() => void save("published")} className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
              <Send className="h-4 w-4" /> {t("actions.publish")}
            </button>
            {post?.status === "published" && (
              <button type="button" disabled={busy} onClick={() => void unpublish()} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                <Undo2 className="h-4 w-4" /> {t("actions.unpublish")}
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
