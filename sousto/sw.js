// Sousto moved to sousto.hrot.org. This replaces the old offline copy: it deletes its caches,
// removes itself and reloads open pages, which then load the moving page (index.html) from the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("sousto-")) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url);
})()));
