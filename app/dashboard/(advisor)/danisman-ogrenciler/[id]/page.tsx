"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import { useTranslations, useLocale } from "@/i18n/client";
import { useSession } from "@/lib/auth-client";
import { DOCUMENT_NAMES } from "@/types/document-translations";
import { MASTER_DOCUMENT_LIST } from "@/types/documents";
import { getStudentById, cancelAppointment, addPayment, updatePaymentStatus, removeDocument, deleteAppointment } from "@/lib/advisorStore";
import { getMyAssignments, createAssignment, updateMyAssignmentNotes } from "@/lib/api/assignments";
import { getApplications, deleteApplication as apiDeleteApplication, type ApiApplication } from "@/lib/api/applications";
import { getMe } from "@/lib/api/me";
import { ApiError, isStoredFileChangedError } from "@/lib/api/client";
import { getRequiredDocuments, getStudentDocuments, getDocumentDownloadUrlForStudent, reviewDocument, removeRequiredDocument, requireDocumentForStudent, createDocumentForStudent, confirmDocumentUploadForStudent, uploadDocumentFile, uploadFailureKey, deleteDocumentForStudent, getDocumentTypes, isAdminOnlyDocumentType, approvalStateOf, type ApiRequiredDocument, type ApiDocument, type ApiDocumentType } from "@/lib/api/documents";
import type { StudentData } from "@/types/advisor";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import AdvisorDocumentAssigner from "@/components/dashboard/AdvisorDocumentAssigner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast, Toaster } from "@/components/Toast";
import {
  User, FileText, Upload, CalendarCheck, CreditCard, StickyNote,
  FileDown, Download, Pencil, Loader2,
  Plus, X, Trash2, Eye, CheckCircle, XCircle, RotateCcw,
} from "lucide-react";
import type { Document, Payment } from "@/types/crm";
import { getContractTitle, CONTRACT_TEMPLATE_KEYS, CONTRACT_DOC_NAME_MAP } from "@/lib/generateContract";
import ContractPdfModal from "@/components/dashboard/ContractPdfModal";
import StudentCvDownloads from "@/components/dashboard/StudentCvDownloads";
import PassportNumber from "@/components/dashboard/PassportNumber";
import CaseClosureControl from "@/components/dashboard/CaseClosureControl";

type DocRow = Document & {
  uploaded?: ApiDocument;
  apiDocId?: string;
  note?: string;
  documentTypeName?: string;
};

type Tab = "general" | "applications" | "documents" | "appointments" | "payments" | "notes" | "pdfs";

const DOCUMENT_ACTION_LABELS = {
  tr: { upload: "Yükle", view: "Görüntüle", download: "İndir", approve: "Onayla", reject: "Reddet", approved: "Onaylandı", rejected: "Reddedildi", pending: "İnceleniyor" },
  de: { upload: "Hochladen", view: "Ansehen", download: "Herunterladen", approve: "Freigeben", reject: "Ablehnen", approved: "Freigegeben", rejected: "Abgelehnt", pending: "In Prüfung" },
  en: { upload: "Upload", view: "View", download: "Download", approve: "Approve", reject: "Reject", approved: "Approved", rejected: "Rejected", pending: "In review" },
};

