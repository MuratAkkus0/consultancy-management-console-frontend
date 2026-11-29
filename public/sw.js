// Dashboard requests remain network-only. The worker handles background push.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    const parsed = event.data?.json();
    payload = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    // An invalid payload still produces a user-visible notification.
  }

  const url = typeof payload.url === "string" && /^\/dashboard(?:\/|$|\?)/.test(payload.url)
    ? payload.url
    : "/dashboard";
  const title = typeof payload.title === "string" ? payload.title.slice(0, 100) : "Bildirim";
  const body = typeof payload.body === "string" ? payload.body.slice(0, 200) : "Yeni bir bildiriminiz var.";
  const tag = typeof payload.tag === "string" ? payload.tag.slice(0, 100) : undefined;

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag,
    renotify: Boolean(tag),
    data: { url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  const target = new URL(
    typeof path === "string" && /^\/dashboard(?:\/|$|\?)/.test(path) ? path : "/dashboard",
    self.location.origin,
  ).href;
  const isAndroid = /Android/i.test(self.navigator?.userAgent || "");
  if (!isAndroid) {
    event.waitUntil((async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((client) => client.url === target) || windows[0];
      if (existing) {
        await existing.focus();
        if (existing.url !== target) await existing.navigate(target);
      } else {
        await self.clients.openWindow(target);
      }
    })());
    return;
  }

  // Start opening while the Android notification click still has user activation.
  // Chrome may reuse the installed PWA window instead of creating a new tab.
  const opening = self.clients.openWindow(target);
  event.waitUntil((async () => {
    try {
      if (await opening) return;
    } catch (error) {
      console.warn("[sw] openWindow failed, trying an existing window", error);
    }
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => client.url === target) || windows[0];
    if (!existing) return;
    await existing.focus();
    if (existing.url !== target) {
      await existing.navigate(target);
    }
  })());
});
