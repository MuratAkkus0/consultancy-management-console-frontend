/**
 * The translation dictionary shape.
 *
 * Content comes from the locale files in `./locales` (see {@link ./loader}).
 * It is an open record rather than a type derived from one locale file, so
 * the translator accepts any dotted key string; call sites that need a
 * concrete type for arrays/objects should use `t.raw<T>(key)`.
 */
export type Dictionary = Record<string, unknown>;
