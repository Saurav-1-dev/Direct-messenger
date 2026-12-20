// Firebase Cloud Messaging background service worker (closed-app push)
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDyD1o6kDPntJDBjSC_79SHL8XhfRRfnbc",
  authDomain: "direct-3c8e9.firebaseapp.com",
  projectId: "direct-3c8e9",
  storageBucket: "direct-3c8e9.firebasestorage.app",
  messagingSenderId: "251370572982",
  appId: "1:251370572982:web:219eba6d5f0afdb362ea17"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || "Direct";
  const body = payload.notification?.body || payload.data?.body || "New message";
  const url = payload.data?.url || payload.fcmOptions?.link || "./";

  self.registration.showNotification(title, {
    body,
    tag: "direct-push",
    renotify: true,
    vibrate: [150, 80, 150],
    data: { url }
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "./";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client && client.url.startsWith(self.location.origin)) {
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
