"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "@/i18n/client";
import {
  MASTER_DOCUMENT_LIST,
  GROUP_ORDER,
  SEC81A_SUBGROUP_ORDER,
  createDocumentFromTemplate,
  type DocumentGroup,
  type Sec81aSubgroup,
  type DocumentTemplate,
} from "@/types/documents";
import { DOCUMENT_NAMES, GROUP_NAMES, SUBGROUP_NAMES } from "@/types/document-translations";
import { getDocumentTypes, requireDocumentForStudent, isAdminOnlyDocumentType, type ApiDocumentType } from "@/lib/api/documents";
import type { Document } from "@/types/crm";
import { ApiError } from "@/lib/api/client";
import { toast } from "@/components/Toast";
import { getFormErrorSummary } from "@/lib/formErrors";
import { X, Search, Check, Plus, ChevronDown, ChevronRight } from "lucide-react";

interface AdvisorDocumentAssignerProps {
  existingDocTemplateIds: string[];
  studentId: string;
  adminOnly?: boolean;
  onAssign: (docs: Document[]) => void;
  onClose: () => void;
}

interface AssignableDoc {
  code: string;
  apiId: string;
  name: string;
  icon: string;
  groups: DocumentGroup[];
  sec81aSubgroup?: Sec81aSubgroup;
  category: Document["category"];
  template?: DocumentTemplate;
}

function buildFromApiTypes(
  types: ApiDocumentType[],
  locale: string,
  adminOnly: boolean
): AssignableDoc[] {
  const result: AssignableDoc[] = [];
  for (const type of types) {
    if (!adminOnly && isAdminOnlyDocumentType(type)) continue;
    const tmpl = MASTER_DOCUMENT_LIST.find((t) => t.id === type.code);
    result.push({
      code: type.code,
      apiId: type.id,
      name:
        (tmpl && (DOCUMENT_NAMES[locale]?.[tmpl.nameKey] ?? DOCUMENT_NAMES["tr"]?.[tmpl.nameKey])) ||
        type.name,
      icon: tmpl?.icon ?? "📄",
      groups: tmpl?.groups ?? ["general"],
      sec81aSubgroup: tmpl?.sec81aSubgroup,
      category: tmpl?.category ?? "other",
      template: tmpl,
    });
  }
  return result;
}

function buildFromTemplates(locale: string): AssignableDoc[] {
  return MASTER_DOCUMENT_LIST.map((tmpl) => ({
    code: tmpl.id,
    apiId: tmpl.id,
    name: DOCUMENT_NAMES[locale]?.[tmpl.nameKey] ?? DOCUMENT_NAMES["tr"]?.[tmpl.nameKey] ?? tmpl.nameKey,
    icon: tmpl.icon,
    groups: tmpl.groups,
    sec81aSubgroup: tmpl.sec81aSubgroup,
    category: tmpl.category,
    template: tmpl,
  }));
}

let fallbackDocId = 100000;

