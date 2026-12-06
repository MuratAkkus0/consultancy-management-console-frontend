"use client";

import { useEffect, useRef, useState } from "react";
import { saveAs } from "file-saver";
import { AlertCircle, Download, Loader2, Pencil, X } from "lucide-react";
import {
  buildContractDocxBlob,
  captureContainerToPdfBlob,
  contractFileName,
  renderContractToContainer,
} from "@/lib/generateContract";
import type { PreInterviewData } from "@/types/preInterview";

type Props = {
  preInterview: PreInterviewData;
  templateKey: string;
  title: string;
  onClose: () => void;
};

export default function ContractPdfModal({
  preInterview,
  templateKey,
  title,
  onClose,
}: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [editMode, setEditMode] = useState(false);
  const [generating, setGenerating] = useState<"idle" | "working" | "done">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const blob = await buildContractDocxBlob(preInterview, templateKey);
        if (cancelled || !bodyRef.current) return;
        await renderContractToContainer(blob, bodyRef.current);
        if (cancelled) return;
        setStatus("ready");
      } catch (e) {
        console.error("[contract modal render]", e);
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [preInterview, templateKey]);

  const handleGeneratePdf = async () => {
    if (!bodyRef.current || generating !== "idle" || status !== "ready") return;
    setGenerating("working");
    setError("");
    try {
      const blob = await captureContainerToPdfBlob(bodyRef.current);
      saveAs(blob, contractFileName(preInterview, "pdf", templateKey));
      setGenerating("done");
      setTimeout(() => onClose(), 2000);
    } catch (e) {
      console.error("[contract pdf capture]", e);
      setError("PDF oluşturulamadı. Lütfen tekrar deneyin.");
      setGenerating("idle");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              İçeriği düzenleyip PDF olarak indirin. Düzenlemeler öğrenciye kaydedilmez.
            </p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <button
            onClick={() => setEditMode((v) => !v)}
            disabled={status !== "ready"}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              editMode
                ? "bg-gray-900 text-white"
                : "bg-primary text-white hover:bg-primary-dark"
            }`}
          >
            {editMode ? (
              <>
                <Pencil className="w-4 h-4" />
                Düzenlemeyi Kilitle
              </>
            ) : (
              <>
                <Pencil className="w-4 h-4" />
                Düzenlemeyi Etkinleştir
              </>
            )}
          </button>
          <p className="text-xs text-gray-400">
            {editMode
              ? "Sözleşme metnini doğrudan tıklayıp düzenleyebilirsiniz."
              : "Metni değiştirmek için düzenlemeyi etkinleştirin."}
          </p>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-gray-100 relative">
          {status === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10 pointer-events-none">
              <div className="flex flex-col items-center gap-3 text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm">Sözleşme hazırlanıyor...</p>
              </div>
            </div>
          )}

          {generating === "working" && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20">
              <div className="flex flex-col items-center gap-4 rounded-xl bg-white px-8 py-6 shadow-lg border border-gray-100">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-900">PDF oluşturuluyor...</p>
                  <p className="text-xs text-gray-400 mt-1">Bu işlem birkaç saniye sürebilir.</p>
                </div>
              </div>
            </div>
          )}

          {generating === "done" && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20">
              <div className="flex flex-col items-center gap-4 rounded-xl bg-white px-8 py-6 shadow-lg border border-gray-100">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-900">İndirme başlatıldı</p>
                  <p className="text-xs text-gray-400 mt-1">Pencere otomatik olarak kapanacak.</p>
                </div>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 z-10">
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="w-5 h-5" />
                <p className="text-sm">Sözleşme oluşturulamadı.</p>
              </div>
              <button
                onClick={onClose}
                className="mt-4 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-lg"
              >
                Kapat
              </button>
            </div>
          )}

          <div className="overflow-x-auto flex justify-center">
            <div
              ref={bodyRef}
              contentEditable={editMode}
              suppressContentEditableWarning
              style={{
                width: 794,
                backgroundColor: "#ffffff",
                outline: editMode ? "2px dashed var(--color-primary)" : "none",
                outlineOffset: 2,
                minHeight: status === "loading" ? 400 : undefined,
              }}
            />
          </div>
        </div>

        <div className="flex justify-end items-center gap-2 px-4 py-3 border-t border-gray-100">
          {error && (
            <span className="flex items-center gap-1 text-xs text-red-600 mr-auto">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </span>
          )}
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            İptal
          </button>
          <button
            onClick={handleGeneratePdf}
            disabled={status !== "ready" || generating !== "idle"}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating === "working" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Oluşturuluyor...
              </>
            ) : generating === "done" ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Tamamlandı
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                PDF Oluştur & İndir
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
