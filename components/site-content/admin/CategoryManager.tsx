"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ApiError } from "@/lib/api/client";
import { createCategory, deleteCategory, listCategories, updateCategory } from "@/lib/api/siteContent";
import { CONTENT_LOCALES, SLUG_PATTERN, slugify } from "@/lib/site-content/constants";
import type { BlogCategory, LocalizedName } from "@/lib/site-content/types";
import { Spinner } from "./ui";

type Draft = { id: string | null; slug: string; name: Record<string, string> };

const EMPTY: Draft = { id: null, slug: "", name: { tr: "", en: "", de: "" } };

export function validateCategory(draft: Draft): string | null {
  if (!draft.slug || !SLUG_PATTERN.test(draft.slug) || draft.slug.length > 200) return "validation.slugInvalid";
  if (!CONTENT_LOCALES.some((l) => draft.name[l]?.trim())) return "validation.nameRequired";
  return null;
}

const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary";

export default function CategoryManager() {
  const t = useTranslations("siteContent");
  const tf = useTranslations("formErrors");
  const [items, setItems] = useState<BlogCategory[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<BlogCategory | null>(null);

  // A promise chain, not async/await: state is only set in callbacks, so the
  // initial load from the effect never sets state synchronously.
  const load = useCallback(
    () =>
      listCategories()
        .then((res) => setItems(res.data))
        .catch((e) => {
          setItems([]);
          setError(e instanceof Error ? e.message : t("errors.load"));
        }),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const invalid = validateCategory(draft);
    if (invalid) {
      setFormError(t(invalid));
      return;
    }
    const name: LocalizedName = {};
    for (const l of CONTENT_LOCALES) if (draft.name[l]?.trim()) name[l] = draft.name[l].trim();
    setBusy(true);
    setFormError("");
    try {
      if (draft.id) await updateCategory(draft.id, { slug: draft.slug, name });
      else await createCategory({ slug: draft.slug, name });
      setDraft(null);
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError && e.status === 409 ? t("validation.slugTaken") : getFormErrorSummary(e, { t: tf, fallback: t("errors.save") }));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (category: BlogCategory) => {
    setError("");
    try {
      await deleteCategory(category.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errors.save"));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{t("categories.description")}</p>
        <button type="button" onClick={() => { setDraft(EMPTY); setFormError(""); }} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          <Plus className="h-4 w-4" /> {t("categories.new")}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {draft && (
        <form onSubmit={submit} noValidate className="space-y-3 rounded-xl border border-primary-light bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-gray-800">{draft.id ? t("categories.edit") : t("categories.new")}</p>
            <button type="button" onClick={() => setDraft(null)} aria-label={t("actions.cancel")} className="rounded p-1 text-gray-400 hover:bg-gray-50"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {CONTENT_LOCALES.map((l) => (
              <div key={l}>
                <label htmlFor={`category-name-${l}`} className="mb-1 block text-xs font-semibold text-gray-600">{t("categories.name")} ({l.toUpperCase()})</label>
                <input
                  id={`category-name-${l}`}
                  className={inputClass}
                  value={draft.name[l] ?? ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDraft((d) => d && ({ ...d, name: { ...d.name, [l]: value }, slug: !d.id && l === "tr" && (d.slug === slugify(d.name.tr ?? "")) ? slugify(value) : d.slug }));
                  }}
                />
              </div>
            ))}
            <div>
              <label htmlFor="category-slug" className="mb-1 block text-xs font-semibold text-gray-600">{t("blog.fields.slug")}</label>
              <input id="category-slug" className={inputClass} value={draft.slug} onChange={(e) => { const value = e.target.value.toLowerCase(); setDraft((d) => d && ({ ...d, slug: value })); }} />
            </div>
          </div>
          {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
          <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50">{t("actions.save")}</button>
        </form>
      )}

      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-500">{t("categories.empty")}</p>
      ) : (
        <ul className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white shadow-sm">
          {items.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <p className="font-medium text-gray-900">{c.name.tr || c.name.en || c.name.de || c.slug}</p>
                <p className="text-xs text-gray-400">
                  {c.slug} · {CONTENT_LOCALES.map((l) => `${l.toUpperCase()}: ${c.name[l] || "—"}`).join(" · ")}
                </p>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => { setDraft({ id: c.id, slug: c.slug, name: { tr: c.name.tr ?? "", en: c.name.en ?? "", de: c.name.de ?? "" } }); setFormError(""); }} className="rounded-lg p-1.5 text-primary hover:bg-primary-soft" aria-label={t("actions.edit")} title={t("actions.edit")}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setConfirm(c)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50" aria-label={t("actions.delete")} title={t("actions.delete")}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={t("categories.deleteTitle")}
        message={t("categories.deleteMessage")}
        confirmLabel={t("actions.delete")}
        cancelLabel={t("actions.cancel")}
        variant="danger"
        onConfirm={() => {
          const target = confirm;
          setConfirm(null);
          if (target) void remove(target);
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
