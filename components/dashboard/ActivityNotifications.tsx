"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, FileText, MessageSquare, X } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { useSocket } from "@/hooks/useSocket";
import { getConversations } from "@/lib/api/conversations";
import { getAllMyApplications, getApplications, type ApiApplication } from "@/lib/api/applications";
import { getMyAppointments, getAppointments, type ApiAppointment } from "@/lib/api/appointments";
import type { Conversation, Message } from "@/types/chat";

type Kind = "message" | "appointment" | "application";
type Action = "created" | "status_changed" | "updated";
type Notice = { id: number; kind: Kind; text: string; href: string };
type NotificationEvent = {
  eventId?: string;
  type?: Kind;
  action?: Action;
  resourceId?: string;
  recipientUserId?: string;
  actorUserId?: string;
};

const labels = {
  tr: {
    message: "Yeni mesajınız var.",
    appointment: {
      created: "Yeni bir randevunuz var.",
      status_changed: "Randevu durumunuz değişti.",
      updated: "Randevunuz güncellendi.",
    },
    application: {
      created: "Yeni bir başvurunuz var.",
      status_changed: "Başvuru durumunuz güncellendi.",
      updated: "Başvurunuz güncellendi.",
    },
    close: "Bildirimi kapat",
  },
  de: {
    message: "Sie haben eine neue Nachricht.",
    appointment: {
      created: "Sie haben einen neuen Termin.",
      status_changed: "Der Status Ihres Termins hat sich geändert.",
      updated: "Ihr Termin wurde aktualisiert.",
    },
    application: {
      created: "Sie haben eine neue Bewerbung.",
      status_changed: "Der Status Ihrer Bewerbung wurde aktualisiert.",
      updated: "Ihre Bewerbung wurde aktualisiert.",
    },
    close: "Benachrichtigung schließen",
  },
  en: {
    message: "You have a new message.",
    appointment: {
      created: "You have a new appointment.",
      status_changed: "Your appointment status has changed.",
      updated: "Your appointment was updated.",
    },
    application: {
      created: "You have a new application.",
      status_changed: "Your application status was updated.",
      updated: "Your application was updated.",
    },
    close: "Dismiss notification",
  },
};

const icons = { message: MessageSquare, appointment: CalendarDays, application: FileText };
const backgrounds = {
  message: "border-blue-200",
  appointment: "border-orange-200",
  application: "border-emerald-200",
};

function destination(kind: Kind, role: "student" | "consultant"): string {
  if (role === "student") {
    return { message: "/dashboard/messages", appointment: "/dashboard/appointments", application: "/dashboard/applications" }[kind];
  }
  return { message: "/dashboard/danisman-mesajlar", appointment: "/dashboard/danisman-randevular", application: "/dashboard/basvurular" }[kind];
}

function appointmentSignature(appointment: ApiAppointment): string {
  return [appointment.status, appointment.scheduledAt, appointment.durationMinutes,
    appointment.appointmentType, appointment.meetingLink].join("|");
}

async function allConversations(): Promise<Conversation[]> {
  const entries: Conversation[] = [];
  for (let page = 1; page <= 100; page++) {
    const result = await getConversations(page, 100);
    entries.push(...result.data);
    if (entries.length >= result.pagination.total || result.data.length === 0) break;
  }
  return entries;
}

