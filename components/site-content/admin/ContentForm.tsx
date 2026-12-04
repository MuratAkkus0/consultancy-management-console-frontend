"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import type { JsonValue, PageContent } from "@/lib/site-content/types";

// A form generated from the page's content JSON: strings become text inputs
// (long ones textareas), numbers number inputs, objects fieldsets and arrays
// repeatable sections (add / remove / reorder). The shape comes from the
// stored content, so every page key works without a hand-written form.

const LONG_TEXT_KEYS = new Set(["text", "description", "desc", "content", "answer", "subtitle", "bio", "tagline"]);

/** "titleHighlight" → "Title highlight", "success-stories" → "Success stories". */
export function humanize(key: string): string {
  if (key === "seo") return "SEO";
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Same shape as `value` with every leaf emptied — the template for a new item. */
export function blankCopy(value: JsonValue): JsonValue {
  if (typeof value === "string") return "";
  if (typeof value === "number") return 0;
  if (typeof value === "boolean") return false;
  if (value === null) return null;
  if (Array.isArray(value)) return value.length > 0 ? [blankCopy(value[0])] : [];
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blankCopy(v)]));
}

function isLong(key: string, value: string): boolean {
  return LONG_TEXT_KEYS.has(key) || value.length > 90 || value.includes("\n");
}

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-200";

function Field({
  id,
  name,
  value,
  onChange,
  disabled,
}: {
  id: string;
  name: string;
  value: JsonValue;
  onChange: (next: JsonValue) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("siteContent.form");
  const label = /^\d+$/.test(name) ? `#${Number(name) + 1}` : humanize(name);

  if (typeof value === "string") {
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-xs font-semibold text-gray-600">
          {label}
        </label>
        {isLong(name, value) ? (
          <textarea id={id} rows={Math.min(10, Math.max(3, value.split("\n").length + 1))} className={inputClass} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input id={id} type="text" className={inputClass} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        )}
      </div>
    );
  }

  if (typeof value === "number") {
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-xs font-semibold text-gray-600">
          {label}
        </label>
        <input
          id={id}
          type="number"
          className={inputClass}
          value={Number.isFinite(value) ? value : 0}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        />
      </div>
    );
  }

  if (typeof value === "boolean") {
    return (
      <label htmlFor={id} className="flex items-center gap-2 text-sm text-gray-700">
        <input id={id} type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
    );
  }

  if (value === null) {
    return (
      <div>
        <label htmlFor={id} className="mb-1 block text-xs font-semibold text-gray-600">
          {label}
        </label>
        <input id={id} type="text" className={inputClass} value="" disabled={disabled} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }

  if (Array.isArray(value)) {
    const move = (from: number, to: number) => {
      const next = [...value];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      onChange(next);
    };
    const add = () => onChange([...value, value.length > 0 ? blankCopy(value[value.length - 1]) : ""]);
    return (
      <fieldset className="rounded-xl border border-gray-200 p-4">
        <legend className="px-1 text-sm font-semibold text-gray-700">
          {label} <span className="font-normal text-gray-400">({value.length})</span>
        </legend>
        <ol className="space-y-3">
          {value.map((item, index) => (
            <li key={index} className="rounded-lg bg-gray-50 p-3">
              <div className="mb-2 flex items-center justify-end gap-1">
                <button type="button" className="rounded p-1 text-gray-500 hover:bg-white disabled:opacity-30" disabled={disabled || index === 0} onClick={() => move(index, index - 1)} aria-label={t("moveUp")} title={t("moveUp")}>
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" className="rounded p-1 text-gray-500 hover:bg-white disabled:opacity-30" disabled={disabled || index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={t("moveDown")} title={t("moveDown")}>
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" className="rounded p-1 text-red-500 hover:bg-white disabled:opacity-30" disabled={disabled} onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={t("removeItem")} title={t("removeItem")}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <Field id={`${id}-${index}`} name={String(index)} value={item} disabled={disabled} onChange={(next) => onChange(value.map((v, i) => (i === index ? next : v)))} />
            </li>
          ))}
        </ol>
        <button type="button" onClick={add} disabled={disabled} className="mt-3 inline-flex items-center gap-1 rounded-lg border border-dashed border-orange-300 px-3 py-1.5 text-sm font-medium text-orange-600 hover:bg-orange-50 disabled:opacity-50">
          <Plus className="h-4 w-4" /> {t("addItem")}
        </button>
      </fieldset>
    );
  }

  return (
    <fieldset className="space-y-3 rounded-xl border border-gray-200 p-4">
      <legend className="px-1 text-sm font-semibold text-gray-700">{label}</legend>
      <ObjectFields idPrefix={id} value={value} onChange={onChange} disabled={disabled} />
    </fieldset>
  );
}

function ObjectFields({
  idPrefix,
  value,
  onChange,
  disabled,
}: {
  idPrefix: string;
  value: { [key: string]: JsonValue };
  onChange: (next: { [key: string]: JsonValue }) => void;
  disabled?: boolean;
}) {
  return (
    <>
      {Object.entries(value).map(([key, child]) => (
        <Field key={key} id={`${idPrefix}-${key}`} name={key} value={child} disabled={disabled} onChange={(next) => onChange({ ...value, [key]: next })} />
      ))}
    </>
  );
}

/** Top-level sections are collapsible so long pages stay navigable. */
export default function ContentForm({
  value,
  onChange,
  disabled,
}: {
  value: PageContent;
  onChange: (next: PageContent) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("siteContent.form");
  const keys = Object.keys(value);
  if (keys.length === 0) {
    return <p className="text-sm text-gray-500">{t("empty")}</p>;
  }
  return (
    <div className="space-y-3">
      {keys.map((key) => {
        const child = value[key];
        const isGroup = child !== null && typeof child === "object";
        return isGroup ? (
          <details key={key} open={keys.length <= 3} className="rounded-xl border border-gray-100 bg-white shadow-sm">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-gray-800">{humanize(key)}</summary>
            <div className="space-y-3 border-t border-gray-100 p-4">
              {Array.isArray(child) ? (
                <Field id={`cf-${key}`} name={key} value={child} disabled={disabled} onChange={(next) => onChange({ ...value, [key]: next })} />
              ) : (
                <ObjectFields idPrefix={`cf-${key}`} value={child as { [key: string]: JsonValue }} disabled={disabled} onChange={(next) => onChange({ ...value, [key]: next })} />
              )}
            </div>
          </details>
        ) : (
          <div key={key} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <Field id={`cf-${key}`} name={key} value={child} disabled={disabled} onChange={(next) => onChange({ ...value, [key]: next })} />
          </div>
        );
      })}
    </div>
  );
}
