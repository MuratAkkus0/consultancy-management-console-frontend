"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "@/i18n/client";
import { getAdvisorById, getAdvisorStudents, loadAdvisors, unassignStudent } from "@/lib/adminStore";
import { Mail, Phone, Users, FileText, CalendarCheck, X } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import PageHelp from "@/app/dashboard/_component/PageHelp";
import type { AdvisorInfo, StudentData } from "@/types/advisor";

export default function AdminAdvisorDetail() {
  const params = useParams();
  const t = useTranslations("adminAdvisorsPage");
  const [advisor, setAdvisor] = useState<AdvisorInfo | null>(null);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<{ studentId: string; studentName: string } | null>(null);

  const advisorId = params.id as string;

  useEffect(() => {
    loadAdvisors().then(() => {
      const found = getAdvisorById(advisorId);
      setAdvisor(found);
      setStudents(getAdvisorStudents(advisorId));
      setLoading(false);
    });
  }, [advisorId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!advisor) {
    return <div className="text-center py-16 text-gray-500">Danışman bulunamadı.</div>;
  }

  const handleUnassign = () => {
    if (!confirm) return;
    unassignStudent(confirm.studentId);
    setStudents(getAdvisorStudents(advisorId));
    setConfirm(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-light flex items-center justify-center shrink-0">
            <span className="text-xl font-bold text-primary-dark">{advisor.avatar}</span>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{advisor.firstName} {advisor.lastName}</h1>
              <PageHelp pageKey="advisorsDetail" />
            </div>
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {advisor.email}</span>
              {advisor.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {advisor.phone}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 flex items-center gap-2"><Users className="w-4 h-4" /> Öğrenciler ({students.length})</h2>
        </div>
        {students.length === 0 ? (
          <div className="p-12 text-center text-gray-400 text-sm">Bu danışmana atanmış öğrenci bulunmuyor.</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {students.map((s) => (
              <div key={s.id} className="flex items-center gap-4 p-4 hover:bg-gray-50">
                <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-primary-dark">{s.preInterview.firstName?.[0] ?? ""}{s.preInterview.lastName?.[0] ?? ""}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/dashboard/admin/ogrenciler`} className="font-semibold text-gray-900 text-sm hover:text-primary-dark">
                    {s.preInterview.firstName} {s.preInterview.lastName}
                  </Link>
                  <p className="text-xs text-gray-500">{s.preInterview.email} — {s.preInterview.targetCountry}</p>
                </div>
                <div className="flex gap-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><FileText className="w-3 h-3" />{s.applications.length}</span>
                  <span className="flex items-center gap-1"><CalendarCheck className="w-3 h-3" />{s.appointments.length}</span>
                </div>
                <button
                  onClick={() => setConfirm({ studentId: s.id, studentName: `${s.preInterview.firstName} ${s.preInterview.lastName}` })}
                  className="p-1.5 hover:bg-red-50 rounded-lg"
                  title="Atamayı Kaldır"
                >
                  <X className="w-4 h-4 text-red-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={t("confirmUnassignTitle")}
        message={t("confirmUnassignMessage")}
        variant="warning"
        onConfirm={handleUnassign}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