export default function StudentDetail() {
  const params = useParams();
  const t = useTranslations("advisorStudentDetailPage");
  const appT = useTranslations("applications");
  const { locale } = useLocale();
  const docLabels = DOCUMENT_ACTION_LABELS[locale as keyof typeof DOCUMENT_ACTION_LABELS] ?? DOCUMENT_ACTION_LABELS.en;
  const { data: session } = useSession();
  const role = (session?.user as Record<string, unknown>)?.role as string | undefined;
  const [student, setStudent] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = params.id as string;
    getStudentById(id).then((s) => {
      setStudent(s);
      setLoading(false);
    });
  }, [params.id]);

  const tabs: { key: Tab; icon: React.ElementType }[] = [
    { key: "general", icon: User },
    { key: "applications", icon: FileText },
    { key: "documents", icon: Upload },
    { key: "appointments", icon: CalendarCheck },
    ...(role === "admin" ? [{ key: "pdfs" as const, icon: FileDown }] : []),
    ...(role !== "consultant" ? [{ key: "payments" as const, icon: CreditCard }] : []),
    { key: "notes", icon: StickyNote },
  ];

  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [showAssigner, setShowAssigner] = useState(false);
  const [uploadingDocKey, setUploadingDocKey] = useState<string | null>(null);
  const [docVersion, setDocVersion] = useState(0);
  const [newPayment, setNewPayment] = useState({ description: "", amount: "", currency: "₺", status: "pending" as Payment["status"], category: "consulting" as Payment["category"] });
  const [notes, setNotes] = useState<string[]>([]);
  const [consultantId, setConsultantId] = useState("");
  const [newNoteText, setNewNoteText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ type: "application" | "appointment"; id: string | number; label: string } | null>(null);
  const [pdfModal, setPdfModal] = useState<string | null>(null);
  const [assigningKey, setAssigningKey] = useState<string | null>(null);
  const [documentTypes, setDocumentTypes] = useState<ApiDocumentType[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<ApiDocument[]>([]);
  const [requiredDocs, setRequiredDocs] = useState<ApiRequiredDocument[]>([]);
  const [reviewRefresh, setReviewRefresh] = useState(0);
  const [rejectTarget, setRejectTarget] = useState<ApiDocument | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ id: number; typeId?: string; templateId?: string; name: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [deleteDocTarget, setDeleteDocTarget] = useState<{ up: ApiDocument; name: string } | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const removedKeysRef = useRef<Set<string>>(new Set());
  const [apiApps, setApiApps] = useState<ApiApplication[]>([]);
  const [appsRefresh, setAppsRefresh] = useState(0);

  useEffect(() => {
    getMe()
      .then((me) => setConsultantId(me.consultantProfile?.id ?? ""))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    getDocumentTypes()
      .then((types) => {
        if (active) setDocumentTypes(Array.isArray(types) ? types : []);
      })
      .catch(() => {
        if (active) setDocumentTypes([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!student) return;
    getMyAssignments()
      .then((assignments) => {
        const match = assignments.find((a) => a.studentId === student.userId);
        if (match) {
          setNotes(match.consultantNotes ?? []);
        } else {
          setNotes([]);
        }
      })
      .catch(() => {});
    getRequiredDocuments(student.userId)
      .then((required) => {
        setRequiredDocs(required);
      })
      .catch((e) => console.error("[required-documents] load failed:", e));
    getStudentDocuments(student.userId)
      .then((docs) => setUploadedDocs(docs))
      .catch((e) => {
        console.error("[documents] load failed:", e);
        setUploadedDocs([]);
      });
  }, [student, params.id, locale, reviewRefresh]);

  useEffect(() => {
    if (!student) return;
    getApplications({ studentId: student.userId })
      .then(setApiApps)
      .catch(() => setApiApps([]));
  }, [student, appsRefresh]);

  const applications = useMemo(() => {
    if (!student) return [];
    return apiApps.map((a) => ({
      apiId: a.id,
      institution: a.universityName ?? a.title,
      program: a.targetProgram ?? "",
      location: [a.targetCity, a.targetState].filter(Boolean).join(", "),
      status:
        a.status === "accepted"
          ? "approved"
          : a.status === "rejected"
            ? "rejected"
            : "pending",
      applicationDate: a.createdAt?.split("T")[0] ?? "",
    }));
  }, [apiApps, student]);

  const tableDocs = useMemo(() => {
    void docVersion;
    if (!student) return [];

    const isAdmin = role === "admin";
    const visibleRequired = requiredDocs.filter(
      (req) => isAdmin || !isAdminOnlyDocumentType(req.documentType)
    );
    const visibleUploaded = uploadedDocs.filter(
      (d) => isAdmin || !isAdminOnlyDocumentType(d.documentType)
    );

    const reqRows: DocRow[] = visibleRequired.map((req) => {
      const doc = mapRequiredDocument(req, locale);
      const up = latestUploadedForType(visibleUploaded, doc.documentTypeId ?? "");
      return { ...doc, uploaded: up, documentTypeName: req.documentType?.name };
    });

    const reqTypeIds = new Set(
      reqRows
        .map((r) => r.documentTypeId)
        .filter(Boolean) as string[]
    );

    const legacyRows: DocRow[] = student.documents
      .filter((doc) => !(doc.documentTypeId && reqTypeIds.has(doc.documentTypeId)))
      .map((doc) => {
        const up = latestUploadedForType(visibleUploaded, doc.documentTypeId ?? "");
        return { ...doc, uploaded: up };
      });

    const rows: DocRow[] = [...reqRows, ...legacyRows];
    const matchedTypes = new Set(
      rows.map((r) => r.documentTypeId).filter(Boolean) as string[]
    );
    for (const up of visibleUploaded) {
      if (matchedTypes.has(up.documentTypeId)) continue;
      matchedTypes.add(up.documentTypeId);
      const tmpl = MASTER_DOCUMENT_LIST.find(
        (t) => t.id === up.documentType?.code
      );
      const bare = tmpl?.nameKey ?? "";
      rows.push({
        id: 0,
        apiDocId: up.id,
        name:
          (bare &&
            (DOCUMENT_NAMES[locale]?.[bare] ?? DOCUMENT_NAMES["tr"]?.[bare])) ||
          up.documentName,
        category: tmpl?.category ?? "other",
        uploadDate: up.createdAt
          ? new Date(up.createdAt).toLocaleDateString("tr-TR")
          : "",
        status: up.status === "approved" ? "approved" : "pending",
        icon: tmpl?.icon ?? "📄",
        required: false,
        documentTypeId: up.documentTypeId,
        uploaded: up,
        documentTypeName: up.documentType?.name,
        note: visibleRequired.find((r) => r.documentTypeId === up.documentTypeId)
          ?.note,
      });
    }
    return rows;
  }, [student, uploadedDocs, requiredDocs, locale, docVersion, role]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">{t("notFound")}</p>
      </div>
    );
  }

  const p = student.preInterview;
  const initials = `${p.firstName?.[0] ?? ""}${p.lastName?.[0] ?? ""}` || "?";

  const handleAddPayment = () => {
    addPayment(student.id, {
      id: Date.now(),
      description: newPayment.description,
      amount: Number(newPayment.amount),
      currency: newPayment.currency,
      date: new Date().toLocaleDateString("tr-TR"),
      status: newPayment.status,
      category: newPayment.category,
    });
    setNewPayment({ description: "", amount: "", currency: "₺", status: "pending", category: "consulting" });
  };

  const handleAddNote = async () => {
    if (!newNoteText.trim() || !student) return;
    const text = newNoteText.trim();
    const updated = [...notes, text];
    try {
      try {
        await updateMyAssignmentNotes(student.userId, updated);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          if (!consultantId) {
            toast("error", "Your consultant profile could not be found.");
            return;
          }
          await createAssignment({
            consultantId,
            studentId: student.userId,
            consultantNotes: updated,
          });
        } else {
          throw err;
        }
      }
      setNotes(updated);
      setNewNoteText("");
      toast("success", "Note added.");
    } catch (err) {
      console.error("[notes] save failed:", err);
      toast("error", "The note could not be saved.");
    }
  };

  const handleAssignDocuments = (docs: Document[]) => {
    void docs;
    setDocVersion((v) => v + 1);
    setReviewRefresh((v) => v + 1);
  };

  const handleUploadDocument = (doc: DocRow) => {
    const typeId = doc.documentTypeId;
    if (!typeId) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,image/jpeg,image/png";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const key = doc.apiDocId ?? `${doc.id}`;
      setUploadingDocKey(key);
      try {
        const typeFromList = documentTypes.find((t) => t.id === typeId);
        const isContract =
          role === "admin" &&
          (isAdminOnlyDocumentType({ name: doc.documentTypeName }) ||
            isAdminOnlyDocumentType(typeFromList));

        if (isContract) {
          const existing = uploadedDocs.filter(
            (d) => d.documentTypeId === typeId
          );
          for (const old of existing) {
            try {
              await deleteDocumentForStudent(old.id);
            } catch (err) {
              console.warn("[upload] could not replace old document:", old.id, err);
            }
          }
        }

        const { document: created, upload } = await createDocumentForStudent({
          studentId: student.userId,
          documentTypeId: typeId,
          documentName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        });
        const result = await uploadDocumentFile(upload, file);
        if (!result.ok) {
          toast("error", t(uploadFailureKey(result.reason)) || "The file could not be uploaded.");
          return;
        }
        await confirmDocumentUploadForStudent(created.id);
        setReviewRefresh((v) => v + 1);
        toast("success", "Document uploaded. Awaiting review.");
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          toast("error", "You don't have permission to do this.");
        } else if (err instanceof ApiError && err.status === 404) {
          toast("error", "Student or document type not found.");
        } else {
          console.error("[upload] failed:", err);
          toast("error", "The document could not be uploaded.");
        }
      } finally {
        setUploadingDocKey(null);
      }
    };
    input.click();
  };

  const handleRemoveDocument = (doc: Document & { documentTypeId?: string; templateId?: string }) => {
    setRemoveTarget({ id: doc.id, typeId: doc.documentTypeId, templateId: doc.templateId, name: doc.name });
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget || !student) return;
    setRemoving(true);
    try {
      const fresh = await getRequiredDocuments(student.userId);
      const req = fresh.find(
        (r) => r.documentTypeId === removeTarget.typeId
      );
      if (req) {
        await removeRequiredDocument(req.id);
      }
      const key = removeTarget.templateId ?? removeTarget.typeId;
      if (key) removedKeysRef.current.add(key);
      removeDocument(student.id, removeTarget.id);
      setRemoveTarget(null);
      setDocVersion((v) => v + 1);
      setReviewRefresh((v) => v + 1);
      toast("success", "Document removed.");
    } catch (err) {
      console.error("[required-document] remove failed:", err);
      toast("error", "The document could not be removed.");
    } finally {
      setRemoving(false);
    }
  };

  const handleOpenDocument = async (up: ApiDocument, doc?: DocRow) => {
    try {
      const { url } = await getDocumentDownloadUrlForStudent(up.id);
      window.open(url, "_blank");
    } catch (err) {
      if (isStoredFileChangedError(err)) {
        // The stored file was changed after confirm: show the backend message
        // and offer the regular upload flow for the same document request.
        toast(
          "error",
          err.message,
          doc?.documentTypeId
            ? { label: docLabels.upload, onClick: () => handleUploadDocument(doc) }
            : undefined
        );
        return;
      }
      toast("error", "The file could not be downloaded.");
    }
  };

  const handleDeleteUploadedDocument = async () => {
    if (!deleteDocTarget || !student) return;
    setDeletingDoc(true);
    try {
      const req = requiredDocs.find(
        (r) => r.documentTypeId === deleteDocTarget.up.documentTypeId
      );
      if (req) {
        await removeRequiredDocument(req.id);
      }
      try {
        await deleteDocumentForStudent(deleteDocTarget.up.id);
      } catch (err) {
        console.warn("[delete-document] could not delete uploaded document:", err);
      }
      setDeleteDocTarget(null);
      setReviewRefresh((v) => v + 1);
      setDocVersion((v) => v + 1);
      toast("success", "Document deleted.");
    } catch (err) {
      console.error("[delete-document] failed:", err);
      toast("error", "The document could not be deleted.");
    } finally {
      setDeletingDoc(false);
    }
  };

  const handleApproveDocument = async (up: ApiDocument) => {
    try {
      await reviewDocument(up.id, "accepted");
      toast("success", "Document approved.");
      setReviewRefresh((v) => v + 1);
    } catch (err) {
      console.error("[review] approve failed:", err);
      toast("error", "The document could not be approved.");
    }
  };

  const handleRevokeApproval = async (up: ApiDocument) => {
    try {
      await reviewDocument(up.id, "rejected");
      toast("success", "Approval revoked. The document is marked as rejected so the student can re-upload.");
      setReviewRefresh((v) => v + 1);
    } catch (err) {
      console.error("[review] revoke failed:", err);
      toast("error", "The approval could not be revoked.");
    }
  };

  const handleRejectDocument = async () => {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await reviewDocument(rejectTarget.id, "rejected");
      const req = requiredDocs.find(
        (r) => r.documentTypeId === rejectTarget.documentTypeId
      );
      if (req) {
        await removeRequiredDocument(req.id);
        await requireDocumentForStudent({
          studentId: student.userId,
          documentTypeId: rejectTarget.documentTypeId,
          note: rejectNote.trim() || req.note || undefined,
        });
      }
      setRejectTarget(null);
      setRejectNote("");
      setReviewRefresh((v) => v + 1);
      toast("success", "Document rejected. The student was notified with your note.");
    } catch (err) {
      console.error("[review] reject failed:", err);
      toast("error", "The document could not be rejected.");
    } finally {
      setRejecting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "application") {
        await apiDeleteApplication(deleteTarget.id as string);
        setAppsRefresh((v) => v + 1);
      } else {
        await deleteAppointment(student.id, deleteTarget.id as number);
        setStudent({ ...student });
      }
      setDeleteTarget(null);
      toast(
        "success",
        deleteTarget.type === "application"
          ? "Application deleted."
          : "Appointment deleted."
      );
    } catch (err) {
      console.error("[delete] failed:", err);
      toast(
        "error",
        deleteTarget.type === "application"
          ? "The application could not be deleted."
          : "The appointment could not be deleted."
      );
    }
  };

  const handleDownloadContractPdf = (templateKey: string) => {
    if (!student) return;
    setPdfModal(templateKey);
  };

  const contractDocTypeForKey = (templateKey: string) =>
    documentTypes.find((t) => t.name === CONTRACT_DOC_NAME_MAP[templateKey]);

  const handleAssignContractPdf = async (templateKey: string) => {
    if (!student) return;
    const docType = contractDocTypeForKey(templateKey);
    if (!docType) {
      toast("error", "Sözleşme belge tipi bulunamadı. Lütfen önce document type'ı oluşturun.");
      return;
    }
    const alreadyRequired = requiredDocs.some(
      (r) => r.documentTypeId === docType.id
    );
    if (alreadyRequired) {
      toast("error", "Bu sözleşme tipi zaten öğrenciye atanmış.");
      return;
    }
    setAssigningKey(templateKey);
    try {
      await requireDocumentForStudent({
        studentId: student.userId,
        documentTypeId: docType.id,
        note: CONTRACT_DOC_NAME_MAP[templateKey],
      });
      setReviewRefresh((v) => v + 1);
      toast("success", "Sözleşme belgesi öğrenciye atandı. PDF'i indirip Belgeler sekmesinden yükleyebilirsiniz.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setReviewRefresh((v) => v + 1);
        toast("error", "Bu sözleşme tipi zaten atanmış.");
      } else {
        console.error("[assign-contract] failed:", err);
        toast("error", "Sözleşme belgesi atanamadı.");
      }
    } finally {
      setAssigningKey(null);
    }
  };

  const existingTemplateIds = Array.from(
    new Set([
      ...student.documents
        .filter((d) => d.templateId)
        .map((d) => d.templateId!)
        .filter(Boolean),
      ...uploadedDocs
        .map((d) => d.documentType?.code)
        .filter(Boolean),
      ...requiredDocs
        .map((r) => r.documentType?.code ?? r.documentTypeId)
        .filter(Boolean),
    ])
  );

  const renderDocName = (doc: DocRow) => {
    const bare = (doc.nameKey ?? "").replace("templates.", "");
    return bare
      ? DOCUMENT_NAMES[locale]?.[bare] ?? DOCUMENT_NAMES["tr"]?.[bare] ?? doc.name
      : doc.name;
  };

  const renderDocStatusBadge = (doc: DocRow) => {
    if (doc.uploaded) {
      const state = approvalStateOf(doc.uploaded);
      const color =
        state === "approved"
          ? "bg-green-100 text-green-700"
          : state === "rejected"
            ? "bg-red-100 text-red-700"
            : "bg-yellow-100 text-yellow-700";
      const label = state === "approved" ? docLabels.approved : state === "rejected" ? docLabels.rejected : docLabels.pending;
      return (
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${color}`}>
          {label}
        </span>
      );
    }
    return (
      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${DOC_STATUS_COLORS[doc.status]}`}>
        {t(`docStatusLabels.${doc.status}`)}
      </span>
    );
  };

  const renderDocActions = (doc: DocRow) => {
    const canUpload =
      !!doc.documentTypeId && approvalStateOf(doc.uploaded) !== "approved";
    const isUploading = uploadingDocKey === (doc.apiDocId ?? `${doc.id}`);
    const uploadButton = canUpload ? (
      <button
        onClick={() => handleUploadDocument(doc)}
        disabled={isUploading}
        title={docLabels.upload}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-primary-dark bg-primary-soft rounded-lg hover:bg-primary-light disabled:opacity-50 transition-colors"
      >
        {isUploading ? (
          <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        ) : (
          <Upload className="w-3.5 h-3.5" />
        )}
        {docLabels.upload}
      </button>
    ) : null;
    if (doc.uploaded) {
      return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {uploadButton}
            <button onClick={() => handleOpenDocument(doc.uploaded!, doc)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
              <Eye className="w-3.5 h-3.5" /> {docLabels.view}
            </button>
            <button onClick={() => handleOpenDocument(doc.uploaded!, doc)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
              <Download className="w-3.5 h-3.5" /> {docLabels.download}
            </button>
            {role === "admin" && (
              <button
                onClick={() => setDeleteDocTarget({ up: doc.uploaded!, name: doc.name })}
                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                title="Delete document"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {approvalStateOf(doc.uploaded) === "pending" && (
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => handleApproveDocument(doc.uploaded!)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors">
                <CheckCircle className="w-3.5 h-3.5" /> {docLabels.approve}
              </button>
              <button onClick={() => { setRejectTarget(doc.uploaded!); setRejectNote(""); }} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors">
                <XCircle className="w-3.5 h-3.5" /> {docLabels.reject}
              </button>
            </div>
          )}
          {approvalStateOf(doc.uploaded) === "approved" && (
            <button
              onClick={() => handleRevokeApproval(doc.uploaded!)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-600 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Geri al
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-2">
        {uploadButton}
        <button onClick={() => handleRemoveDocument(doc)} className="rounded-lg p-2 hover:bg-red-50" title={t("actions.remove")}>
          <Trash2 className="w-3.5 h-3.5 text-red-400" />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Toaster />
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-light flex items-center justify-center shrink-0">
              <span className="text-xl font-bold text-primary-dark">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <h1 className="text-2xl font-bold text-gray-900 break-words">{p.firstName} {p.lastName}</h1>
                <PageHelp pageKey="advisorStudentDetail" />
              </div>
              {p.email && <p className="mt-1 break-all text-sm text-gray-500">{p.email}</p>}
            </div>
          </div>
          <div className="shrink-0 lg:pl-6">
            <StudentCvDownloads studentId={student.userId} role={role} />
          </div>
        </div>
      </div>

      {(role === "admin" || role === "consultant") && (
        <CaseClosureControl studentId={student.userId} />
      )}

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-white"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.key === "pdfs" ? "PDF" : t(`tabs.${tab.key}`)}
            </button>
          );
        })}
      </div>

      {activeTab === "general" && <GeneralTab student={student} t={t} canRevealPassport={role === "consultant"} />}

      {activeTab === "applications" && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <EmptySection message={t("empty.applications")} />
          ) : (
            applications.map((app) => (
              <div key={app.apiId} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-start justify-between mb-4 gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 break-words">{app.institution}</h3>
                    <p className="text-sm text-gray-500 break-words">{app.program} — {app.location}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS[app.status]}`}>
                      {appT(`statuses.${app.status}`)}
                    </span>
                    <button
                      onClick={() => setDeleteTarget({ type: "application", id: app.apiId, label: `${app.institution} — ${app.program}` })}
                      className="p-1.5 hover:bg-red-50 rounded-lg"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>

                {app.applicationDate && (
                  <p className="mt-2 text-xs text-gray-400">{appT("date")}: {app.applicationDate}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "documents" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <h3 className="font-bold text-gray-900">{t("tabs.documents")}</h3>
              <button
                onClick={() => setShowAssigner(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary-dark"
              >
                <Plus className="w-3.5 h-3.5" /> {t("actions.assignDocument")}
              </button>
          </div>
          {tableDocs.length === 0 ? (
            <EmptySection message={t("empty.documents")} />
          ) : (
            <div className="grid gap-3" key={docVersion}>
              {tableDocs.map((doc) => (
                <article key={doc.apiDocId ?? doc.id} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-lg" aria-hidden="true">{doc.icon}</span>
                      <div className="min-w-0">
                        <h4 className="break-words text-sm font-semibold text-gray-900 sm:text-base">{renderDocName(doc)}</h4>
                        <p className="mt-1 text-xs text-gray-500">{t("documentDate")}: {doc.uploadDate || "—"}</p>
                      </div>
                    </div>
                    {renderDocStatusBadge(doc)}
                  </div>
                  {(doc.note ?? doc.advisorNote) && (
                    <p className={`mt-4 break-words rounded-lg bg-gray-50 px-3 py-2 text-sm ${doc.uploaded?.reviewStatus === "rejected" ? "text-red-600" : "text-gray-600"}`}>
                      {doc.note ?? doc.advisorNote}
                    </p>
                  )}
                  <div className="mt-4 border-t border-gray-100 pt-4">{renderDocActions(doc)}</div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "appointments" && (
        <div className="space-y-3">
          {student.appointments.length === 0 ? (
            <EmptySection message={t("empty.appointments")} />
          ) : (
            student.appointments.map((apt) => (
              <div key={apt.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
                <div className={`w-2 h-full min-h-[4rem] rounded-full ${
                  apt.status === "upcoming" ? "bg-emerald-500" :
                  apt.status === "completed" ? "bg-gray-300" : "bg-red-400"
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 break-words">{apt.title}</h3>
                      <p className="text-sm text-gray-500 break-words">{apt.advisorName} — {apt.advisorRole}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${APPOINTMENT_STATUS_COLORS[apt.status]}`}>
                        {t(`appointmentStatuses.${apt.status}`)}
                      </span>
                      {apt.status === "upcoming" && (
                        <button onClick={() => cancelAppointment(student.id, apt.id)} className="p-1.5 hover:bg-red-50 rounded-lg" title={t("actions.cancel")}>
                          <X className="w-4 h-4 text-red-400" />
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteTarget({ type: "appointment", id: apt.id, label: apt.title })}
                        className="p-1.5 hover:bg-red-50 rounded-lg"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    {apt.date} • {apt.startTime} - {apt.endTime} • {apt.location}
                  </p>
                  {apt.notes && <p className="text-xs text-gray-400 mt-1">{apt.notes}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "pdfs" && role === "admin" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-1">Sözleşmeler</h3>
            <p className="text-sm text-gray-500">
              Öğrencinin ön görüşme bilgileriyle oluşturulan sözleşmeleri düzenleyip PDF olarak indirin. Düzenlemeler öğrenciye kaydedilmez, yalnızca PDF çıktısını etkiler.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CONTRACT_TEMPLATE_KEYS.map((key) => (
              <div key={key} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-soft flex items-center justify-center text-base shrink-0">
                    📄
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm leading-tight">
                      {getContractTitle(key)}
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 truncate">{key}</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-1.5">
                  <button
                    onClick={() => handleDownloadContractPdf(key)}
                    disabled={assigningKey !== null}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-primary-soft text-primary-dark rounded-lg text-xs font-medium hover:bg-primary-light border border-primary-light disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Düzenle & İndir
                  </button>
                  <button
                    onClick={() => handleAssignContractPdf(key)}
                    disabled={assigningKey !== null}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium hover:bg-emerald-100 border border-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {assigningKey === key ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Atanıyor...
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Belge Ata
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "payments" && role !== "consultant" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-4">{t("actions.addPayment")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input type="text" value={newPayment.description} onChange={(e) => setNewPayment({ ...newPayment, description: e.target.value })} placeholder={t("paymentDescription")} className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <input type="number" value={newPayment.amount} onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })} placeholder={t("paymentAmount")} className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <select value={newPayment.currency} onChange={(e) => setNewPayment({ ...newPayment, currency: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option>₺</option>
                <option>€</option>
                <option>$</option>
              </select>
              <select value={newPayment.category} onChange={(e) => setNewPayment({ ...newPayment, category: e.target.value as Payment["category"] })} className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="consulting">{t("paymentCategories.consultation")}</option>
                <option value="application">{t("paymentCategories.application")}</option>
                <option value="course">{t("paymentCategories.course")}</option>
                <option value="visa">{t("paymentCategories.visa")}</option>
              </select>
              <button onClick={handleAddPayment} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark">{t("actions.save")}</button>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {student.payments.length === 0 ? (
              <EmptySection message={t("empty.payments")} />
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="text-left p-4 font-semibold text-gray-600">{t("paymentDescription")}</th>
                        <th className="text-left p-4 font-semibold text-gray-600">{t("paymentAmount")}</th>
                        <th className="text-left p-4 font-semibold text-gray-600">{t("paymentDate")}</th>
                        <th className="text-left p-4 font-semibold text-gray-600">{t("paymentStatus")}</th>
                        <th className="text-left p-4 font-semibold text-gray-600">{t("tableHeaders.action")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {student.payments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-gray-50">
                          <td className="p-4 font-medium text-gray-900">{pay.description}</td>
                          <td className="p-4">{pay.amount} {pay.currency}</td>
                          <td className="p-4 text-gray-500">{pay.date || "—"}</td>
                          <td className="p-4">
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                              pay.status === "paid" ? "bg-green-100 text-green-700" :
                              pay.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                              pay.status === "failed" ? "bg-red-100 text-red-700" :
                              "bg-gray-100 text-gray-600"
                            }`}>
                              {t(`paymentStatuses.${pay.status}`)}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex gap-1">
                              {pay.status === "pending" && (
                                <button onClick={() => updatePaymentStatus(student.id, pay.id, "paid")} className="p-1 hover:bg-green-50 rounded text-green-600 text-xs font-medium">{t("paymentStatuses.paid")}</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="md:hidden divide-y divide-gray-50">
                  {student.payments.map((pay) => (
                    <div key={pay.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium text-gray-900 text-sm min-w-0 break-words">{pay.description}</p>
                        <span className="text-sm text-gray-900 shrink-0">{pay.amount} {pay.currency}</span>
                      </div>
                      <p className="text-xs text-gray-500">{t("paymentDate")}: {pay.date || "—"}</p>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                          pay.status === "paid" ? "bg-green-100 text-green-700" :
                          pay.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                          pay.status === "failed" ? "bg-red-100 text-red-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>
                          {t(`paymentStatuses.${pay.status}`)}
                        </span>
                        {pay.status === "pending" && (
                          <button onClick={() => updatePaymentStatus(student.id, pay.id, "paid")} className="px-2.5 py-1 rounded-lg text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 transition-colors">{t("paymentStatuses.paid")}</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "notes" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3">{t("notes.addNote")}</h3>
            <textarea value={newNoteText} onChange={(e) => setNewNoteText(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary" placeholder={t("notes.placeholder")} />
            <div className="flex justify-end mt-3">
              <button onClick={handleAddNote} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark">{t("actions.save")}</button>
            </div>
          </div>
          {notes.length === 0 ? (
            <EmptySection message={t("empty.notes")} />
          ) : (
            [...notes].reverse().map((text, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <p className="text-sm text-gray-700">{text}</p>
              </div>
            ))
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget?.type === "application" ? "Başvuruyu Sil" : "Randevuyu Sil"}
        message={deleteTarget ? `${deleteTarget.label} silmek istediğinize emin misiniz?` : ""}
        confirmLabel="Sil"
        cancelLabel="İptal"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove document"
        message={
          removeTarget
            ? `${removeTarget.name} will be removed. The student will no longer see this document in their list.`
            : ""
        }
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
        loading={removing}
        onConfirm={handleRemoveConfirm}
        onCancel={() => setRemoveTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteDocTarget}
        title="Delete document"
        message={
          deleteDocTarget
            ? `${deleteDocTarget.name} will be deleted. The student will no longer see this document in their list.`
            : ""
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deletingDoc}
        onConfirm={handleDeleteUploadedDocument}
        onCancel={() => setDeleteDocTarget(null)}
      />

      {showAssigner && (
        <AdvisorDocumentAssigner
          existingDocTemplateIds={existingTemplateIds}
          studentId={student.userId}
          adminOnly={role === "admin"}
          onAssign={handleAssignDocuments}
          onClose={() => setShowAssigner(false)}
        />
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Reject document</h3>
              <button onClick={() => setRejectTarget(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-sm text-gray-500">
                The document will be marked as rejected. The student will see your note on the required document.
              </p>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={4}
                placeholder="Reason for rejection (e.g. missing page, wrong document)..."
                className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400"
              />
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-gray-100">
              <button onClick={() => setRejectTarget(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">
                Cancel
              </button>
              <button
                onClick={handleRejectDocument}
                disabled={rejecting}
                className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50"
              >
                {rejecting ? "Rejecting..." : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {pdfModal && student && (
        <ContractPdfModal
          preInterview={student.preInterview}
          templateKey={pdfModal}
          title={getContractTitle(pdfModal)}
          onClose={() => setPdfModal(null)}
        />
      )}
    </div>
  );
}

let requiredDocId = 200000;

function latestUploadedForType(
  docs: ApiDocument[],
  typeId: string
): ApiDocument | undefined {
  const matches = docs.filter((d) => d.documentTypeId === typeId);
  if (matches.length === 0) return undefined;
  const ts = (d: ApiDocument) =>
    new Date(d.createdAt ?? d.updatedAt ?? 0).getTime() || 0;
  return matches.reduce((best, d) => (ts(d) > ts(best) ? d : best));
}

function mapRequiredDocument(
  req: ApiRequiredDocument,
  locale: string
): Document {
  const tmpl = MASTER_DOCUMENT_LIST.find(
    (t) => t.id === req.documentType?.code
  );
  const bare = tmpl?.nameKey ?? "";
  const name =
    (bare &&
      (DOCUMENT_NAMES[locale]?.[bare] ?? DOCUMENT_NAMES["tr"]?.[bare])) ||
    req.documentType?.name ||
    "";
  return {
    id: requiredDocId++,
    name,
    nameKey: bare ? `templates.${bare}` : undefined,
    category: tmpl?.category ?? "other",
    uploadDate: req.fulfilled
      ? (req.updatedAt ?? req.createdAt ?? "").split("T")[0]
      : "",
    status: req.fulfilled ? "pending" : "missing",
    icon: tmpl?.icon ?? "📄",
    required: true,
    templateId: req.documentType?.code ?? req.documentTypeId,
    documentTypeId: req.documentTypeId,
    advisorNote: req.note ?? "",
  };
}

const STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  interview: "bg-yellow-100 text-yellow-700",
  pending: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
};

const DOC_STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  missing: "bg-red-100 text-red-700",
};

const APPOINTMENT_STATUS_COLORS: Record<string, string> = {
  upcoming: "bg-emerald-100 text-emerald-700",
  completed: "bg-gray-100 text-gray-600",
  cancelled: "bg-red-100 text-red-700",
};

function GeneralTab({ student, t, canRevealPassport }: { student: StudentData; t: ReturnType<typeof useTranslations>; canRevealPassport: boolean }) {
  const p = student.preInterview;
  const tPi = useTranslations("onboarding");
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Section title={t("sections.personalInfo")}>
        <InfoRow label={t("fields.name")} value={`${p.firstName} ${p.lastName}`} />
        <InfoRow label={t("fields.email")} value={p.email} />
        <InfoRow label={t("fields.phone")} value={p.phone} />
        <InfoRow label={t("fields.birthDate")} value={p.birthDate} />
        <InfoRow label={t("fields.nationality")} value={p.nationality} />
        <InfoRow label={t("fields.location")} value={`${p.country}, ${p.city}`} />
      </Section>

      <Section title={t("sections.education")}>
        <InfoRow label={t("fields.educationStatus")} value={p.educationStatus} />
        <InfoRow label={t("fields.school")} value={p.school} />
        <InfoRow label={t("fields.department")} value={p.department} />
        <InfoRow label={t("fields.graduationYear")} value={p.graduationYear} />
        <InfoRow label={t("fields.gpa")} value={p.gpa} />
      </Section>

      <Section title={t("sections.target")}>
        <InfoRow label={t("fields.targetCountry")} value={p.targetCountry} />
        <InfoRow label={t("fields.targetEducationType")} value={p.targetEducationType ? tPi(`targetEducationOptions.${p.targetEducationType}`) : "—"} />
        <InfoRow label={t("fields.targetField")} value={p.targetField} />
        <InfoRow label={t("fields.targetStartDate")} value={p.targetStartDate} />
      </Section>

      <Section title={t("sections.financeVisa")}>
        <div className="space-y-3">
            <InfoRow label={t("fields.fundingSource")} value={p.fundingSource} />
            <InfoRow label={t("fields.monthlyBudget")} value={p.monthlyBudget ? `${p.monthlyBudget} €` : "—"} />
            <InfoRow label={t("fields.hasGreenPassport")} value={p.hasGreenPassport ? t("booleans.yes") : t("booleans.no")} />
            <div className="grid min-w-0 gap-0.5 text-sm sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)] sm:gap-4">
              <span className="text-gray-500">Pasaport Numarası</span>
              <PassportNumber
                studentId={student.userId}
                last4={p.passportNumberLast4}
                isSet={p.passportNumberSet}
                canReveal={canRevealPassport}
                className="min-w-0 justify-start text-gray-900 sm:justify-end"
              />
            </div>
        </div>
        <div className="mt-5 space-y-3 border-t border-gray-100 pt-5">
            <InfoRow label={t("fields.previousVisaApp")} value={p.previousVisaApplication ? t("booleans.yes") : t("booleans.no")} />
            <InfoRow label={tPi("fields.currentVisaProcess")} value={p.currentVisaProcess ? t("booleans.yes") : t("booleans.no")} />
        </div>
      </Section>
      {p.expectations && (
        <Section title={t("fields.expectations")} className="lg:col-span-2">
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">{p.expectations}</p>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      <h3 className="mb-5 text-base font-semibold text-gray-900">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-0.5 text-sm sm:grid-cols-[minmax(0,42%)_minmax(0,1fr)] sm:gap-4">
      <span className="text-gray-500">{label}</span>
      <span className="min-w-0 break-words text-gray-900 sm:text-right">{value || "—"}</span>
    </div>
  );
}

function EmptySection({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
      <p className="text-gray-400 text-sm">{message}</p>
    </div>
  );
}
