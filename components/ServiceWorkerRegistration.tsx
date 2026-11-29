"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!window.isSecureContext || !("serviceWorker" in navigator)) return;

    const reportError = (error: unknown) => {
      if (process.env.NODE_ENV === "development") {
        console.warn("Service worker update failed:", error);
      }
    };
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
        .then((registration) => registration.update())
        .catch(reportError);
    };
    const updateWhenVisible = () => {
      if (document.visibilityState !== "visible") return;
      navigator.serviceWorker.getRegistration("/sw.js")
        .then((registration) => registration?.update())
        .catch(reportError);
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
    document.addEventListener("visibilitychange", updateWhenVisible);
    return () => {
      window.removeEventListener("load", register);
      document.removeEventListener("visibilitychange", updateWhenVisible);
    };
  }, []);

  return null;
}
