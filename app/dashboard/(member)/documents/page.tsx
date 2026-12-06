"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import {
  Upload,
  Eye,
  Download,
  RefreshCw,
  CheckCircle,
  FileText,
  Trash2,
} from "lucide-react";
import {
  getMyDocuments,
  getMyRequiredDocuments,
  getDocumentDownloadUrl,
  deleteMyDocument,
  createDocumentUpload,
  uploadDocumentFile,
  uploadFailureKey,
  confirmDocumentUpload,
  approvalStateOf,
  isAdminOnlyDocumentType,
  type ApiDocument,
  type ApiRequiredDocument,
} from "@/lib/api/documents";
import { isStoredFileChangedError } from "@/lib/api/client";
import { MASTER_DOCUMENT_LIST } from "@/types/documents";
import { DOCUMENT_NAMES } from "@/types/document-translations";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/Toast";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import type { Document } from "@/types/crm";

interface DocCard {
  id: string;
  kind: "api" | "required";
  name: string;
  icon: string;
  category: Document["category"];
  status: string;
  uploadDate: string;
  documentTypeId: string;
  advisorNote?: string;
  templateName?: string;
  apiDoc?: ApiDocument;
  isContract?: boolean;
}

function templateFor(code?: string) {
  if (!code) return undefined;
  return MASTER_DOCUMENT_LIST.find((t) => t.id === code);
}

function templateNameOf(code: string | undefined, locale: string): string {
  if (!code) return "";
  const tmpl = templateFor(code);
  const bare = tmpl?.nameKey ?? "";
  if (!bare) return "";
  return (
    (DOCUMENT_NAMES[locale]?.[bare] ?? DOCUMENT_NAMES["tr"]?.[bare]) ?? ""
  );
}

function reviewStatusOf(d: ApiDocument): string {
  return approvalStateOf(d);
}

