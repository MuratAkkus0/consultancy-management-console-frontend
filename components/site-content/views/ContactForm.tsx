"use client";

import { useState, type FormEvent } from "react";
import { isEmail, list, obj, str } from "@/lib/site-content/read";
import type { JsonValue } from "@/lib/site-content/types";

// There is no contact endpoint in the backend, so the form opens the
// visitor's mail client with the message pre-filled (mailto:). Nothing is
// sent by this site.

/**
 * The mailto: URL for a submission. `to` must pass isEmail() (no URL
 * metacharacters), so it goes in as is: an encoded "@" (%40) is valid per
 * RFC 6068 but some mail clients mishandle it. Subject and body are encoded.
 */
export function buildMailto(
  to: string,
  values: { fullname: string; email: string; phone: string; interest: string; message: string },
): string {
  const subject = values.interest ? `${values.fullname} — ${values.interest}` : values.fullname;
  const body = [values.message, "", values.fullname, values.email, values.phone].join("\n");
  return `mailto:${to.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function ContactForm({ form, to }: { form: JsonValue | undefined; to: string }) {
  if (!isEmail(to)) return null;
  return <Form form={form} to={to} />;
}

function Form({ form, to }: { form: JsonValue | undefined; to: string }) {
  const fields = obj(form, "fields");
  const [values, setValues] = useState({ fullname: "", email: "", phone: "", interest: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const set = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!values.fullname.trim()) next.fullname = str(fields, "fullname.error");
    if (!values.email.trim()) next.email = str(fields, "email.errorRequired");
    else if (!isEmail(values.email)) next.email = str(fields, "email.errorInvalid");
    if (!values.interest) next.interest = str(fields, "interest.error");
    if (!values.message.trim()) next.message = str(fields, "message.error");
    if (Object.values(next).some(Boolean)) {
      setErrors(next);
      return;
    }
    window.location.assign(buildMailto(to, values));
    setDone(true);
  };

  const input = "w-full rounded-xl border border-line px-4 py-3 text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary";
  const label = (key: string) => str(fields, `${key}.label`);
  const placeholder = (key: string) => str(fields, `${key}.placeholder`);
  const error = (key: string) =>
    errors[key] ? <p className="mt-1 text-sm text-danger">{errors[key]}</p> : null;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-card border border-line bg-white p-6 shadow-card">
      {str(form, "title") && <h2 className="text-2xl font-bold text-ink">{str(form, "title")}</h2>}
      {done && str(form, "successMessage") && (
        <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
          {str(form, "successMessage")}
        </p>
      )}
      <div>
        <label htmlFor="contact-fullname" className="mb-1 block text-sm font-medium text-ink">{label("fullname")}</label>
        <input id="contact-fullname" className={input} placeholder={placeholder("fullname")} value={values.fullname} onChange={(e) => set("fullname", e.target.value)} />
        {error("fullname")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-medium text-ink">{label("email")}</label>
          <input id="contact-email" type="email" className={input} placeholder={placeholder("email")} value={values.email} onChange={(e) => set("email", e.target.value)} />
          {error("email")}
        </div>
        <div>
          <label htmlFor="contact-phone" className="mb-1 block text-sm font-medium text-ink">{label("phone")}</label>
          <input id="contact-phone" type="tel" className={input} placeholder={placeholder("phone")} value={values.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="contact-interest" className="mb-1 block text-sm font-medium text-ink">{label("interest")}</label>
        <select id="contact-interest" className={input} value={values.interest} onChange={(e) => set("interest", e.target.value)}>
          <option value="">{placeholder("interest")}</option>
          {list(fields, "interest.options").map((option, i) => (
            <option key={i} value={str(option, "label") || str(option, "value")}>
              {str(option, "label")}
            </option>
          ))}
        </select>
        {error("interest")}
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-1 block text-sm font-medium text-ink">{label("message")}</label>
        <textarea id="contact-message" rows={5} className={input} placeholder={placeholder("message")} value={values.message} onChange={(e) => set("message", e.target.value)} />
        {error("message")}
      </div>
      <button type="submit" className="btn btn--primary w-full justify-center">
        {str(form, "submitBtn")}
      </button>
    </form>
  );
}
