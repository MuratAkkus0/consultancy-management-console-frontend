"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Translation } from "@/types/crm";

interface Props {
  editData?: Translation;
  onSave: (translation: Translation) => void;
  onClose: () => void;
}

export default function TranslationForm({ editData, onSave, onClose }: Props) {
  const [documentName, setDocumentName] = useState(editData?.documentName ?? "");
  const [sourceLanguage, setSourceLanguage] = useState(editData?.sourceLanguage ?? "Türkçe");
  const [targetLanguage, setTargetLanguage] = useState(editData?.targetLanguage ?? "Almanca");
  const [notes, setNotes] = useState(editData?.notes ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const translation: Translation = {
      id: editData?.id ?? `t${Date.now()}`,
      documentName,
      sourceLanguage,
      targetLanguage,
      status: editData?.status ?? "pending",
      assignedDate: editData?.assignedDate ?? new Date().toLocaleDateString("tr-TR"),
      notes: notes || undefined,
    };
    onSave(translation);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{editData ? "Tercüme Durumu" : "Yeni Tercüme"}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Belge Adı</label>
            <input type="text" value={documentName} onChange={(e) => setDocumentName(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Örn: Transkript Tercümesi" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kaynak Dil</label>
              <select value={sourceLanguage} onChange={(e) => setSourceLanguage(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
                <option>Türkçe</option>
                <option>İngilizce</option>
                <option>Almanca</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hedef Dil</label>
              <select value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
                <option>Almanca</option>
                <option>İngilizce</option>
                <option>Türkçe</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notlar</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Tercüme ile ilgili notlar..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">İptal</button>
            <button type="submit" className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600">{editData ? "Güncelle" : "Başlat"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
