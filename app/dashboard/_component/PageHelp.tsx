"use client";

import { useState, useEffect, useRef } from "react";
import { X, CircleHelp } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { getPageHelp, type PageKey } from "@/lib/pageHelp";

interface PageHelpProps {
  pageKey: PageKey;
}

export default function PageHelp({ pageKey }: PageHelpProps) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const content = getPageHelp(pageKey, locale);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={content.title}
        title={content.title}
        className="inline-flex items-center p-1.5 rounded-full text-gray-500 bg-gray-100 hover:bg-primary-light hover:text-primary-dark transition-colors shrink-0"
      >
        <CircleHelp className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={() => setOpen(false)}
        >
          <div
            ref={panelRef}
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-md bg-white shadow-xl flex flex-col animate-[slideIn_0.2s_ease-out]"
          >
            <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900">{content.title}</h2>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Kapat"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <p className="text-sm text-gray-600 leading-relaxed">{content.summary}</p>

              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">
                  {locale === "tr"
                    ? "Bu sayfada ne yapabilirsiniz?"
                    : locale === "de"
                      ? "Was können Sie auf dieser Seite tun?"
                      : "What can you do on this page?"}
                </h3>
                <ul className="space-y-2.5">
                  {content.whatYouCanDo.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-gray-600">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {content.notes && content.notes.length > 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-amber-800 mb-2">
                    {locale === "tr"
                      ? "Önemli notlar"
                      : locale === "de"
                        ? "Wichtige Hinweise"
                        : "Important notes"}
                  </h3>
                  <ul className="space-y-1.5">
                    {content.notes.map((note, i) => (
                      <li key={i} className="text-sm text-amber-800 flex items-start gap-2">
                        <span className="mt-0.5 shrink-0">•</span>
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
