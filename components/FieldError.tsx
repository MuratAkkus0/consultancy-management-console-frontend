// The message under a form field that failed validation (client-side or from
// the API, see lib/formErrors.ts). Renders nothing when there is no message.
export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}

/** Border classes for an input: red when it has an error, the usual grey otherwise. */
export function fieldBorder(hasError: boolean): string {
  return hasError ? "border-red-400 focus:ring-red-400" : "border-gray-200 focus:ring-orange-500";
}

/** aria props tying an input to its FieldError. */
export function fieldAria(id: string, message?: string) {
  return message ? { "aria-invalid": true as const, "aria-describedby": id } : {};
}
