export function localeTag(locale: string): string {
  return locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-GB";
}

export function formatToday(locale: string, now: Date = new Date()): string {
  return now.toLocaleDateString(localeTag(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** "YYYY-MM-DD" or ISO string -> Date, or null when unparsable. */
export function parseDay(value: string | undefined | null): Date | null {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Relative time ("3 days ago") via Intl.RelativeTimeFormat. */
export function formatRelative(value: string | undefined | null, locale: string, now: Date = new Date()): string {
  const d = parseDay(value);
  if (!d) return "";
  const diffSec = Math.round((d.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(localeTag(locale), { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diffSec) >= secs) return rtf.format(Math.round(diffSec / secs), unit);
  }
  return rtf.format(0, "day");
}

export function formatDayShort(value: string | undefined | null, locale: string): string {
  const d = parseDay(value);
  return d ? d.toLocaleDateString(localeTag(locale), { day: "numeric", month: "short" }) : (value ?? "");
}

export function sortByDate<T extends { date: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (parseDay(a.date)?.getTime() ?? 0) - (parseDay(b.date)?.getTime() ?? 0));
}

export function initialsOf(first?: string, last?: string): string {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?";
}
