import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

type ClickEvent = {
  notification: { data: { url: string }; close: jest.Mock };
  waitUntil: (promise: Promise<unknown>) => void;
};

function loadClickHandler(clients: {
  matchAll: jest.Mock;
  openWindow: jest.Mock;
}, userAgent = "Android") {
  const listeners = new Map<string, (event: ClickEvent) => void>();
  const source = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
  runInNewContext(source, {
    URL,
    console: { warn: jest.fn() },
    self: {
      location: { origin: "https://app.example.com" },
      navigator: { userAgent },
      clients,
      addEventListener: (type: string, handler: (event: ClickEvent) => void) => listeners.set(type, handler),
      skipWaiting: jest.fn(),
    },
  });
  const handler = listeners.get("notificationclick");
  if (!handler) throw new Error("notificationclick handler missing");
  return handler;
}

async function click(handler: (event: ClickEvent) => void, url: string) {
  let work: Promise<unknown> | undefined;
  const close = jest.fn();
  handler({ notification: { data: { url }, close }, waitUntil: (promise) => { work = promise; } });
  await work;
  expect(close).toHaveBeenCalledTimes(1);
}

describe("service worker notification click", () => {
  it("opens the installed Android app before looking for windows", async () => {
    const order: string[] = [];
    const windowClient = {
      url: "https://app.example.com/dashboard/messages",
      focus: jest.fn(async () => { order.push("focus"); }),
      navigate: jest.fn(async () => { order.push("navigate"); return {}; }),
    };
    const clients = {
      matchAll: jest.fn(async () => { order.push("matchAll"); return [windowClient]; }),
      openWindow: jest.fn(async () => { order.push("openWindow"); return windowClient; }),
    };
    await click(loadClickHandler(clients), "/dashboard/appointments");
    expect(order).toEqual(["openWindow"]);
    expect(clients.openWindow).toHaveBeenCalledWith("https://app.example.com/dashboard/appointments");
  });

  it("focuses an existing Android window if opening is blocked", async () => {
    const order: string[] = [];
    const windowClient = {
      url: "https://app.example.com/dashboard/messages",
      focus: jest.fn(async () => { order.push("focus"); }),
      navigate: jest.fn(async () => { order.push("navigate"); return {}; }),
    };
    const clients = {
      matchAll: jest.fn(async () => { order.push("matchAll"); return [windowClient]; }),
      openWindow: jest.fn(async () => { order.push("openWindow"); throw new Error("blocked"); }),
    };
    await click(loadClickHandler(clients), "/dashboard/appointments");
    expect(order).toEqual(["openWindow", "matchAll", "focus", "navigate"]);
  });

  it("opens the dashboard when no window exists or the target is unsafe", async () => {
    const clients = {
      matchAll: jest.fn(async () => []),
      openWindow: jest.fn(async () => ({})),
    };
    await click(loadClickHandler(clients), "https://other.example/");
    expect(clients.openWindow).toHaveBeenCalledWith("https://app.example.com/dashboard");
  });

  it("keeps the iOS focus-first behavior", async () => {
    const windowClient = {
      url: "https://app.example.com/dashboard",
      focus: jest.fn(async () => undefined),
      navigate: jest.fn(),
    };
    const clients = {
      matchAll: jest.fn(async () => [windowClient]),
      openWindow: jest.fn(),
    };
    await click(loadClickHandler(clients, "iPhone"), "/dashboard");
    expect(windowClient.focus).toHaveBeenCalledTimes(1);
    expect(clients.openWindow).not.toHaveBeenCalled();
  });
});
