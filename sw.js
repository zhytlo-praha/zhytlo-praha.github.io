/* Приймає сповіщення, навіть коли сайт закритий. Нічого не зберігає й не кешує. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json() } catch { }
  e.waitUntil(self.registration.showNotification(d.t || "Житло Прага", { body: d.b || "", icon: "icon-192.png", badge: "badge.png", tag: d.g || "new", renotify: true, data: d.u || "index.html" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = new URL(e.notification.data, self.registration.scope);
  e.waitUntil(self.clients.openWindow(u.origin === self.location.origin ? u.href : self.registration.scope));
});
