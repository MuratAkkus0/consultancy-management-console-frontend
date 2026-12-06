"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { createAuthor, deleteAuthor, listAuthors, updateAuthor } from "@/lib/api/siteContent";
import type { BlogAuthor } from "@/lib/site-content/types";
import ImageUpload from "./ImageUpload";
import { Spinner } from "./ui";

type Draft = { id: string | null; name: string; bio: string; avatarKey: string | null; avatarUrl: string | null };

const EMPTY: Draft = { id: null, name: "", bio: "", avatarKey: null, avatarUrl: null };

const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary";

export default function AuthorManager() {
  const t = useTranslations("siteContent");
  const tf = useTranslations("formErrors");
  const [items, setItems] = useState<BlogAuthor[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<BlogAuthor | null>(null);

  // Promise chain: state is only set in callbacks (see CategoryManager).
  const load = useCallback(
    () =>
      listAuthors()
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
    if (!draft.name.trim()) {
      setFormError(t("validation.nameRequired"));
      return;
    }
    setBusy(true);
    setFormError("");
    const input = { name: draft.name.trim(), bio: draft.bio.trim() || null, avatarKey: draft.avatarKey };
    try {
      if (draft.id) await updateAuthor(draft.id, input);
      else await createAuthor(input);
      setDraft(null);
      await load();
    } catch (e) {
      setFormError(getFormErrorSummary(e, { t: tf, fallback: t("errors.save") }));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (author: BlogAuthor) => {
    setError("");
    try {
      await deleteAuthor(author.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("errors.save"));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{t("authors.description")}</p>
        <button type="button" onClick={() => { setDraft(EMPTY); setFormError(""); }} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          <Plus className="h-4 w-4" /> {t("authors.new")}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {draft && (
        <form onSubmit={submit} noValidate className="space-y-3 rounded-xl border border-primary-light bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-gray-800">{draft.id ? t("authors.edit") : t("authors.new")}</p>
            <button type="button" onClick={() => setDraft(null)} aria-label={t("actions.cancel")} className="rounded p-1 text-gray-400 hover:bg-gray-50"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label htmlFor="author-name" className="mb-1 block text-xs font-semibold text-gray-600">{t("authors.name")}</label>
                <input id="author-name" className={inputClass} value={draft.name} onChange={(e) => { const value = e.target.value; setDraft((d) => d && ({ ...d, name: value })); }} />
              </div>
              <div>
                <label htmlFor="author-bio" className="mb-1 block text-xs font-semibold text-gray-600">{t("authors.bio")}</label>
                <textarea id="author-bio" rows={3} className={inputClass} value={draft.bio} onChange={(e) => { const value = e.target.value; setDraft((d) => d && ({ ...d, bio: value })); }} />
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-gray-600">{t("authors.avatar")}</p>
              <ImageUpload
                purpose="author-avatar"
                previewUrl={draft.avatarKey ? draft.avatarUrl : null}
                disabled={busy}
                onUploaded={(key, url) => setDraft((d) => d && ({ ...d, avatarKey: key, avatarUrl: url }))}
                onClear={() => setDraft((d) => d && ({ ...d, avatarKey: null, avatarUrl: null }))}
              />
            </div>
          </div>
          {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
          <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50">{t("actions.save")}</button>
        </form>
      )}

      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-500">{t("authors.empty")}</p>
      ) : (
        <ul className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white shadow-sm">
          {items.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="flex items-center gap-3">
                {a.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed media URL
                  <img src={a.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light font-bold text-primary-dark">{a.name.slice(0, 1)}</span>
                )}
                <div>
                  <p className="font-medium text-gray-900">{a.name}</p>
                  {a.bio && <p className="line-clamp-1 text-xs text-gray-400">{a.bio}</p>}
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => { setDraft({ id: a.id, name: a.name, bio: a.bio ?? "", avatarKey: a.avatarKey, avatarUrl: a.avatarUrl }); setFormError(""); }} className="rounded-lg p-1.5 text-primary hover:bg-primary-soft" aria-label={t("actions.edit")} title={t("actions.edit")}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setConfirm(a)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50" aria-label={t("actions.delete")} title={t("actions.delete")}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={t("authors.deleteTitle")}
        message={t("authors.deleteMessage")}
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
