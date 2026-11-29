import { apiFetch } from "./client";

export interface PushPublicKeyResponse {
  publicKey: string;
}

export function getPushPublicKey(): Promise<PushPublicKeyResponse> {
  return apiFetch<PushPublicKeyResponse>("/api/v1/me/push-subscriptions/vapid-public-key");
}

export function savePushSubscription(subscription: PushSubscription): Promise<void> {
  return apiFetch<void>("/api/v1/me/push-subscriptions", {
    method: "POST",
    body: JSON.stringify(subscription.toJSON()),
  });
}

export function deletePushSubscription(endpoint: string): Promise<void> {
  return apiFetch<void>("/api/v1/me/push-subscriptions", {
    method: "DELETE",
    body: JSON.stringify({ endpoint }),
  });
}

export async function detachPushSubscriptionOnLogout(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration("/sw.js");
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  try {
    await deletePushSubscription(subscription.endpoint);
  } catch {
    // Still invalidate this device if the server is temporarily unavailable.
  }
  await subscription.unsubscribe();
}
