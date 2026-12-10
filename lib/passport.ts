// Passport numbers (AKK-809): the API sends only the last four characters and
// whether a number is stored. The full number is fetched on demand through
// GET /students/:id/passport-number (student and assigned consultant only).
export const PASSPORT_MASK = "•••• ••••";

export function maskedPassport(last4?: string | null, isSet?: boolean): string {
  if (!isSet && !last4) return "—";
  return `${PASSPORT_MASK}${last4 ?? ""}`;
}
