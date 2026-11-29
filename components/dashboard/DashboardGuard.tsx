"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { getMyConsultant } from "@/lib/api/me";
import PreInterviewModal from "./PreInterviewModal";
import PushSubscriptionSync from "./PushSubscriptionSync";
import PushNotificationSetup from "./PushNotificationSetup";
import ActivityNotifications from "./ActivityNotifications";

const ROLE_HOME: Record<string, string> = {
  admin: "/dashboard/admin",
  consultant: "/dashboard/danisman",
  student: "/dashboard",
};

export default function DashboardGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: sessionLoading } = useSession();
  const [consultantLoaded, setConsultantLoaded] = useState(false);
  const [hasConsultant, setHasConsultant] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;
    if (!session) {
      router.replace("/auth/login");
      return;
    }

    const role = (session.user as Record<string, unknown>)?.role as string | undefined;
    if (pathname === "/dashboard" && role && ROLE_HOME[role]) {
      router.replace(ROLE_HOME[role]);
    }

    if (role === "student") {
      getMyConsultant()
        .then((consultant) => {
          setHasConsultant(!!consultant);
        })
        .catch(() => {
          setHasConsultant(false);
        })
        .finally(() => setConsultantLoaded(true));
    }
  }, [session, sessionLoading, router, pathname]);

  const sessionReady = !sessionLoading && session;
  const isStudent = sessionReady
    ? (session.user as Record<string, unknown>)?.role === "student"
    : false;
  const noConsultant = isStudent && consultantLoaded && !hasConsultant;
  const role = sessionReady ? (session.user as { role?: string }).role : undefined;

  if (!sessionReady) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <PushSubscriptionSync userId={session.user.id} />
      {!noConsultant && role && pathname === ROLE_HOME[role] &&
        <PushNotificationSetup key={session.user.id} userId={session.user.id} />}
      {(role === "student" || role === "consultant") &&
        <ActivityNotifications userId={session.user.id} role={role} />}
      {!noConsultant && children}
      {noConsultant && (
        <PreInterviewModal
          open
          onClose={() => {}}
          required
        />
      )}
    </>
  );
}
