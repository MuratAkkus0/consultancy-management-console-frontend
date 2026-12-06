import { ImageResponse } from "next/og";
import { SUPPORTED_LOCALES, isLocale, type Locale } from "@/i18n/config";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import tr from "@/i18n/locales/tr.json";
import { DEMO } from "@/components/landing/demo-data";

/**
 * Social preview images of the landing page, one per language
 * (`/og/og-landing-de.png`, `-en`, `-tr`). Crawlers send no locale cookie, so
 * each language needs its own URL. Rendered once at build time.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

// ImageResponse renders without the app stylesheet. Match the palette in app/globals.css.
const BRAND = { night: "#0f172a", primary: "#0f766e", dark: "#115e59", mint: "#5eead4", light: "#ccfbf1" };

const SIZE = { width: 1200, height: 630 };
const COPY: Record<Locale, typeof de.landing> = { de: de.landing, en: en.landing, tr: tr.landing };

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ file: `og-landing-${locale}.png` }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const locale = /^og-landing-([a-z]{2})\.png$/.exec(file)?.[1];
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });

  const { brand, hero } = COPY[locale];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "64px 72px",
          color: "#fff",
          background:
            `radial-gradient(circle at 12% 8%, ${BRAND.primary}73, transparent 45%), radial-gradient(circle at 92% 70%, rgba(56,189,248,0.35), transparent 50%), ${BRAND.night}`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: `linear-gradient(135deg, ${BRAND.light}, ${BRAND.mint})`,
              }}
            />
            <div style={{ fontSize: 32, fontWeight: 700 }}>{brand}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
              {hero.titleLead}
            </div>
            <div style={{ fontSize: 64, fontWeight: 700, color: BRAND.mint, letterSpacing: -2 }}>
              {hero.titleHighlight}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#cbd5e1" }}>{hero.eyebrow}</div>
        </div>

        {/* Simplified product card with demo data */}
        <div
          style={{
            marginLeft: "auto",
            alignSelf: "center",
            width: 400,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            padding: 24,
            borderRadius: 24,
            background: "#fff",
            color: BRAND.night,
            boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontWeight: 700,
                background: `linear-gradient(135deg, ${BRAND.primary}, ${BRAND.dark})`,
              }}
            >
              {DEMO.student.initials}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{DEMO.student.name}</div>
              <div style={{ fontSize: 15, color: "#64748b" }}>{DEMO.checklist}</div>
            </div>
          </div>
          {DEMO.docs.map((doc, index) => (
            <div
              key={doc}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: 12,
                background: "#f8fafc",
                fontSize: 17,
              }}
            >
              <div style={{ display: "flex" }}>{doc}</div>
              <div
                style={{
                  display: "flex",
                  padding: "3px 12px",
                  borderRadius: 999,
                  fontSize: 14,
                  fontWeight: 700,
                  color: index < 3 ? "#065f46" : "#92400e",
                  background: index < 3 ? "#d1fae5" : "#fef3c7",
                }}
              >
                {index < 3 ? DEMO.status.approved : DEMO.status.pending}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    SIZE,
  );
}
