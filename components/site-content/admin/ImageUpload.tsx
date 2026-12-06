"use client";

import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { getFormErrorSummary } from "@/lib/formErrors";
import { uploadContentImage } from "@/lib/api/siteContent";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from "@/lib/site-content/constants";
import type { UploadPurpose } from "@/lib/site-content/types";

/**
 * Picks an image, uploads it with the backend's presigned POST and reports
 * the storage key. Type and size are checked here for a quick message; S3's
 * signed policy and the backend's HeadObject check enforce them.
 */
export default function ImageUpload({
  purpose,
  previewUrl,
  onUploaded,
  onClear,
  disabled,
}: {
  purpose: UploadPurpose;
  previewUrl: string | null;
  onUploaded: (key: string, url: string) => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations("siteContent.upload");
  const tf = useTranslations("formErrors");
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
      setError(t("wrongType"));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(t("tooLarge"));
      return;
    }
    setUploading(true);
    try {
      const result = await uploadContentImage(purpose, file);
      if (!result.ok) {
        setError(t(result.reason === "tooLarge" ? "tooLarge" : result.reason === "rejected" ? "rejected" : "failed"));
        return;
      }
      setLocalPreview(URL.createObjectURL(file));
      onUploaded(result.key, result.url);
    } catch (e) {
      setError(getFormErrorSummary(e, { t: tf, fallback: t("failed") }));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  const shown = localPreview ?? previewUrl;

  return (
    <div className="space-y-2">
      {shown ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element -- blob: or signed media URL */}
          <img src={shown} alt="" className="h-32 rounded-lg border border-gray-200 object-cover" />
          <button
            type="button"
            onClick={() => {
              setLocalPreview(null);
              onClear();
            }}
            disabled={disabled || uploading}
            className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-red-500 shadow"
            aria-label={t("remove")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      <div>
        <input
          ref={input}
          type="file"
          accept={IMAGE_MIME_TYPES.join(",")}
          className="sr-only"
          id={`upload-${purpose}`}
          disabled={disabled || uploading}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <label
          htmlFor={`upload-${purpose}`}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 ${disabled || uploading ? "pointer-events-none opacity-50" : ""}`}
        >
          <ImagePlus className="h-4 w-4" /> {uploading ? t("uploading") : t("choose")}
        </label>
        <p className="mt-1 text-xs text-gray-400">{t("hint")}</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
