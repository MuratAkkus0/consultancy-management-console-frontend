"use client";

import Image from "next/image";
import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "@/i18n/client";
import { SITE_NAME } from "@/lib/site-config";
import { isPwaPromptEnabled } from "@/lib/feature-flags";

const STORAGE_KEY = "pwa-install-v1";
const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type SavedChoice = { installed?: boolean; remindAfter?: number };

const copy = {
  tr: {
    title: `${SITE_NAME} uygulamasını yükleyin`,
    description: "Telefonunuzun ana ekranından hızlıca açın ve bildirimleri alın.",
    install: "Uygulamayı yükle",
    later: "Şimdi değil",
    installed: "Zaten yükledim",
    ios: "iPhone'da Safari'nin Paylaş menüsünden “Ana Ekrana Ekle”yi seçin.",
    manual: "Tarayıcınızın menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle”yi seçin.",
    close: "Kapat",
  },
  de: {
    title: `${SITE_NAME} App installieren`,
    description: "Schnell vom Startbildschirm öffnen und Benachrichtigungen erhalten.",
    install: "App installieren",
    later: "Jetzt nicht",
    installed: "Bereits installiert",
    ios: "Auf dem iPhone in Safari über Teilen „Zum Home-Bildschirm“ auswählen.",
    manual: "Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ auswählen.",
    close: "Schließen",
  },
  en: {
    title: `Install the ${SITE_NAME} app`,
    description: "Open it from your home screen and receive notifications.",
    install: "Install app",
    later: "Not now",
    installed: "Already installed",
    ios: "On iPhone, choose “Add to Home Screen” from Safari's Share menu.",
    manual: "Choose “Install app” or “Add to Home Screen” from your browser menu.",
    close: "Close",
  },
};

function saveChoice(choice: SavedChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // The prompt still works when storage is unavailable.
  }
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export default function PwaInstallPrompt() {
  // The switch is fixed at build time, so this early return never changes
  // between renders (hooks order stays stable).
  if (!isPwaPromptEnabled()) return null;
  return <PwaInstallPromptInner />;
}

function PwaInstallPromptInner() {
  const { locale } = useLocale();
  const t = copy[locale];
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const isIos = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

  useEffect(() => {
    if (isStandalone()) {
      saveChoice({ installed: true });
      return;
    }

    let choice: SavedChoice = {};
    try {
      choice = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      // Ignore an unavailable or invalid saved choice.
    }
    const shouldShow = !choice.installed && (!choice.remindAfter || Date.now() >= choice.remindAfter);
    const timer = shouldShow ? window.setTimeout(() => setVisible(true), 300) : undefined;

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      if (timer) window.clearTimeout(timer);
      saveChoice({ installed: true });
      setVisible(false);
      setInstallPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    saveChoice({ remindAfter: Date.now() + ONE_WEEK });
    setVisible(false);
  }

  function markInstalled() {
    saveChoice({ installed: true });
    setVisible(false);
  }

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "accepted") markInstalled();
    else dismiss();
  }

  // The marketing landing page at "/" is for prospective customers, not app
  // users: do not offer to install the app there.
  if (!visible || pathname === "/") return null;

  return (
    <aside
      role="dialog"
      aria-label={t.title}
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[1100] mx-auto max-h-[calc(100dvh-6rem)] max-w-md overflow-y-auto rounded-2xl border border-primary-light bg-white p-5 shadow-2xl min-[769px]:bottom-6"
    >
      <button type="button" onClick={dismiss} aria-label={t.close}
        className="absolute right-3 top-3 rounded-full p-1.5 text-gray-500 hover:bg-gray-100">
        <X size={18} />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <Image src="/icons/icon-192.png" alt="" width={48} height={48}
          className="rounded-xl" />
        <div>
          <h2 className="font-semibold text-gray-950">{t.title}</h2>
          <p className="mt-1 text-sm leading-5 text-gray-600">{t.description}</p>
        </div>
      </div>
      {!installPrompt && <p className="mt-4 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-900">
        {isIos ? t.ios : t.manual}
      </p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {installPrompt && <button type="button" onClick={() => void install()}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          <Download size={16} />{t.install}
        </button>}
        {!installPrompt && <button type="button" onClick={markInstalled}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          {t.installed}
        </button>}
        <button type="button" onClick={dismiss}
          className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
          {t.later}
        </button>
      </div>
    </aside>
  );
}