export default function DocumentsPage() {
  const t = useTranslations("documentPage");
  const { locale } = useLocale();
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [apiDocuments, setApiDocuments] = useState<ApiDocument[]>([]);
  const [requiredDocs, setRequiredDocs] = useState<ApiRequiredDocument[]>([]);
  const [version, setVersion] = useState(0);
  const [confirmTarget, setConfirmTarget] = useState<{ type: "remove" | "reupload"; id: string } | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    let active = true;
    getMyDocuments(1, 20)
      .then((res) => {
        if (active) setApiDocuments(res.data ?? []);
      })
      .catch(() => {});
    getMyRequiredDocuments()
      .then((reqs) => {
        if (active) setRequiredDocs(reqs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [version]);

  const documents = useMemo<DocCard[]>(() => {
    const cards: DocCard[] = [];
    const usedApiIds = new Set<string>();

    for (const req of requiredDocs) {
      const match = apiDocuments.find(
        (d) => d.documentTypeId === req.documentTypeId
      );
      if (match) {
        usedApiIds.add(match.id);
        const tmpl = templateFor(match.documentType?.code);
        cards.push({
          id: match.id,
          kind: "api",
          name: match.documentName,
          icon: tmpl?.icon ?? "📄",
          category: tmpl?.category ?? "other",
          status: reviewStatusOf(match),
          uploadDate: new Date(match.createdAt).toLocaleDateString("tr-TR"),
          documentTypeId: match.documentTypeId,
          advisorNote: req.note || undefined,
          templateName: templateNameOf(match.documentType?.code, locale),
          isContract: isAdminOnlyDocumentType(match.documentType),
          apiDoc: match,
        });
      } else {
        const tmpl = templateFor(req.documentType?.code);
        const bare = tmpl?.nameKey ?? "";
        const localized = bare
          ? (DOCUMENT_NAMES[locale]?.[bare] ?? DOCUMENT_NAMES["tr"]?.[bare])
          : "";
        cards.push({
          id: req.id,
          kind: "required",
          name: localized || req.documentType?.name || "",
          icon: tmpl?.icon ?? "📄",
          category: tmpl?.category ?? "other",
          status: req.fulfilled ? "pending" : "missing",
          uploadDate: req.fulfilled
            ? (req.updatedAt ?? req.createdAt ?? "").split("T")[0]
            : "",
          documentTypeId: req.documentTypeId,
          advisorNote: req.note || undefined,
          isContract: isAdminOnlyDocumentType(req.documentType),
        });
      }
    }

    for (const d of apiDocuments) {
      if (usedApiIds.has(d.id)) continue;
      const tmpl = templateFor(d.documentType?.code);
      cards.push({
        id: d.id,
        kind: "api",
        name: d.documentName,
        icon: tmpl?.icon ?? "📄",
        category: tmpl?.category ?? "other",
        status: reviewStatusOf(d),
        uploadDate: new Date(d.createdAt).toLocaleDateString("tr-TR"),
        documentTypeId: d.documentTypeId,
        templateName: templateNameOf(d.documentType?.code, locale),
        isContract: isAdminOnlyDocumentType(d.documentType),
        apiDoc: d,
      });
    }

    return cards;
  }, [requiredDocs, apiDocuments, locale]);

  const uploadedCount = documents.filter((d) => d.status !== "missing").length;
  const totalCount = documents.length;
  const progress = totalCount > 0 ? (uploadedCount / totalCount) * 100 : 0;

  const categoryConfig: Record<string, { labelKey: string; color: string }> = {
    identity: { labelKey: "categories.identity", color: "bg-amber-100 text-amber-700" },
    academic: { labelKey: "categories.academic", color: "bg-emerald-100 text-emerald-700" },
    language: { labelKey: "categories.language", color: "bg-red-100 text-red-700" },
    other: { labelKey: "categories.other", color: "bg-blue-100 text-blue-700" },
  };

  const statusConfig: Record<string, { labelKey?: string; label?: string; badgeClass: string }> = {
    approved: { labelKey: "statuses.approved", badgeClass: "bg-emerald-100 text-emerald-700" },
    rejected: { label: "Rejected", badgeClass: "bg-red-100 text-red-700" },
    pending: { labelKey: "statuses.reviewing", badgeClass: "bg-amber-100 text-amber-700" },
    missing: { labelKey: "statuses.notUploaded", badgeClass: "bg-gray-100 text-gray-600" },
  };

  const handleFileUpload = async (docId: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,image/jpeg,image/png";
    input.onchange = async () => {
      const file = input.files?.[0];
      const doc = documents.find((d) => d.id === docId);
      if (!file || !doc) return;
      setUploadingDocId(docId);
      try {
        const { id, upload } = await createDocumentUpload({
          documentName: file.name,
          documentTypeId: doc.documentTypeId,
          mimeType: file.type,
          sizeBytes: file.size,
        });
        const result = await uploadDocumentFile(upload, file);
        if (!result.ok) {
          toast("error", t(uploadFailureKey(result.reason)) || "Dosya yüklenirken bir hata oluştu.");
          return;
        }
        await confirmDocumentUpload(id);
        for (const old of apiDocuments) {
          if (old.documentTypeId === doc.documentTypeId && old.id !== id) {
            deleteMyDocument(old.id).catch(() => {});
          }
        }
        setVersion((v) => v + 1);
        toast("success", "Document uploaded.");
      } catch (err) {
        console.error("Upload error:", err);
        toast("error", t("upload.uploadFailed") || "Dosya yüklenirken bir hata oluştu.");
      } finally {
        setUploadingDocId(null);
      }
    };
    input.click();
  };

  const handleDownload = async (docId: string) => {
    try {
      const { url } = await getDocumentDownloadUrl(docId);
      window.open(url, "_blank");
    } catch (err) {
      if (isStoredFileChangedError(err)) {
        // The stored file was changed after confirm: show the backend message
        // and offer the regular upload flow for the same document request.
        toast("error", err.message, {
          label: t("actions.upload"),
          onClick: () => handleFileUpload(docId),
        });
        return;
      }
      toast("error", "The file could not be downloaded.");
    }
  };

  const handleRemoveDocument = async (docId: string) => {
    try {
      await deleteMyDocument(docId);
      setVersion((v) => v + 1);
      toast("success", "Document removed.");
    } catch (err) {
      console.error("Delete error:", err);
      toast("error", "The document could not be removed.");
    }
  };

  const handleConfirmTarget = () => {
    if (!confirmTarget) return;
    if (confirmTarget.type === "remove") {
      setRemoving(true);
      handleRemoveDocument(confirmTarget.id).finally(() => {
        setRemoving(false);
        setConfirmTarget(null);
      });
    } else {
      const id = confirmTarget.id;
      setConfirmTarget(null);
      handleFileUpload(id);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster />
      <PageTitle namespace="documentPage" helpKey="memberDocuments" />

      <div className="bg-gradient-to-r from-primary-light/50 to-primary-soft rounded-xl p-5">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-semibold text-gray-900">{t("progressTitle")}</h3>
          <span className="text-sm font-semibold text-primary-dark shrink-0">%{Math.round(progress)} {t("progressCompleted")}</span>
        </div>
        <p className="text-sm text-gray-500 mt-1">{uploadedCount} / {totalCount} {t("progressSuffix")}</p>
        <div className="mt-3">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">{t("emptyList")}</p>
          <p className="text-sm text-gray-400 mt-1">{t("emptyDesc")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((document) => {
            const isApi = document.kind === "api";
            const status = statusConfig[document.status] ?? statusConfig.pending;
            const category = categoryConfig[document.category] || categoryConfig.other;
            const isMissing = document.status === "missing";
            const isApproved = document.apiDoc
              ? approvalStateOf(document.apiDoc) === "approved"
              : false;
            const isUploading = uploadingDocId === document.id;

            return (
              <div
                key={document.id}
                className={`bg-white rounded-xl p-4 border transition-all hover:shadow-md ${
                  isMissing ? "border-dashed border-gray-300" : "border-gray-100"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${category.color}`}>
                    {document.icon || "📄"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm">{document.name}</h4>
                    {document.templateName && document.templateName !== document.name && (
                      <p className="text-xs text-gray-400 mt-0.5">📎 {document.templateName}</p>
                    )}
                    {document.uploadDate ? (
                      <p className="text-xs text-gray-400 mt-0.5">{t("upload.uploadDate")}: {document.uploadDate}</p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-0.5">{t("upload.notYetUploaded")}</p>
                    )}
                    {document.advisorNote && (
                      <p className="text-xs text-amber-600 mt-1 italic line-clamp-2" title={document.advisorNote}>
                        📝 {document.advisorNote}
                      </p>
                    )}
                    {document.status === "approved" && (
                      <div className={`inline-flex items-center gap-1 px-2 py-0.5 mt-2 rounded-full text-xs font-medium ${status.badgeClass}`}>
                        <CheckCircle className="w-3 h-3" />
                        {status.label ?? (status.labelKey ? t(status.labelKey) : "")}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  {isApi ? (
                    <>
                      <button
                        onClick={() => handleDownload(document.id)}
                        title={t("actions.view")}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDownload(document.id)}
                        title={t("actions.download")}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      {document.apiDoc && (!isApproved || document.isContract) && (
                        <button
                          onClick={() => setConfirmTarget({ type: "reupload", id: document.id })}
                          disabled={isUploading}
                          title={t("actions.upload")}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-primary-dark bg-primary-soft rounded-lg hover:bg-primary-light transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {document.apiDoc && !isApproved && (
                        <button
                          onClick={() => setConfirmTarget({ type: "remove", id: document.id })}
                          title="Remove"
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  ) : !isMissing ? (
                    <>
                      <button title={t("actions.view")} className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button title={t("actions.download")} className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleFileUpload(document.id)} title={t("actions.upload")} className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-600 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors">
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleFileUpload(document.id)}
                      disabled={isUploading}
                      title={isUploading ? t("upload.loading") : t("actions.upload")}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-primary-dark border border-brand-300 rounded-lg hover:bg-primary-soft transition-all disabled:opacity-50"
                    >
                      {isUploading ? (
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        title={confirmTarget?.type === "remove" ? "Remove document" : "Re-upload document"}
        message={
          confirmTarget?.type === "remove"
            ? "This document will be removed and the requirement will be marked as not uploaded. Continue?"
            : "Re-uploading will replace your current document. Continue?"
        }
        confirmLabel={confirmTarget?.type === "remove" ? "Remove" : "Re-upload"}
        variant={confirmTarget?.type === "remove" ? "danger" : "warning"}
        loading={removing}
        onConfirm={handleConfirmTarget}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