export default function AdvisorDocumentAssigner({
  existingDocTemplateIds,
  studentId,
  adminOnly = false,
  onAssign,
  onClose,
}: AdvisorDocumentAssignerProps) {
  const t = useTranslations("documentPage");
  const tf = useTranslations("formErrors");
  const { locale } = useLocale();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<
    Record<string, { checked: boolean; note: string }>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<DocumentGroup>>(
    new Set(),
  );
  const [expandedSubgroups, setExpandedSubgroups] = useState<Set<string>>(
    new Set(),
  );
  const [apiTypes, setApiTypes] = useState<ApiDocumentType[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    getDocumentTypes()
      .then((types) => {
        if (active) setApiTypes(Array.isArray(types) ? types : []);
      })
      .catch(() => {
        if (active) {
          setApiTypes([]);
          setLoadError(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const isSearchActive = search.trim().length > 0;

  const toggleGroup = (group: DocumentGroup) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const toggleSubgroup = (sg: string) => {
    setExpandedSubgroups((prev) => {
      const next = new Set(prev);
      if (next.has(sg)) next.delete(sg);
      else next.add(sg);
      return next;
    });
  };

  const items = useMemo<AssignableDoc[]>(() => {
    if (apiTypes && apiTypes.length > 0) return buildFromApiTypes(apiTypes, locale, adminOnly);
    if (loadError) return buildFromTemplates(locale);
    return [];
  }, [apiTypes, loadError, locale, adminOnly]);

  const grouped = useMemo(() => {
    const byGroup = {} as Record<DocumentGroup, AssignableDoc[]>;
    for (const g of GROUP_ORDER) byGroup[g] = [];

    const filtered = items.filter((doc) => {
      if (existingDocTemplateIds.includes(doc.code)) return false;
      if (!isSearchActive) return true;
      const q = search.toLowerCase().trim();
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.code.toLowerCase().includes(q)
      );
    });

    for (const doc of filtered) {
      for (const g of doc.groups) {
        if (byGroup[g]) byGroup[g].push(doc);
      }
    }
    return byGroup;
  }, [items, search, existingDocTemplateIds, isSearchActive]);

  const totalVisibleCount = Object.values(grouped).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );

  const isGroupOpen = (group: DocumentGroup) =>
    isSearchActive || expandedGroups.has(group);

  const isSubgroupOpen = (sg: string) =>
    isSearchActive || expandedSubgroups.has(sg);

  const toggle = (code: string) => {
    setSelected((prev) => {
      const current = prev[code];
      if (!current)
        return { ...prev, [code]: { checked: true, note: "" } };
      const next = { ...prev };
      if (current.checked) delete next[code];
      else next[code] = { checked: true, note: current.note };
      return next;
    });
  };

  const updateNote = (code: string, note: string) => {
    setSelected((prev) => ({
      ...prev,
      [code]: { checked: true, note },
    }));
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const docs: Document[] = [];
    const failures: string[] = [];
    for (const [code, state] of Object.entries(selected)) {
      if (!state.checked) continue;
      const item = items.find((d) => d.code === code);
      if (!item) continue;
      let doc: Document;
      if (item.template) {
        doc = createDocumentFromTemplate(item.template, state.note);
      } else {
        doc = {
          id: fallbackDocId++,
          name: item.name,
          category: item.category,
          uploadDate: "",
          status: "missing",
          icon: item.icon,
          required: true,
          templateId: item.code,
          advisorNote: state.note || "",
        };
      }
      doc.documentTypeId = item.apiId;
      docs.push(doc);

      try {
        await requireDocumentForStudent({
          studentId,
          documentTypeId: item.apiId,
          note: state.note || "",
        });
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) continue;
        const message =
          err instanceof ApiError && err.status === 403
            ? "You don't have permission to do this."
            : err instanceof ApiError && err.status === 404
              ? "Document type not found."
              : getFormErrorSummary(err, {
                  t: tf,
                  fallback: "Failed to assign the document.",
                  labels: { note: "Note", studentId: "Student", documentTypeId: "Document type" },
                });
        console.error("[required-document] assign failed:", item.apiId, err);
        failures.push(`${item.name}: ${message}`);
      }
    }
    onAssign(docs);
    onClose();
    if (failures.length > 0) {
      toast("error", `Some documents could not be assigned: ${failures.join(" | ")}`);
    } else {
      toast("success", `${docs.length} document(s) assigned.`);
    }
  };

  const selectedCount = Object.values(selected).filter((s) => s.checked).length;

  const renderDocumentItem = (item: AssignableDoc) => {
    const isChecked = selected[item.code]?.checked ?? false;
    const note = selected[item.code]?.note ?? "";
    return (
      <div
        key={item.code}
        className={`rounded-xl border transition-all ${
          isChecked
            ? "border-orange-300 bg-orange-50"
            : "border-gray-100 hover:border-gray-200"
        }`}
      >
        <button
          onClick={() => toggle(item.code)}
          className="w-full flex items-center gap-3 p-3 text-left"
        >
          <div
            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
              isChecked
                ? "bg-orange-500 border-orange-500"
                : "border-gray-300"
            }`}
          >
            {isChecked && <Check className="w-4 h-4 text-white" />}
          </div>
          <span className="text-xl">{item.icon}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">{item.name}</p>
          </div>
        </button>
        {isChecked && (
          <div className="px-3 pb-3">
            <textarea
              value={note}
              onChange={(e) => updateNote(item.code, e.target.value)}
              placeholder={t("assignNotePlaceholder")}
              rows={2}
              className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">{t("assignTitle")}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-gray-100 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Groups */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {apiTypes === null ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : totalVisibleCount === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              {isSearchActive ? t("noSearchResults") : t("allAssigned")}
            </div>
          ) : (
            GROUP_ORDER.map((group) => {
              const itemsInGroup = grouped[group];
              if (!itemsInGroup || itemsInGroup.length === 0) return null;
              const open = isGroupOpen(group);
              const groupCount = itemsInGroup.length;

              const bySubgroup: Record<string, AssignableDoc[]> = {};
              if (group === "sec81a") {
                for (const doc of itemsInGroup) {
                  const sg = doc.sec81aSubgroup ?? "other";
                  if (!bySubgroup[sg]) bySubgroup[sg] = [];
                  bySubgroup[sg].push(doc);
                }
              }

              return (
                <div
                  key={group}
                  className="border border-gray-200 rounded-xl overflow-hidden"
                >
                  <button
                    onClick={() => toggleGroup(group)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-left transition-colors"
                  >
                    <span className="text-sm font-semibold text-gray-700">
                      {GROUP_NAMES[locale]?.[group] ?? GROUP_NAMES["tr"]?.[group] ?? group} ({groupCount})
                    </span>
                    {open ? (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    )}
                  </button>

                  {open && (
                    <div className="p-3 space-y-2">
                      {group === "sec81a" ? (
                        SEC81A_SUBGROUP_ORDER.map((sg) => {
                          const sgItems = bySubgroup[sg];
                          if (!sgItems || sgItems.length === 0) return null;
                          const sgOpen = isSubgroupOpen(sg);
                          return (
                            <div
                              key={sg}
                              className="border border-gray-100 rounded-lg overflow-hidden"
                            >
                              <button
                                onClick={() => toggleSubgroup(sg)}
                                className="w-full flex items-center justify-between px-3 py-2 bg-gray-50/50 hover:bg-gray-100 text-left transition-colors"
                              >
                                <span className="text-xs font-medium text-gray-500">
                                  {SUBGROUP_NAMES[locale]?.[sg] ?? SUBGROUP_NAMES["tr"]?.[sg] ?? sg} ({sgItems.length})
                                </span>
                                {sgOpen ? (
                                  <ChevronDown className="w-3 h-3 text-gray-400" />
                                ) : (
                                  <ChevronRight className="w-3 h-3 text-gray-400" />
                                )}
                              </button>
                              {sgOpen && (
                                <div className="p-2 space-y-1.5">
                                  {sgItems.map(renderDocumentItem)}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        itemsInGroup.map(renderDocumentItem)
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-t border-gray-100 shrink-0">
          <span className="text-sm text-gray-500">
            {t("selectedCount")} ({selectedCount})
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl"
            >
              {t("cancel")}
            </button>
            <button
              onClick={handleSubmit}
              disabled={selectedCount === 0 || isSubmitting}
              className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {t("assignButton")} ({selectedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
