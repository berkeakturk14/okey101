// SUNUCUYLA KONUŞMA (oyunun kendi WebSocket'i).
//
// İKİ SUNUCU: panel yeni sunucuda her şeyi sorar; henüz güncellenmemiş
// sunucuda eski panelin dört listesiyle çalışır ([surum] 0) ve gerisi için
// EskiSunucu atar. Ekranlar o bölümde "sunucu güncellenince açılır" yazar.
import { EskiSunucu } from './parca.js';

const ADRES = 'wss://okey101-server.onrender.com/ws';
const KAYIT = 'panel.oturum';
const BEKLEME = 25000;

const sakla = {
  oku(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  },
  yaz(k, v) {
    try {
      v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
    } catch { /* gizli sekme: yalnız bu açılışta geçerli */ }
  },
};

/// [durum]: 'baglaniyor' | 'giris' | 'acik' | 'kopuk'
export function canliKaynak(adres = ADRES) {
  const dinleyen = { durum: new Set(), olay: new Set() };
  let ws, oturum = sakla.oku(KAYIT), deneme = 0, sayac, rid = 0;
  const bekleyen = new Map(); // rid → {coz, at}
  let sira = Promise.resolve(); // eski sunucu: sorular tek tek
  let eskiBekleyen, girisBekleyen;

  const k = {
    durum: oturum ? 'baglaniyor' : 'giris',
    surum: 1,
    ad: oturum?.ad,
    hata: null,
    dinle: (tur, f) => {
      dinleyen[tur].add(f);
      return () => dinleyen[tur].delete(f);
    },
    basla: () => k.durum === 'baglaniyor' && baglan(),
    sor, yap, destekler, giris, oyunOturumu, oyundanGir, cikis,
  };
  const degis = (durum, hata = null) => {
    k.durum = durum;
    k.hata = hata;
    for (const f of dinleyen.durum) f(durum);
  };

  // ── BAĞLANTI ───────────────────────────────────────────────────────
  function baglan() {
    clearTimeout(sayac);
    ws?.close();
    const bu = (ws = new WebSocket(adres));
    ws.onopen = () => oturum?.token && yolla({ type: 'authToken', token: oturum.token, panel: true });
    ws.onmessage = (e) => bu === ws && geldi(JSON.parse(e.data));
    ws.onclose = () => bu === ws && koptu();
  }
  const yolla = (m) => ws.send(JSON.stringify(m));

  function koptu() {
    const hata = new Error('Bağlantı koptu, yeniden bağlanıyor');
    for (const b of bekleyen.values()) b.at(hata);
    bekleyen.clear();
    eskiBekleyen?.at(hata);
    girisBekleyen?.(new Error('Sunucuya ulaşılamadı, tekrar dene'));
    if (k.durum === 'giris') return;
    degis('kopuk');
    yeniden();
  }
  function yeniden() {
    clearTimeout(sayac);
    // Arka plandaki sekme sunucuyu yoklayıp durmasın.
    if (document.hidden) return;
    sayac = setTimeout(baglan, Math.min(15000, 1000 * 2 ** deneme++));
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && k.durum === 'kopuk') yeniden();
  });

  function geldi(m) {
    if (m.type === 'auth') return girdi(m);
    if (m.type === 'adminEvent') return dinleyen.olay.forEach((f) => f(m.event));
    if (m.type !== 'adminData' && m.type !== 'adminOk') return;
    if (m.rid != null) {
      bekleyen.get(m.rid)?.coz(m);
      return;
    }
    // Eski sunucu istek numarası tanımıyor: beklenen tek cevap bu.
    if (eskiBekleyen && (m.type === 'adminOk' || m.kind === eskiBekleyen.kind)) eskiBekleyen.coz(m);
  }

  async function girdi(m) {
    const bildir = girisBekleyen;
    girisBekleyen = null;
    if (!m.ok || !m.admin) {
      const hata = m.ok ? 'Bu hesap yönetici değil' : m.error ?? 'Giriş olmadı';
      // Şifreyle açılan oturum boşuna kalmasın.
      if (m.ok && oturum?.kendi !== false) yolla({ type: 'logout', token: m.token });
      oturum = null;
      sakla.yaz(KAYIT, null);
      // Giriş ekranı zaten açıksa yeniden çizme: yazdığı ad ve hata dursun.
      if (bildir) return bildir(new Error(hata));
      return degis('giris', hata);
    }
    oturum = { token: m.token, ad: m.username, kendi: oturum?.kendi ?? true };
    sakla.yaz(KAYIT, oturum);
    k.ad = m.username;
    k.kimlik = m.id;
    // Yeni sunucu mu? Eskisi bu soruya "Geçersiz istek" der.
    try {
      k.surum = (await iste({ type: 'adminQuery', q: 'hello' })).v ?? 0;
    } catch (e) {
      if (!e.sunucudan) {
        ws?.close();
        return bildir?.(e);
      }
      k.surum = 0;
    }
    deneme = 0;
    degis('acik');
    bildir?.();
  }

  // ── İSTEKLER ───────────────────────────────────────────────────────
  function sureli(koy, birak) {
    return new Promise((coz, at) => {
      const s = setTimeout(() => {
        birak();
        at(new Error('Sunucu cevap vermedi, tekrar dene'));
      }, BEKLEME);
      const bitir = (f) => (x) => {
        clearTimeout(s);
        birak();
        f(x);
      };
      koy({ coz: bitir(coz), at: bitir(at) });
    });
  }

  async function iste(m) {
    if (ws?.readyState !== WebSocket.OPEN) throw new Error('Bağlantı yok, yeniden bağlanıyor');
    const no = ++rid;
    // Soruya numarasız cevap = eski sunucu.
    const c = await sureli((b) => {
      bekleyen.set(no, b);
      if (m.q === 'hello') eskiBekleyen = b;
      yolla({ ...m, rid: no });
    }, () => {
      bekleyen.delete(no);
      if (m.q === 'hello') eskiBekleyen = null;
    });
    if (c.type === 'adminOk' && m.type === 'adminQuery') throw Object.assign(new Error(c.msg ?? 'Olmadı'), { sunucudan: true });
    return c;
  }

  /// Eski sunucunun mesajı: sırayla, cevabı türünden tanınır.
  function eskiIste(m, kind) {
    const is = sira.catch(() => {}).then(async () => {
      if (ws?.readyState !== WebSocket.OPEN) throw new Error('Bağlantı yok, yeniden bağlanıyor');
      const c = await sureli((b) => {
        eskiBekleyen = { ...b, kind };
        yolla(m);
      }, () => (eskiBekleyen = null));
      if (kind && c.type === 'adminOk') throw new Error(c.msg ?? 'Olmadı');
      return c;
    });
    sira = is;
    return is;
  }

  function sor(q, ek = {}) {
    return k.surum ? iste({ ...ek, type: 'adminQuery', q }) : eskiSor(q, ek);
  }

  async function yap(a, ek = {}) {
    if (k.surum) {
      const c = await iste({ ...ek, type: 'adminAction', a });
      return { ok: c.ok === true, msg: c.msg ?? '' };
    }
    const m = ESKI_IS[a]?.(ek);
    if (!m) throw new EskiSunucu();
    const c = await eskiIste(m, null);
    return { ok: c.ok === true, msg: c.msg ?? '' };
  }
  function destekler(a) {
    return k.surum > 0 || a in ESKI_IS;
  }

  async function eskiSor(q, ek) {
    switch (q) {
      case 'players':
        return { items: (await eskiIste({ type: 'adminPlayers' }, 'players')).items };
      case 'tables':
        return { items: (await eskiIste({ type: 'adminRooms' }, 'rooms')).items.map(eskiMasa) };
      case 'live': {
        const masalar = (await eskiSor('tables')).items;
        return { online: null, tables: masalar.length, running: masalar.filter((m) => m.running).length, seated: masalar.reduce((t, m) => t + m.humans, 0), pending: null };
      }
      case 'inbox': {
        const hata = ek.box === 'bug';
        const c = await eskiIste({ type: hata ? 'adminReports' : 'adminPlayerReports', limit: 50 }, hata ? 'reports' : 'playerReports');
        return { box: ek.box, items: c.items.map(hata ? eskiHata : eskiSikayet) };
      }
    }
    throw new EskiSunucu();
  }

  // ── GİRİŞ ──────────────────────────────────────────────────────────
  /// Oyunda açık duran oturum (aynı tarayıcı, aynı site).
  function oyunOturumu() {
    const token = sakla.oku('flutter.acc_token'), ad = sakla.oku('flutter.acc_username');
    return token && ad ? { token, ad } : null;
  }
  function baslatGiris(kur) {
    return new Promise((coz, at) => {
      girisBekleyen = (hata) => (hata ? at(hata) : coz());
      kur();
    });
  }
  function giris(ad, sifre) {
    oturum = null;
    return baslatGiris(() => {
      const gir = () => yolla({ type: 'login', u: ad, p: sifre, panel: true });
      if (ws?.readyState === WebSocket.OPEN) return gir();
      baglan();
      ws.onopen = gir;
    });
  }
  function oyundanGir() {
    const o = oyunOturumu();
    if (!o) return Promise.reject(new Error('Oyunda açık hesap yok'));
    oturum = { ...o, kendi: false };
    return baslatGiris(baglan);
  }
  function cikis() {
    // Oyunun oturumuysa sunucuda AÇIK kalır: panelden çıkmak oyundan atmasın.
    if (oturum?.kendi && ws?.readyState === WebSocket.OPEN) yolla({ type: 'logout', token: oturum.token });
    oturum = null;
    sakla.yaz(KAYIT, null);
    const eski = ws;
    ws = null;
    degis('giris');
    setTimeout(() => eski?.close(), 300);
  }
  return k;
}

