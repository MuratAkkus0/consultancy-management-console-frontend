"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Phone,
  Calendar as CalendarIcon,
  Briefcase,
  Languages,
  FileText,
  Loader2,
} from "lucide-react";
import FilterStats from "@/app/dashboard/_component/FilterStats";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { getMyAppointments, type ApiAppointment } from "@/lib/api/appointments";

export default function AppointmentsPage() {
  const [activeTab, setActiveTab] = useState("all");
  const t = useTranslations("appointmentPage");

  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMyAppointments(1, 200)
      .then(setAppointments)
      .catch((e) => {
        console.error("Failed to load appointments:", e);
        setError(e?.message || "Randevular yüklenirken hata oluştu");
      })
      .finally(() => setLoading(false));
  }, []);

  const typeConfig = {
    consulting: { icon: Briefcase, color: "bg-primary-light", iconColor: "text-primary-orange", labelKey: "types.consultation" },
    visa: { icon: FileText, color: "bg-emerald-100", iconColor: "text-emerald-600", labelKey: "types.visa" },
    language: { icon: Languages, color: "bg-blue-100", iconColor: "text-blue-600", labelKey: "types.languageCourse" },
    application: { icon: CalendarIcon, color: "bg-purple-100", iconColor: "text-purple-600", labelKey: "types.application" },
  };

  const locationConfig = {
    zoom: { icon: Video, labelKey: "locations.faceToFace", color: "bg-blue-100 text-blue-600" },
    meet: { icon: Video, labelKey: "locations.faceToFace", color: "bg-red-100 text-red-600" },
    "face-to-face": { icon: MapPin, labelKey: "locations.faceToFace", color: "bg-green-100 text-green-600" },
    phone: { icon: Phone, labelKey: "locations.phone", color: "bg-gray-100 text-gray-600" },
  };

  const getAppointmentStatus = (apt: ApiAppointment) => {
    if (apt.status === "completed" || apt.status === "cancelled") return apt.status;
    return new Date(apt.scheduledAt) < new Date() ? "completed" : "upcoming";
  };

  const filteredAppointments = appointments.filter((apt) => {
    const st = getAppointmentStatus(apt);
    if (activeTab === "all") return true;
    if (activeTab === "upcoming") return st === "upcoming";
    if (activeTab === "past") return st === "completed";
    if (activeTab === "cancelled") return st === "cancelled";
    return false;
  });

  const appointmentStats = {
    all: appointments.length,
    upcoming: appointments.filter((a) => getAppointmentStatus(a) === "upcoming").length,
    past: appointments.filter((a) => getAppointmentStatus(a) === "completed").length,
    cancelled: appointments.filter((a) => getAppointmentStatus(a) === "cancelled").length,
  };

  const getLocationIcon = (type: string) => {
    const config = locationConfig[type as keyof typeof locationConfig];
    if (!config) return null;
    const Icon = config.icon;
    return <Icon className="w-3.5 h-3.5" />;
  };

  const getLocationType = (apt: ApiAppointment): string => {
    if (apt.meetingLink) {
      const url = apt.meetingLink.toLowerCase();
      if (url.includes("zoom")) return "zoom";
      if (url.includes("meet")) return "meet";
      return "zoom";
    }
    return "face-to-face";
  };

  const getAppointmentType = (apt: ApiAppointment): keyof typeof typeConfig => {
    const title = (apt.title || "").toLowerCase();
    if (title.includes("vize") || title.includes("visa")) return "visa";
    if (title.includes("dil") || title.includes("language")) return "language";
    if (title.includes("başvuru") || title.includes("application")) return "application";
    return "consulting";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-orange-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageTitle namespace="appointmentPage" helpKey="memberAppointments" />
        <div className="bg-red-50 rounded-xl p-6 text-center border border-red-100">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageTitle namespace="appointmentPage" helpKey="memberAppointments" />

      <FilterStats
        filters={[
          { key: "all", label: t("filters.all"), color: "text-primary-orange" },
          { key: "upcoming", label: t("filters.upcoming"), color: "text-primary-orange" },
          { key: "past", label: t("filters.past"), color: "text-gray-500" },
          { key: "cancelled", label: t("filters.cancelled"), color: "text-red-500" },
        ]}
        stats={appointmentStats}
        activeFilter={activeTab}
        onFilterChange={setActiveTab}
      />

      {filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">
            {activeTab === "all" && "Henüz randevunuz bulunmuyor."}
            {activeTab === "upcoming" && t("empty.upcoming")}
            {activeTab === "past" && t("empty.past")}
            {activeTab === "cancelled" && t("empty.cancelled")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map((appointment) => {
            const aptType = getAppointmentType(appointment);
            const TypeIcon = typeConfig[aptType].icon;
            const st = getAppointmentStatus(appointment);
            const isUpcoming = st === "upcoming";
            const isCompleted = st === "completed";
            const locType = getLocationType(appointment);
            const startDate = new Date(appointment.scheduledAt);
            const endDate = new Date(startDate.getTime() + (appointment.durationMinutes || 30) * 60000);
            const timeStr = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

            const consultantName = appointment.consultant
              ? `${appointment.consultant.firstName} ${appointment.consultant.lastName}`
              : "";

            return (
              <div
                key={appointment.id}
                className={`bg-white rounded-xl p-5 border-0 border-l-4 transition-all hover:shadow-md ${
                  isUpcoming
                    ? "border-l-green-500"
                    : st === "cancelled"
                    ? "border-l-red-500"
                    : "border-l-gray-300"
                }`}
              >
                <div className="flex flex-wrap justify-between gap-4">
                  <div className="flex gap-4">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${typeConfig[aptType].color}`}>
                      <TypeIcon className={`w-6 h-6 ${typeConfig[aptType].iconColor}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{appointment.title}</h3>
                      {consultantName && (
                        <p className="text-sm text-gray-500 mt-0.5">
                          Danışman: {consultantName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-semibold text-primary-orange">
                      {startDate.toLocaleDateString("tr-TR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                    <div className="flex items-center justify-end gap-1 text-sm text-gray-500 mt-1">
                      <Clock className="w-3.5 h-3.5" />
                      {timeStr(startDate)} - {timeStr(endDate)}
                    </div>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      {appointment.meetingLink ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-50 text-orange-700 text-xs font-medium rounded-md">
                          {getLocationIcon(locType)}
                          {locType === "zoom" ? "Zoom" : locType === "meet" ? "Google Meet" : "Çevrimiçi"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          {getLocationIcon(locType)}
                          Yüz yüze
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {appointment.description && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                    <span className="font-medium">{t("note")}:</span> {appointment.description}
                  </div>
                )}

                {appointment.meetingLink && (
                  <div className="flex flex-wrap gap-3 mt-4 items-center">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-400 text-sm font-medium rounded-xl cursor-not-allowed">
                        <Clock className="w-5 h-5" />
                        {t("actions.timeExpired")}
                      </span>
                    ) : isUpcoming ? (
                      new Date().getTime() >= startDate.getTime() - 5 * 60 * 1000 ? (
                        <a
                          href={appointment.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2.5 px-6 py-3 bg-orange-500 text-white text-sm font-semibold rounded-xl hover:bg-orange-600 transition-colors shadow-sm"
                        >
                          <Video className="w-5 h-5" />
                          {t("actions.joinMeeting")}
                        </a>
                      ) : (
                        <span
                          title={t("actions.linkActiveBefore")}
                          className="inline-flex items-center gap-2.5 px-6 py-3 bg-gray-100 text-gray-400 text-sm font-medium rounded-xl cursor-not-allowed border border-dashed border-gray-300"
                        >
                          <Video className="w-5 h-5" />
                          {t("actions.joinMeeting")}
                        </span>
                      )
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
