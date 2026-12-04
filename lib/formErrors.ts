import { ApiError, type ApiFieldError } from "@/lib/api/client";

// Shared mapping from an API error to what a form shows: one message per
// field (next to its input) and a readable summary above the form. The
// backend sends `errors: [{ field, rule, params, message }]` on every 400
// from its validators; `rule` is translated here (DE/EN/TR via the
// `formErrors` namespace) and the backend's English `message` is the fallback.

/** Field path (e.g. "courseName", "user.firstName") → message. */
export type FieldErrors = Record<string, string>;

/** A translator bound to the `formErrors` namespace (useTranslations("formErrors")). */
export type FormErrorTranslator = (key: string) => string;

// Old backends answered every validation error with this bare text; it must
// never reach the UI.
const BARE_VALIDATION_MESSAGE = "Validation failed";

const RULES_WITHOUT_TRANSLATION = new Set(["custom", "unknown_field"]);

function format(template: string, params: Record<string, unknown> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] === undefined ? match : String(params[name])
  );
}

function translate(
  t: FormErrorTranslator | undefined,
  key: string,
  params?: Record<string, unknown>
): string | undefined {
  if (!t) return undefined;
  const value = t(key);
  // The translator answers a missing key with the key path itself.
  if (!value || value === key || value.endsWith(`.${key}`)) return undefined;
  return format(value, params);
}

function ruleKey(error: ApiFieldError): string | undefined {
  const rule = error.rule;
  if (!rule || RULES_WITHOUT_TRANSLATION.has(rule)) return undefined;
  if (rule === "too_small" && error.params?.inclusive === false) return "greater_than";
  if (rule === "too_big" && error.params?.inclusive === false) return "less_than";
  return rule;
}

/** The message for one field error, in the user's language when possible. */
export function localizeFieldError(error: ApiFieldError, t?: FormErrorTranslator): string {
  const key = ruleKey(error);
  return (key && translate(t, `rules.${key}`, error.params)) || error.message;
}

/** Field errors of an ApiError, keyed by field path. Empty when there are none. */
export function getFieldErrors(err: unknown, t?: FormErrorTranslator): FieldErrors {
  const result: FieldErrors = {};
  if (!(err instanceof ApiError) || !err.fieldErrors) return result;
  for (const e of err.fieldErrors) {
    // First message per field wins; a later one is usually a consequence.
    if (e.field && !(e.field in result)) result[e.field] = localizeFieldError(e, t);
  }
  return result;
}

export interface FormErrorSummaryOptions {
  t?: FormErrorTranslator;
  /** Shown when the error is not an ApiError (network failure etc.). */
  fallback: string;
  /**
   * Fields the form shows a message next to. Errors for other fields (and
   * object-level errors) are listed in the summary so nothing is hidden.
   * Omit to list every field error in the summary.
   */
  shownFields?: readonly string[];
  /** Human labels for field paths, used when listing a field in the summary. */
  labels?: Record<string, string>;
}

/**
 * A readable name for a field path the form has no label for:
 * "content.sections.0.ctaLabel" → "Content › Sections #1 › Cta label".
 */
export function humanizeField(path: string): string {
  return path
    .split(".")
    .map((part) => {
      if (/^\d+$/.test(part)) return `#${Number(part) + 1}`;
      const words = part.replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase();
      return words.charAt(0).toUpperCase() + words.slice(1);
    })
    .join(" › ")
    .replace(/ › #/g, " #");
}

/**
 * The text shown above the form. Never the bare "Validation failed": when the
 * fields are marked inline it asks the user to fix them; otherwise it lists
 * each field with its message.
 */
export function getFormErrorSummary(err: unknown, options: FormErrorSummaryOptions): string {
  const { t, fallback, shownFields, labels = {} } = options;
  if (!(err instanceof ApiError)) return fallback;

  const generic = translate(t, "summary") ?? "Please correct the highlighted fields.";
  const fieldErrors = err.fieldErrors ?? [];
  if (fieldErrors.length > 0) {
    const shown = new Set(shownFields ?? []);
    const hidden = fieldErrors.filter((e) => !e.field || !shown.has(e.field));
    if (hidden.length === 0) return generic;
    const lines = hidden.map((e) => {
      const message = localizeFieldError(e, t);
      if (!e.field) return message;
      return `${labels[e.field] ?? humanizeField(e.field)}: ${message}`;
    });
    const list = [...new Set(lines)].join(" ");
    if (hidden.length === fieldErrors.length) {
      return translate(t, "summaryList", { list }) ?? `Please check the following: ${list}`;
    }
    return `${generic} ${list}`;
  }

  if (!err.message || err.message === BARE_VALIDATION_MESSAGE) {
    return err.status === 400 ? generic : fallback;
  }
  return err.message;
}

/**
 * Client-side check before submit: every listed field must have a non-blank
 * value. Returns the same shape as getFieldErrors, so both feed one state.
 */
export function requiredFieldErrors<T extends object>(
  values: T,
  fields: readonly (keyof T & string)[],
  t?: FormErrorTranslator
): FieldErrors {
  const message = translate(t, "rules.required") ?? "This field is required.";
  const result: FieldErrors = {};
  for (const field of fields) {
    const value = values[field] as unknown;
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
      result[field] = message;
    }
  }
  return result;
}

export function hasFieldErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Drop blank optional strings before sending: the API reads "" as a value,
 * so an empty optional select or date would fail as "invalid option/date".
 */
export function omitBlank<T extends object>(values: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(values) as [keyof T, T[keyof T]][]) {
    if (typeof value === "string" && value.trim() === "") continue;
    result[key] = value;
  }
  return result;
}
