"use client";

import { useEffect } from "react";
import { savePushSubscription } from "@/lib/api/push";

export default function PushSubscriptionSync({ userId }: { userId: string }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) ||
        !("Notification" in window) || Notification.permission !== "granted") return;
    let active = true;
    void navigator.serviceWorker.ready.then(async (registration) => {
      if (!active) return;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription && active) await savePushSubscription(subscription);
    }).catch(() => {
      // The notification controls report backend availability separately.
    });
    return () => { active = false; };
  }, [userId]);
  return null;
}
