import { apiFetch } from "./client";
import {
  deletePushSubscription,
  detachPushSubscriptionOnLogout,
  getPushPublicKey,
  savePushSubscription,
} from "./push";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));

const fetchMock = apiFetch as jest.Mock;

function installServiceWorker(subscription: { endpoint: string; unsubscribe: jest.Mock } | null) {
  const getRegistration = jest.fn().mockResolvedValue({
    pushManager: { getSubscription: jest.fn().mockResolvedValue(subscription) },
  });
  Object.defineProperty(navigator, "serviceWorker", { value: { getRegistration }, configurable: true });
  return getRegistration;
}

beforeEach(() => fetchMock.mockReset().mockResolvedValue(undefined));
afterEach(() => {
  delete (navigator as { serviceWorker?: unknown }).serviceWorker;
});

it("uses the push subscription endpoints", async () => {
  const sub = { toJSON: () => ({ endpoint: "https://push/1", keys: { p256dh: "k", auth: "a" } }) } as unknown as PushSubscription;

  await getPushPublicKey();
  await savePushSubscription(sub);
  await deletePushSubscription("https://push/1");

  expect(fetchMock.mock.calls).toEqual([
    ["/api/v1/me/push-subscriptions/vapid-public-key"],
    ["/api/v1/me/push-subscriptions", { method: "POST", body: JSON.stringify(sub.toJSON()) }],
    ["/api/v1/me/push-subscriptions", { method: "DELETE", body: JSON.stringify({ endpoint: "https://push/1" }) }],
  ]);
});

describe("detachPushSubscriptionOnLogout", () => {
  it("deletes the server record and unsubscribes the device", async () => {
    const unsubscribe = jest.fn().mockResolvedValue(true);
    const getRegistration = installServiceWorker({ endpoint: "https://push/1", unsubscribe });

    await detachPushSubscriptionOnLogout();

    expect(getRegistration).toHaveBeenCalledWith("/sw.js");
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/me/push-subscriptions", {
      method: "DELETE",
      body: JSON.stringify({ endpoint: "https://push/1" }),
    });
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("still unsubscribes when the server call fails", async () => {
    const unsubscribe = jest.fn().mockResolvedValue(true);
    installServiceWorker({ endpoint: "https://push/1", unsubscribe });
    fetchMock.mockRejectedValueOnce(new Error("503"));

    await expect(detachPushSubscriptionOnLogout()).resolves.toBeUndefined();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("does nothing without a subscription or service worker support", async () => {
    installServiceWorker(null);
    await detachPushSubscriptionOnLogout();
    delete (navigator as { serviceWorker?: unknown }).serviceWorker;
    await detachPushSubscriptionOnLogout();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
