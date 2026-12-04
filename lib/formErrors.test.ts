import { ApiError, apiFetch, type ApiFieldError } from "@/lib/api/client";
import { createTranslator } from "@/i18n/translator";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import tr from "@/i18n/locales/tr.json";
import {
  getFieldErrors,
  getFormErrorSummary,
  hasFieldErrors,
  humanizeField,
  localizeFieldError,
  omitBlank,
  requiredFieldErrors,
} from "./formErrors";

const tEn = createTranslator(en, "formErrors");
const tDe = createTranslator(de, "formErrors");
const tTr = createTranslator(tr, "formErrors");

const required = (field: string): ApiFieldError => ({
  field,
  code: "too_small",
  rule: "required",
  message: "This field is required.",
});

const validationError = (...errors: ApiFieldError[]) =>
  new ApiError(400, "courseName: This field is required.", [], errors);

describe("localizeFieldError", () => {
  it("translates the rule and fills in its params", () => {
    const tooShort: ApiFieldError = {
      field: "password",
      rule: "too_short",
      params: { min: 8 },
      message: "Must be at least 8 characters.",
    };
    expect(localizeFieldError(tooShort, tEn)).toBe("Must be at least 8 characters.");
    expect(localizeFieldError(tooShort, tDe)).toBe("Mindestens 8 Zeichen erforderlich.");
    expect(localizeFieldError(tooShort, tTr)).toBe("En az 8 karakter olmalıdır.");
  });

  it("uses the exclusive wording for a strict bound", () => {
    expect(
      localizeFieldError(
        { field: "amount", rule: "too_small", params: { min: 0, inclusive: false }, message: "x" },
        tEn
      )
    ).toBe("Must be greater than 0.");
  });

  it("keeps the backend message for custom rules, unknown rules and without a translator", () => {
    const custom = { field: "", rule: "custom", message: "At least one field must be provided." };
    expect(localizeFieldError(custom, tEn)).toBe("At least one field must be provided.");
    expect(localizeFieldError({ field: "a", rule: "brand_new", message: "Backend text" }, tEn)).toBe(
      "Backend text"
    );
    expect(localizeFieldError(required("a"))).toBe("This field is required.");
  });
});

describe("getFieldErrors", () => {
  it("maps API field errors to a field → message record in the user's language", () => {
    const err = validationError(required("courseName"), {
      field: "startDate",
      rule: "invalid_date",
      message: "Enter a valid date (YYYY-MM-DD).",
    });
    expect(getFieldErrors(err, tTr)).toEqual({
      courseName: "Bu alan zorunludur.",
      startDate: "Geçerli bir tarih girin.",
    });
  });

  it("keeps the first message per field and skips object-level errors", () => {
    const err = validationError(
      required("courseName"),
      { field: "courseName", rule: "too_long", params: { max: 200 }, message: "x" },
      { field: "", rule: "custom", message: "At least one field must be provided." }
    );
    expect(getFieldErrors(err, tEn)).toEqual({ courseName: "This field is required." });
  });

  it("is empty for other errors", () => {
    expect(getFieldErrors(new Error("boom"))).toEqual({});
    expect(getFieldErrors(new ApiError(404, "Not found"))).toEqual({});
  });
});

describe("getFormErrorSummary", () => {
  const options = { t: tEn, fallback: "Could not save." };

  it("asks to fix the highlighted fields when every field is shown inline", () => {
    const err = validationError(required("courseName"));
    expect(getFormErrorSummary(err, { ...options, shownFields: ["courseName"] })).toBe(
      "Please correct the highlighted fields."
    );
  });

  it("lists fields the form does not show, with their labels", () => {
    const err = validationError(required("courseName"), required("consultantId"));
    expect(
      getFormErrorSummary(err, {
        ...options,
        shownFields: ["courseName"],
        labels: { consultantId: "Consultant" },
      })
    ).toBe("Please correct the highlighted fields. Consultant: This field is required.");
  });

  it("lists every field when the form shows none inline", () => {
    const err = validationError(required("email"));
    expect(getFormErrorSummary(err, { ...options, labels: { email: "Email" } })).toBe(
      "Please check the following: Email: This field is required."
    );
    expect(getFormErrorSummary(err, { t: tDe, fallback: "x", labels: { email: "E-Mail" } })).toBe(
      "Bitte prüfen Sie Folgendes: E-Mail: Dieses Feld ist erforderlich."
    );
  });

  it("never shows the bare 'Validation failed'", () => {
    const old = new ApiError(400, "Validation failed", [{ path: ["x"] }]);
    expect(getFormErrorSummary(old, options)).toBe("Please correct the highlighted fields.");
    expect(getFormErrorSummary(old, { fallback: "x" })).toBe("Please correct the highlighted fields.");
  });

  it("shows other API messages as they are and the fallback for non-API errors", () => {
    expect(getFormErrorSummary(new ApiError(409, "Slug already used."), options)).toBe("Slug already used.");
    expect(getFormErrorSummary(new ApiError(500, ""), options)).toBe("Could not save.");
    expect(getFormErrorSummary(new TypeError("Failed to fetch"), options)).toBe("Could not save.");
  });
});

describe("humanizeField", () => {
  it("turns a field path into words", () => {
    expect(humanizeField("courseName")).toBe("Course name");
    expect(humanizeField("content.sections.0.ctaLabel")).toBe("Content › Sections #1 › Cta label");
    expect(humanizeField("first_name")).toBe("First name");
  });

  it("is used in the summary when the form has no label for a field", () => {
    const err = validationError(required("user.firstName"));
    expect(getFormErrorSummary(err, { t: tEn, fallback: "x" })).toBe(
      "Please check the following: User › First name: This field is required."
    );
  });
});

describe("requiredFieldErrors / hasFieldErrors / omitBlank", () => {
  it("flags blank required fields only", () => {
    const errors = requiredFieldErrors({ a: "  ", b: "ok", c: undefined as string | undefined }, ["a", "b", "c"], tDe);
    expect(errors).toEqual({ a: "Dieses Feld ist erforderlich.", c: "Dieses Feld ist erforderlich." });
    expect(hasFieldErrors(errors)).toBe(true);
    expect(hasFieldErrors(requiredFieldErrors({ a: "x" }, ["a"]))).toBe(false);
  });

  it("drops blank strings and keeps everything else", () => {
    expect(omitBlank({ a: "", b: " ", c: "x", d: 0, e: false })).toEqual({ c: "x", d: 0, e: false });
  });
});

describe("locales", () => {
  const keys = (o: object, prefix = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === "object" ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`]
    );

  it("has the same formErrors keys in de, en and tr", () => {
    const enKeys = keys(en.formErrors).sort();
    expect(keys(de.formErrors).sort()).toEqual(enKeys);
    expect(keys(tr.formErrors).sort()).toEqual(enKeys);
  });
});

describe("apiFetch", () => {
  afterEach(() => {
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it("puts the backend's field errors on the ApiError", async () => {
    (globalThis as { fetch?: unknown }).fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () =>
        Promise.resolve({
          error: "courseName: This field is required.",
          message: "courseName: This field is required.",
          errors: [required("courseName"), { nope: true }],
          issues: [{ path: ["courseName"] }],
        }),
    });

    const err = await apiFetch("/api/v1/courses", { method: "POST" }).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe("courseName: This field is required.");
    expect((err as ApiError).fieldErrors).toEqual([required("courseName")]);
    expect((err as ApiError).issues).toEqual([{ path: ["courseName"] }]);
  });
});
