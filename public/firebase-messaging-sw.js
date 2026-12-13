/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyBDlN2RrtGPkbrK3vAshTluKX-9t8yqwAU',
  authDomain: 'ssm-messenger.firebaseapp.com',
  projectId: 'ssm-messenger',
  storageBucket: 'ssm-messenger.firebasestorage.app',
  messagingSenderId: '831982761500',
  appId: '1:831982761500:web:4cd7df075442d25ebf11d9',
  measurementId: 'G-CF1VY5K25P',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    payload?.notification?.title || payload?.data?.senderName || 'SSM Messenger';
  const notificationOptions = {
    body: payload?.notification?.body || payload?.data?.messageText || 'Pesan baru masuk',
    icon: '/favicon.ico',
    data: payload?.data || {},
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow('/');
        }
        return undefined;
      })
  );
});
