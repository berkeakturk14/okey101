// MASA BİLDİRİMİ, arkadaki parça (service worker): oyun kapalıyken de çalışır,
// bildirimi gösterir, dokunulunca masaya götürür.
//
// KAPSAMI bildirim/ klasörü (bkz. bildirim.js): oyunun sayfasına ve
// önbelleğine karışmaz, yeni sürüm yayınlanınca eskisi takılı kalmaz.
'use strict';

const OYUN = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());

function goster(m) {
  return self.registration.showNotification(m.baslik || '101 Dayama', {
    body: m.yazi || '',
    icon: OYUN + 'icons/Icon-192.png',
    badge: OYUN + 'icons/bildirim.png', // Android durum çubuğu: yalnız biçim
    tag: 'masa-' + (m.oda || ''),
    data: { oda: m.oda || '' },
    lang: 'tr',
  });
}

self.addEventListener('push', (e) => {
  let m = {};
  try {
    m = e.data.json();
  } catch (_) {
    // Okunamasa da göstermek ZORUNLU: göstermeyen sitenin iznini alıyorlar.
  }
  e.waitUntil(goster(m));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const oda = e.notification.data && e.notification.data.oda;
  e.waitUntil((async () => {
    const yol = new URL(OYUN).pathname;
    const pencereler = await self.clients.matchAll(
        { type: 'window', includeUncontrolled: true });
    const acik = pencereler.find(
        (p) => [yol, yol + 'index.html'].includes(new URL(p.url).pathname));
    if (acik) {
      acik.postMessage({ oda });
      await acik.focus();
    } else {
      await self.clients.openWindow(
          OYUN + (oda ? '?oda=' + encodeURIComponent(oda) + '&bildirim=1' : ''));
    }
  })());
});