export default function ActivityNotifications({ userId, role }: {
  userId: string;
  role: "student" | "consultant";
}) {
  const { locale } = useLocale();
  const { socket } = useSocket();
  const [notices, setNotices] = useState<Notice[]>([]);

  useEffect(() => {
    let active = true;
    let busy = false;
    let sequence = 0;
    const startedAt = Date.now();
    const copy = labels[locale];
    const seenMessageIds = new Set<string>();
    const seenEventIds = new Set<string>();
    const recentResourceEvents = new Map<string, number>();
    let previousMessages: Map<string, string> | null = null;
    let previousAppointments: Map<string, ApiAppointment> | null = null;
    let previousApplications: Map<string, ApiApplication> | null = null;

    function visible() {
      return document.visibilityState === "visible" && document.hasFocus();
    }

    function notify(kind: Kind, action: Action) {
      if (!active || !visible()) return;
      const text = kind === "message" ? copy.message : copy[kind][action];
      const id = ++sequence;
      setNotices((current) => [...current.slice(-2), { id, kind, text, href: destination(kind, role) }]);
      window.setTimeout(() => setNotices((current) => current.filter((notice) => notice.id !== id)), 7000);
    }

    function recentlyNotified(kind: Kind, resourceId: string) {
      const key = `${kind}:${resourceId}`;
      const timestamp = recentResourceEvents.get(key);
      if (!timestamp) return false;
      recentResourceEvents.delete(key);
      return Date.now() - timestamp < 60_000;
    }

    function onMessage(raw: unknown) {
      if (!visible()) return;
      if (!raw || typeof raw !== "object") return;
      const message = raw as Partial<Message>;
      if (!message.id || !message.senderId || message.senderId === userId || seenMessageIds.has(message.id)) return;
      seenMessageIds.add(message.id);
      notify("message", "created");
    }

    function onNotification(raw: unknown) {
      if (!visible()) return;
      if (!raw || typeof raw !== "object") return;
      const event = raw as NotificationEvent;
      if (event.recipientUserId !== userId || event.actorUserId === userId ||
          !event.type || !["message", "appointment", "application"].includes(event.type)) return;
      if (event.eventId && seenEventIds.has(event.eventId)) return;
      if (event.eventId) seenEventIds.add(event.eventId);
      if (event.type === "message" && event.resourceId) seenMessageIds.add(event.resourceId);
      const action = event.action === "status_changed" || event.action === "updated" ? event.action : "created";
      if (event.resourceId && event.type !== "message") {
        recentResourceEvents.set(`${event.type}:${event.resourceId}`, Date.now());
      }
      notify(event.type, action);
    }

    async function refresh() {
      if (!active || busy || !visible()) return;
      busy = true;
      try {
        const [messageResult, appointmentResult, applicationResult] = await Promise.allSettled([
          allConversations(),
          role === "student" ? getMyAppointments() : getAppointments(),
          role === "student" ? getAllMyApplications() : getApplications(),
        ]);
        if (!active || !visible()) return;

        if (messageResult.status === "fulfilled") {
          const next = new Map<string, string>();
          for (const conversation of messageResult.value) {
            const last = conversation.lastMessage;
            if (!last) continue;
            next.set(conversation.id, last.id);
            if (previousMessages && previousMessages.get(conversation.id) !== last.id &&
                last.senderId !== userId && !seenMessageIds.has(last.id) &&
                (previousMessages.has(conversation.id) || Date.parse(last.createdAt) >= startedAt)) {
              seenMessageIds.add(last.id);
              notify("message", "created");
            }
          }
          previousMessages = next;
        }

        if (appointmentResult.status === "fulfilled") {
          const next = new Map(appointmentResult.value.map((item) => [item.id, item]));
          if (previousAppointments) for (const [id, item] of next) {
            const before = previousAppointments.get(id);
            const action = !before ? "created" : before.status !== item.status ? "status_changed" :
              appointmentSignature(before) !== appointmentSignature(item) ? "updated" : null;
            if (action && !recentlyNotified("appointment", id)) notify("appointment", action);
          }
          previousAppointments = next;
        }

        if (applicationResult.status === "fulfilled") {
          const next = new Map(applicationResult.value.map((item) => [item.id, item]));
          if (previousApplications) for (const [id, item] of next) {
            const before = previousApplications.get(id);
            const action = !before ? "created" : before.status !== item.status ? "status_changed" : null;
            if (action && !recentlyNotified("application", id)) notify("application", action);
          }
          previousApplications = next;
        }
      } finally {
        busy = false;
      }
    }

    socket.on("message:new", onMessage);
    socket.on("notification:new", onNotification);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    const timer = window.setInterval(() => { void refresh(); }, 20_000);
    void refresh();
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      socket.off("message:new", onMessage);
      socket.off("notification:new", onNotification);
    };
  }, [socket, userId, role, locale]);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[210] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" role="status" aria-live="polite">
      {notices.map((notice) => {
        const Icon = icons[notice.kind];
        return (
          <div key={notice.id} className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg ${backgrounds[notice.kind]}`}>
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" aria-hidden="true" />
            <Link href={notice.href} onClick={() => setNotices((current) => current.filter((item) => item.id !== notice.id))}
              className="min-w-0 flex-1 text-sm font-medium text-gray-800 hover:underline">{notice.text}</Link>
            <button type="button" aria-label={labels[locale].close}
              onClick={() => setNotices((current) => current.filter((item) => item.id !== notice.id))}
              className="rounded p-0.5 text-gray-500 hover:bg-gray-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
