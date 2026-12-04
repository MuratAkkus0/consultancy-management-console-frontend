"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Save, Send, Undo2 } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { ApiError } from "@/lib/api/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { getPage, publishPage, savePage, unpublishPage } from "@/lib/api/siteContent";
import { canEditPage } from "@/lib/site-content/access";
import {
  CONTENT_LOCALES,
  isPageKey,
  isRetiredPageKey,
  type ContentLocale,
  type PageKey,
} from "@/lib/site-content/constants";
import type { PageContent, PageRow } from "@/lib/site-content/types";
import PageView from "../views/PageView";
import ContentForm, { blankCopy } from "./ContentForm";
import { Forbidden, Spinner, useContentSubject } from "./ui";
import { SITE_CONTENT_BASE, StatusBadge } from "./SiteContentNav";

function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

/**
 * The saved row for a page/locale. When the locale has no row yet (404), the
 * draft starts as an emptied copy of another locale's content, so the form
 * has the page's shape; `row` is then null. Other errors are rethrown.
 */
export async function loadForEditing(
  pageKey: PageKey,
  locale: ContentLocale,
): Promise<{ row: PageRow | null; draft: PageContent }> {
  try {
    const row = await getPage(pageKey, locale);
    return { row, draft: row.content };
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 404)) throw e;
  }
  for (const other of CONTENT_LOCALES.filter((l) => l !== locale)) {
    try {
      return { row: null, draft: blankCopy((await getPage(pageKey, other)).content) as PageContent };
    } catch {
      // try the next locale
    }
  }
  return { row: null, draft: {} };
}

export default function PageEditor({ pageKey }: { pageKey: string }) {
  const subject = useContentSubject();
  const t = useTranslations("siteContent");

  if (!isPageKey(pageKey)) {
    return <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t("errors.unknownPage")}</p>;
  }
  // Retired pages (`home`, AKK-369): read-only note, no editor, no save/publish.
  if (isRetiredPageKey(pageKey)) return <RetiredPage pageKey={pageKey} />;
  // Legal pages: admin only (the backend answers 403 as well).
  if (!canEditPage(subject, pageKey)) return <Forbidden />;
  return <Editor pageKey={pageKey} />;
}

function RetiredPage({ pageKey }: { pageKey: PageKey }) {
  const t = useTranslations("siteContent");
  return (
    <div className="space-y-4">
      <Link href={SITE_CONTENT_BASE} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> {t("tabs.pages")}
      </Link>
      <h2 className="text-xl font-bold text-gray-900">{t(`pageNames.${pageKey}`)}</h2>
      <p role="note" className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
        {t("pages.retiredHome")}
      </p>
    </div>
  );
}

function Editor({ pageKey }: { pageKey: PageKey }) {
  const t = useTranslations("siteContent");
  const tf = useTranslations("formErrors");
  const [locale, setLocale] = useState<ContentLocale>("tr");
  const [row, setRow] = useState<PageRow | null>(null);
  const [draft, setDraft] = useState<PageContent>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PageRow | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // State is only set in the promise callbacks; the resets for a new locale
  // happen in switchLocale, so the effect never sets state synchronously.
  useEffect(() => {
    let cancelled = false;
    loadForEditing(pageKey, locale)
      .then((loaded) => {
        if (cancelled) return;
        setRow(loaded.row);
        setDraft(loaded.draft);
        setNotice(loaded.row ? "" : t("editor.newLocale"));
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setRow(null);
        setDraft({});
        setError(errorMessage(e, t("errors.load")));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pageKey, locale, t]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(row?.content ?? {}), [draft, row]);

  const switchLocale = (next: ContentLocale) => {
    if (next === locale) return;
    if (dirty && !window.confirm(t("editor.discardConfirm"))) return;
    setLoading(true);
    setError("");
    setNotice("");
    setPreview(null);
    setLocale(next);
  };

  const run = async (action: () => Promise<PageRow>, success: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = await action();
      setRow(saved);
      setDraft(saved.content);
      setPreview(null);
      setNotice(success);
    } catch (e) {
      setError(getFormErrorSummary(e, { t: tf, fallback: t("errors.save") }));
    } finally {
      setBusy(false);
    }
  };

  const showPreview = async () => {
    if (preview) {
      setPreview(null);
      return;
    }
    setPreviewLoading(true);
    setError("");
    try {
      // The authenticated management GET: shows the saved version, drafts included.
      setPreview(await getPage(pageKey, locale));
    } catch (e) {
      setError(errorMessage(e, t("errors.preview")));
    } finally {
      setPreviewLoading(false);
    }
  };

  const status = row?.status ?? "missing";

  return (
    <div className="space-y-4">
      <Link href={SITE_CONTENT_BASE} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowLeft className="h-4 w-4" /> {t("tabs.pages")}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-900">{t(`pageNames.${pageKey}`)}</h2>
          <StatusBadge status={status} />
          {dirty && <span className="text-xs font-medium text-amber-600">{t("editor.unsaved")}</span>}
        </div>
        <div role="tablist" aria-label={t("editor.locale")} className="inline-flex rounded-lg bg-gray-100 p-1">
          {CONTENT_LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={l === locale}
              onClick={() => switchLocale(l)}
              className={`rounded-md px-3 py-1 text-sm font-semibold ${l === locale ? "bg-white text-orange-600 shadow-sm" : "text-gray-500"}`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="sticky top-0 z-10 flex flex-wrap gap-2 rounded-xl border border-gray-100 bg-white/95 p-3 shadow-sm backdrop-blur">
        <button type="button" disabled={busy || loading} onClick={() => run(() => savePage(pageKey, locale, draft, "draft"), t("editor.savedDraft"))} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          <Save className="h-4 w-4" /> {t("actions.saveDraft")}
        </button>
        <button
          type="button"
          disabled={busy || loading}
          onClick={() =>
            run(
              () => (dirty || !row ? savePage(pageKey, locale, draft, "published") : publishPage(pageKey, locale)),
              t("editor.published"),
            )
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> {t("actions.publish")}
        </button>
        {row?.status === "published" && (
          <button type="button" disabled={busy || loading} onClick={() => run(() => unpublishPage(pageKey, locale), t("editor.unpublished"))} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
            <Undo2 className="h-4 w-4" /> {t("actions.unpublish")}
          </button>
        )}
        <button type="button" disabled={!row || previewLoading} onClick={showPreview} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          {preview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {preview ? t("actions.closePreview") : t("actions.preview")}
        </button>
      </div>

      {preview && (
        <section aria-label={t("actions.preview")} className="overflow-hidden rounded-xl border-2 border-dashed border-orange-200 bg-white">
          <p className="bg-orange-50 px-4 py-2 text-xs font-medium text-orange-700">
            {t("editor.previewNote")} {dirty && t("editor.previewUnsaved")}
          </p>
          <div className="site-content-preview max-h-[80vh] overflow-y-auto">
            <PageView pageKey={pageKey} content={preview.content} locale={locale} />
          </div>
        </section>
      )}

      {loading ? <Spinner /> : <ContentForm value={draft} onChange={setDraft} disabled={busy} />}
    </div>
  );
}
