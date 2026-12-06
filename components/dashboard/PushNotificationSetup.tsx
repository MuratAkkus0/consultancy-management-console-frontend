"use client";

import { Bell, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/client";
import { deletePushSubscription, getPushPublicKey, savePushSubscription } from "@/lib/api/push";
import { SITE_NAME } from "@/lib/site-config";

type State = "loading" | "unsupported" | "blocked" | "off" | "on" | "unavailable";

const copy = {
  tr: {
    title: "Bildirimleri aç",
    description: "Mesaj, randevu ve başvuru güncellemelerini almak için bildirimleri açın.",
    enable: "Bildirimleri aç",
    blocked: `Bildirimler engellenmiş. ${SITE_NAME} bildirimlerini telefon ayarlarından açın.`,
    unavailable: "Bildirim hizmetine şu anda bağlanılamıyor. Daha sonra tekrar deneyin.",
    busy: "Açılıyor...",
    error: "Bildirimler açılamadı. Lütfen tekrar deneyin.",
    close: "Kapat",
    settingsTitle: "Bildirim ayarları",
    enabled: "Bu cihazda bildirimler açık.",
    disabled: "Bu cihazda bildirimler kapalı.",
    disable: "Bildirimleri kapat",
    unsupported: "Bu cihazda bildirimler kullanılamıyor.",
  },
  de: {
    title: "Benachrichtigungen aktivieren",
    description: "Aktivieren Sie Benachrichtigungen für Nachrichten, Termine und Bewerbungsupdates.",
    enable: "Benachrichtigungen aktivieren",
    blocked: `Benachrichtigungen sind blockiert. Bitte in den Geräteeinstellungen für ${SITE_NAME} aktivieren.`,
    unavailable: "Der Benachrichtigungsdienst ist derzeit nicht erreichbar. Bitte später erneut versuchen.",
    busy: "Wird aktiviert...",
    error: "Benachrichtigungen konnten nicht aktiviert werden. Bitte erneut versuchen.",
    close: "Schließen",
    settingsTitle: "Benachrichtigungseinstellungen",
    enabled: "Benachrichtigungen sind auf diesem Gerät aktiviert.",
    disabled: "Benachrichtigungen sind auf diesem Gerät deaktiviert.",
    disable: "Benachrichtigungen deaktivieren",
    unsupported: "Benachrichtigungen sind auf diesem Gerät nicht verfügbar.",
  },
  en: {
    title: "Enable notifications",
    description: "Turn on notifications for messages, appointments and application updates.",
    enable: "Enable notifications",
    blocked: `Notifications are blocked. Enable ${SITE_NAME} notifications in your device settings.`,
    unavailable: "The notification service is unavailable right now. Please try again later.",
    busy: "Enabling...",
    error: "Could not enable notifications. Please try again.",
    close: "Close",
    settingsTitle: "Notification settings",
    enabled: "Notifications are enabled on this device.",
    disabled: "Notifications are disabled on this device.",
    disable: "Turn off notifications",
    unsupported: "Notifications are unavailable on this device.",
  },
};

function decodePublicKey(key: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (key.length % 4)) % 4);
  const binary = atob((key + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isInstalledApp() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export default function PushNotificationSetup({ userId, mode = "prompt" }: { userId: string; mode?: "prompt" | "settings" }) {
  const { locale } = useLocale();
  const t = copy[locale];
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const installed = typeof window !== "undefined" && isInstalledApp();

  useEffect(() => {
    if (!userId || (mode === "prompt" && !isInstalledApp())) return;
    try {
      if (mode === "prompt" && sessionStorage.getItem(`push-prompt-dismissed:${userId}`)) return;
    } catch {
      // The prompt remains usable if session storage is unavailable.
    }

    let active = true;
    async function check() {
      if (!window.isSecureContext || !("serviceWorker" in navigator) ||
          !("PushManager" in window) || !("Notification" in window)) {
        if (active) setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (active) setState("blocked");
        return;
      }
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription && Notification.permission === "granted") {
          await savePushSubscription(subscription);
          if (active) setState("on");
          return;
        }
        const key = await getPushPublicKey();
        if (active) {
          setPublicKey(key.publicKey);
          setState("off");
        }
      } catch {
        if (active) setState("unavailable");
      }
    }
    void check();
    return () => { active = false; };
  }, [userId, mode]);

  function dismiss() {
    try {
      sessionStorage.setItem(`push-prompt-dismissed:${userId}`, "1");
    } catch {
      // Closing still works without session storage.
    }
    setDismissed(true);
  }

  async function enable() {
    setBusy(true);
    setError("");
    try {
      const key = publicKey || (await getPushPublicKey()).publicKey;
      setPublicKey(key);
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription() ??
        await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodePublicKey(key),
        });
      await savePushSubscription(subscription);
      setState("on");
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError("");
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await deletePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  if (mode === "settings") {
    return <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5" aria-label={t.settingsTitle}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark"><Bell size={21} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-gray-950">{t.settingsTitle}</h2>
          <p className="mt-1 text-sm text-gray-600">
            {state === "on" ? t.enabled : state === "blocked" ? t.blocked : state === "unavailable" ? t.unavailable : state === "unsupported" ? t.unsupported : state === "off" ? t.disabled : t.busy}
          </p>
          {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
          {(state === "on" || state === "off") && <button type="button" disabled={busy} onClick={() => void (state === "on" ? disable() : enable())}
            className="mt-3 rounded-lg border border-primary px-3 py-2 text-sm font-medium text-primary-dark hover:bg-primary-soft disabled:opacity-50">
            {busy ? t.busy : state === "on" ? t.disable : t.enable}
          </button>}
        </div>
      </div>
    </section>;
  }

  if (!installed || dismissed || state === "loading" || state === "on" || state === "unsupported") return null;

  return (
    <aside role="status" aria-live="polite"
      className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+1rem)] z-[1200] mx-auto max-w-lg rounded-2xl border border-brand-200 bg-white p-4 shadow-2xl sm:p-5">
      <button type="button" onClick={dismiss} aria-label={t.close}
        className="absolute right-3 top-3 rounded-full p-1.5 text-gray-500 hover:bg-gray-100">
        <X size={18} />
      </button>
      <div className="flex items-start gap-3 pr-7">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
          <Bell size={21} />
        </span>
        <div>
          <h2 className="font-semibold text-gray-950">{t.title}</h2>
          <p className="mt-1 text-sm leading-5 text-gray-600">
            {state === "blocked" ? t.blocked : state === "unavailable" ? t.unavailable : t.description}
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          {state === "off" && <button type="button" disabled={busy} onClick={() => void enable()}
            className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50">
            {busy ? t.busy : t.enable}
          </button>}
        </div>
      </div>
    </aside>
  );
}
