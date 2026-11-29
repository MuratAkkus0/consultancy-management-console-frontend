"use client"

import Link from "next/link";
import { useState, useEffect } from "react";
import { useTranslations } from "@/i18n/client";
import {
  FileText,
  Upload,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  UserCog,
  ArrowRight,
} from "lucide-react";
import { AdvisorCard } from "@/components/dashboard/AdvisorCard";
import PageTitle from "@/app/dashboard/_component/PageTitle";
import { getMyApplications } from "@/lib/api/applications";
import { getMyAppointments } from "@/lib/api/appointments";
import { getMyRequiredDocuments } from "@/lib/api/documents";
import { getMyCourses } from "@/lib/api/courses";
import { getMyPayments } from "@/lib/api/payments";

const iconMap: Record<string, React.ElementType> = {
  basvurularim: FileText,
  belgelerim: Upload,
  randevularim: CalendarCheck,
  odemelerim: CreditCard,
  kurslarim: GraduationCap,
  profilim: UserCog,
};

export default function DashboardPage() {
  const t = useTranslations("dashboard");

  const routes: Record<string, string> = {
    basvurularim: "/dashboard/applications",
    belgelerim: "/dashboard/documents",
    randevularim: "/dashboard/appointments",
    odemelerim: "/dashboard/payments",
    kurslarim: "/dashboard/courses",
    profilim: "/dashboard/profile",
  };

  const [applicationCount, setApplicationCount] = useState(0);
  const [missingDocumentCount, setMissingDocumentCount] = useState(0);
  const [upcomingAppointmentCount, setUpcomingAppointmentCount] = useState(0);
  const [courseCount, setCourseCount] = useState(0);
  const [pendingPaymentCount, setPendingPaymentCount] = useState(0);

  useEffect(() => {
    getMyApplications(1, 1)
      .then((res) => setApplicationCount(res.pagination.total))
      .catch(() => {});
    getMyRequiredDocuments()
      .then((docs) => {
        setMissingDocumentCount(docs.filter((d) => !d.fulfilled).length);
      })
      .catch(() => {});
    getMyAppointments(1, 100)
      .then((appts) => {
        setUpcomingAppointmentCount(
          appts.filter((a) => {
            if (a.status === "completed" || a.status === "cancelled") return false;
            return new Date(a.scheduledAt).getTime() >= new Date().getTime();
          }).length
        );
      })
      .catch(() => {});
    getMyCourses(1, 1)
      .then((res) => setCourseCount(res.pagination.total))
      .catch(() => {});
    getMyPayments(1, 100)
      .then((res) => {
        const pending = res.data.filter((p) => p.status === "pending").length;
        setPendingPaymentCount(pending);
      })
      .catch(() => {});
  }, []);

  const badgeData: Record<string, { count: number; color: string }> = {
    basvurularim: { count: applicationCount, color: "bg-blue-500" },
    belgelerim: { count: missingDocumentCount, color: "bg-red-500" },
    randevularim: { count: upcomingAppointmentCount, color: "bg-yellow-500" },
    odemelerim: { count: pendingPaymentCount, color: "bg-orange-500" },
    kurslarim: { count: courseCount, color: "bg-emerald-500" },
  };

  const menuItems: { key: string; namespace: string }[] = [
    { key: "basvurularim", namespace: "applicationPage" },
    { key: "belgelerim", namespace: "documentPage" },
    { key: "randevularim", namespace: "appointmentPage" },
    { key: "odemelerim", namespace: "paymentPage" },
    { key: "kurslarim", namespace: "coursePage" },
    { key: "profilim", namespace: "profilePage" },
  ];

  return (
    <div className="space-y-6">
      <PageTitle title={t("welcome")} helpKey="memberOverview" />

      <AdvisorCard />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {menuItems.map(({ key, namespace }) => (
          <MenuCard key={key} href={routes[key]} namespace={namespace} icon={iconMap[key]} badge={badgeData[key]} />
        ))}
      </div>
    </div>
  );
}

function MenuCard({
  href,
  namespace,
  icon: Icon,
  badge,
  titleKey = "title",
  descriptionKey = "description",
}: {
  href: string;
  namespace: string;
  icon: React.ElementType;
  badge?: { count: number; color: string };
  titleKey?: string;
  descriptionKey?: string;
}) {
  const t = useTranslations(namespace);
  return (
    <Link
      href={href}
      className="group relative bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-orange-200 transition-all duration-200"
    >
      {badge && badge.count > 0 && (
        <span className={`absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${badge.color}`}>
          {badge.count}
        </span>
      )}
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center shrink-0 group-hover:bg-orange-100 transition-colors">
          <Icon className="w-6 h-6 text-orange-500" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 group-hover:text-orange-600 transition-colors">
            {t(titleKey)}
          </h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
            {t(descriptionKey)}
          </p>
        </div>
        <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-orange-500 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
      </div>
    </Link>
  );
}
