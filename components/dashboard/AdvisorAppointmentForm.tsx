"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ApiAppointment } from "@/lib/api/appointments";

interface Props {
  students: { userId: string; firstName: string; lastName: string }[];
  editData?: ApiAppointment;
  saving?: boolean;
  onSave: (data: {
    studentId?: string;
    title: string;
    scheduledAt: string;
    durationMinutes: number;
    description?: string;
    appointmentType: "online" | "face_to_face";
    meetingLink?: string;
  }) => void;
  onClose: () => void;
}

const appointmentTypeOptions = [
  { value: "online" as const, label: "Online" },
  { value: "face_to_face" as const, label: "Yüz Yüze" },
];

const fmtHm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const fmtDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function AdvisorAppointmentForm({ students, editData, saving, onSave, onClose }: Props) {
  const startD = editData ? new Date(editData.scheduledAt) : null;

  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState(editData?.title ?? "");
  const [date, setDate] = useState(startD ? fmtDay(startD) : "");
  const [startTime, setStartTime] = useState(startD ? fmtHm(startD) : "");
  const [endTime, setEndTime] = useState(
    editData && startD ? fmtHm(new Date(startD.getTime() + (editData.durationMinutes ?? 30) * 60000)) : ""
  );
  const [appointmentType, setAppointmentType] = useState<"online" | "face_to_face">(
    editData?.appointmentType ?? "online"
  );
  const [meetingLink, setMeetingLink] = useState(editData?.meetingLink ?? "");
  const [notes, setNotes] = useState(editData?.description ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !startTime) return;
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 5 || durationMinutes > 480) return;

    onSave({
      ...(editData ? {} : { studentId }),
      title,
      scheduledAt: start.toISOString(),
      durationMinutes,
      appointmentType,
      ...(appointmentType === "online" && meetingLink.trim() ? { meetingLink: meetingLink.trim() } : {}),
      ...(notes.trim() ? { description: notes.trim() } : {}),
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{editData ? "Randevuyu Düzenle" : "Yeni Randevu"}</h2>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Başlık</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Görüşme başlığı" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tarih</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} min={startTime || undefined} required className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Randevu Tipi</label>
            <select value={appointmentType} onChange={(e) => setAppointmentType(e.target.value as "online" | "face_to_face")} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              {appointmentTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {appointmentType === "online" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Toplantı Linki</label>
              <input type="url" value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="https://..." />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notlar</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Randevu notları..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">İptal</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 disabled:opacity-60">{editData ? "Güncelle" : "Oluştur"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