// ── ESKİ SUNUCUNUN DİLİ ──────────────────────────────────────────────
const metinden = (x) => {
  try {
    return typeof x === 'string' ? JSON.parse(x) : x;
  } catch {
    return null;
  }
};
const eskiMasa = (m) => ({
  code: m.c, public: m.public, ready: m.rd, running: m.s, bloody: m.m === 1, doubling: m.k, pairs: m.e,
  assisted: m.a, rounds: m.r, round: m.round, humans: m.h,
  seats: m.seats.map((s) => ({ name: s.name, score: s.score, state: !s.bot ? 'here' : m.n?.includes(s.name) ? 'away' : 'bot' })),
});
const eskiSikayet = (s) => ({ ...s, chat: metinden(s.chat) });
const eskiHata = (s) => {
  const { view, ...ozet } = metinden(s.snapshot) ?? {};
  return { ...s, snapshot: ozet, tam: s.snapshot };
};

/// Yeni işin eski mesajdaki karşılığı. Burada olmayan iş eski sunucuda yok.
const ESKI_IS = {
  chips: ({ id, delta, set }) => ({ type: 'adminChips', id, ...(set != null ? { set } : { delta }) }),
  level: ({ id, level }) => ({ type: 'adminLevel', id, level }),
  bonus: ({ id }) => ({ type: 'adminBonus', id }),
  ban: ({ id, hours, reason }) => ({ type: 'adminBan', id, hours, reason }),
  unban: ({ id }) => ({ type: 'adminUnban', id }),
  delete: ({ id }) => ({ type: 'adminDelete', id }),
  deletePrefix: ({ prefix }) => ({ type: 'adminDelete', prefix }),
  closeTable: ({ code }) => ({ type: 'adminCloseRoom', code }),
  deleteReport: ({ box, id }) => ({ type: box === 'bug' ? 'adminDeleteReport' : 'adminDeletePlayerReport', id }),
};
