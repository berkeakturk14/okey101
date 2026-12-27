// MASA BİLDİRİMİ, sayfa tarafı: izin, abonelik, bildirime dokunulduğu haberi.
// Oyundan çağıran: lib/services/bildirim_web.dart.
// Bildirimi gösteren parça ayrı: bildirim-sw.js.
(function () {
  'use strict';
  var destek = 'serviceWorker' in navigator && 'PushManager' in window &&
      'Notification' in window;

  // iPhone/iPad'de bildirim yalnız ANA EKRANA EKLENMİŞ oyunda var (iOS 16.4+).
  // Safari sekmesinde yukarıdaki nesneler hiç yok.
  function iosSekmesi() {
    var ua = navigator.userAgent;
    var ios = /iPhone|iPad|iPod/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios || navigator.standalone) return false;
    var s = /(?:OS |Version\/)(\d+)[_.](\d+)/.exec(ua);
    return !s || +s[1] > 16 || (+s[1] === 16 && +s[2] >= 4);
  }

  function bayt(s) {
    var d = atob(s.replace(/-/g, '+').replace(/_/g, '/') +
        '==='.slice((s.length + 3) % 4));
    return Uint8Array.from(d, function (c) { return c.charCodeAt(0); });
  }

  // Eski abonelik başka bir sunucu anahtarıyla mı alınmış?
  function baskaAnahtar(abonelik, b) {
    var o = abonelik.options && abonelik.options.applicationServerKey;
    if (!o) return false;
    var x = new Uint8Array(o);
    return x.length !== b.length || b.some(function (v, i) { return v !== x[i]; });
  }

  function kayit() {
    return navigator.serviceWorker.getRegistration('bildirim/');
  }

  // Çalışan kurulana kadar bekle: kurulmadan abone olunamıyor.
  function kurulsun(k) {
    if (k.active) return Promise.resolve();
    var s = k.installing || k.waiting;
    return new Promise(function (tamam, olmadi) {
      s.addEventListener('statechange', function () {
        if (s.state === 'activated') tamam();
        if (s.state === 'redundant') olmadi(new Error('kurulamadi'));
      });
    });
  }

  // Bildirime dokunuldu ama oyun daha yükleniyor: hazır olunca verilecek.
  var bekleyen = '', haberci = null;

  window.okeyBildirim = {
    // 'yok' | 'anaekran' | 'sorulmadi' | 'izinli' | 'engelli'
    durum: function () {
      if (!destek) return iosSekmesi() ? 'anaekran' : 'yok';
      return { granted: 'izinli', denied: 'engelli' }[Notification.permission] ||
          'sorulmadi';
    },

    // DOKUNUŞUN İÇİNDEN çağrılmalı: tarayıcı izni yalnız o anda soruyor,
    // yoksa SORMADAN reddediyor. Oyun dokunuşu pointerup'ta görüyor; Safari o
    // anı dokunuş saymıyorsa hemen arkasından gelen touchend/click'te sor.
    izinIste: function () {
      var u = navigator.userActivation;
      if (!u || u.isActive) return Notification.requestPermission();
      return new Promise(function (tamam, olmadi) {
        var sure = setTimeout(sor, 1000);
        function sor() {
          clearTimeout(sure);
          removeEventListener('touchend', sor, true);
          removeEventListener('click', sor, true);
          Notification.requestPermission().then(tamam, olmadi);
        }
        addEventListener('touchend', sor, true);
        addEventListener('click', sor, true);
      });
    },

    // Abone ol (zaten aboneyse aynısını ver) → {endpoint, keys} (JSON).
    abone: async function (anahtar) {
      var k = await navigator.serviceWorker.register(
          'bildirim-sw.js', { scope: 'bildirim/' });
      await kurulsun(k);
      // Tarayıcı bu parçayı kendiliğinden yenilemiyor (oyunun sayfası kapsamı
      // dışında): yeni sürüm yayınlanınca eskisi kalmasın.
      k.update().catch(function () {});
      var b = bayt(anahtar);
      var a = await k.pushManager.getSubscription();
      if (a && baskaAnahtar(a, b)) {
        await a.unsubscribe();
        a = null;
      }
      a = a || await k.pushManager.subscribe(
          { userVisibleOnly: true, applicationServerKey: b });
      return JSON.stringify(a);
    },

    // Aboneliği kapat → kapanan adres ('' = zaten yoktu).
    kapat: async function () {
      var k = await kayit();
      var a = k && await k.pushManager.getSubscription();
      if (!a) return '';
      await a.unsubscribe();
      return a.endpoint;
    },

    // Oyun açık ama başka sekmede/arkada mı?
    arkada: function () { return document.hidden; },

    // Bildirime dokunulunca, oyun zaten açıksa: fn(oda).
    dokununca: function (fn) {
      haberci = fn;
      if (bekleyen) setTimeout(fn, 0, bekleyen);
      bekleyen = '';
    },
  };

  if (destek) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var oda = e.data && e.data.oda;
      if (!oda) return;
      if (haberci) haberci(oda);
      else bekleyen = oda;
    });
  }
})();
