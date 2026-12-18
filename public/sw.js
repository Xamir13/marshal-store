self.addEventListener("push", (event) => {
  let notice = {};
  try {
    notice = event.data ? event.data.json() : {};
  } catch {
    notice = { title: "بلو هوم", body: event.data ? event.data.text() : "" };
  }

  const title = notice.title || "بلو هوم";
  const options = {
    body: notice.body || "یک اعلان جدید دارید.",
    icon: "/brand/blue-home-favicon.svg",
    badge: "/brand/blue-home-favicon.svg",
    dir: "rtl",
    lang: "fa",
    data: { url: notice.url || "/account" },
    tag: "blue-home-" + Date.now(),
    renotify: false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL(
    (event.notification.data && event.notification.data.url) || "/account",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if ("navigate" in client) client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
