"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ApiApplication } from "@/lib/api/applications";

interface Props {
  students: { userId: string; firstName: string; lastName: string }[];
  editData?: ApiApplication;
  saving?: boolean;
  onSave: (
    studentId: string,
    data: {
      title: string;
      universityName: string;
      targetProgram: string;
      targetCity: string;
      status: "applied" | "accepted" | "rejected";
    }
  ) => void;
  onClose: () => void;
}

const statusOptions = [
  { value: "applied" as const, label: "İnceleniyor" },
  { value: "accepted" as const, label: "Kabul" },
  { value: "rejected" as const, label: "Red" },
];

export default function AdvisorApplicationForm({ students, editData, saving, onSave, onClose }: Props) {
  const [studentId, setStudentId] = useState("");
  const [universityName, setUniversityName] = useState(editData?.universityName ?? "");
  const [targetProgram, setTargetProgram] = useState(editData?.targetProgram ?? "");
  const [targetCity, setTargetCity] = useState(editData?.targetCity ?? "");
  const [status, setStatus] = useState<"applied" | "accepted" | "rejected">(editData?.status ?? "applied");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editData && !studentId) return;
    const title = universityName || targetProgram || "Başvuru";
    onSave(
      editData ? editData.studentId : studentId,
      { title, universityName, targetProgram, targetCity, status }
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{editData ? "Başvuruyu Düzenle" : "Yeni Başvuru"}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!editData && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Öğrenci</label>
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => <option key={s.userId} value={s.userId}>{s.firstName} {s.lastName}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kurum</label>
            <input type="text" value={universityName} onChange={(e) => setUniversityName(e.target.value)} required={!editData} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Technical University of Munich" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Program</label>
            <input type="text" value={targetProgram} onChange={(e) => setTargetProgram(e.target.value)} required={!editData} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Data Science MSc" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lokasyon</label>
            <input type="text" value={targetCity} onChange={(e) => setTargetCity(e.target.value)} required={!editData} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Münih" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as "applied" | "accepted" | "rejected")} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-60">{editData ? "Güncelle" : "Ekle"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
