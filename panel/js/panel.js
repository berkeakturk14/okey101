// PANELİN İSKELETİ: gezinme, canlı yoklama, ekran değiştirme.
import { el, degistir, simge, bildir, pencere } from './parca.js';
import { ozet } from './ekran-ozet.js';
import { oyuncular } from './ekran-oyuncular.js';
import { oyuncu } from './ekran-oyuncu.js';
import { masalar, maclar } from './ekran-masalar.js';
import { kutu } from './ekran-kutu.js';
import { ekonomi } from './ekran-ekonomi.js';
import { duyuru, gunluk, sunucu } from './ekran-sunucu.js';

const EKRANLAR = {
  ozet: { ad: 'Özet', simge: 'yukselis', ciz: ozet },
  oyuncular: { ad: 'Oyuncular', simge: 'kisiler', ciz: oyuncular },
  masalar: { ad: 'Masalar', simge: 'masa', ciz: masalar },
  maclar: { ad: 'Maçlar', simge: 'kupa', ciz: maclar },
  kutu: { ad: 'Gelen kutusu', kisa: 'Kutu', simge: 'bayrak', ciz: kutu },
  ekonomi: { ad: 'Ekonomi', simge: 'cip', ciz: ekonomi },
  duyuru: { ad: 'Duyuru', simge: 'zil', ciz: duyuru },
  gunluk: { ad: 'Yönetici günlüğü', simge: 'liste', ciz: gunluk },
  sunucu: { ad: 'Sunucu', simge: 'ayar', ciz: sunucu },
};
const ALTTA = ['ozet', 'oyuncular', 'masalar', 'kutu'];
const YOKLAMA = 15000;
const BASLIK = 'Yönetim paneli';

/// [giris]: (kaynak) → giriş ekranı. Deneme sayfasında yok.
export function baslat(kaynak, { giris } = {}) {
  const kok = document.getElementById('panel');
  const canli = { veri: null, olaylar: null };
  const canliDinleyen = new Set();
  let temizlik = [], acik = null, izleniyor = false, yoklayici;
  const kaydirma = new Map();

  const p = {
    kaynak,
    get yeni() {
      return kaynak.surum > 0;
    },
    sor: (q, ek) => kaynak.sor(q, ek),
    canli,
    /// Canlı bilgi her değiştiğinde (ve hemen) çağrılır; ekran kapanınca biter.
    canliDinle(f) {
      canliDinleyen.add(f);
      p.kapaninca(() => canliDinleyen.delete(f));
      if (canli.veri) f(canli);
    },
    kapaninca: (f) => temizlik.push(f),
    /// Ekran açık ve görünürken arada bir çalışır.
    tekrarla(ms, f) {
      const s = setInterval(() => !document.hidden && kaynak.durum === 'acik' && f(), ms);
      p.kapaninca(() => clearInterval(s));
    },
    /// İşi yapar. '' = oldu, yoksa neden olmadığı. [tazele] false: açık
    /// ekran yeniden sorulmaz (kayıt artık yok).
    async yap(a, ek, tazele = true) {
      try {
        const c = await kaynak.yap(a, ek);
        if (!c.ok) return c.msg || 'Olmadı';
        bildir(c.msg || 'Tamam');
        if (tazele) acik?.tazele?.();
        yokla();
        return '';
      } catch (e) {
        return e.message;
      }
    },
    async hemen(a, ek) {
      const hata = await p.yap(a, ek);
      if (hata) bildir(hata, true);
      return !hata;
    },
    /// Oyuncu listesi birkaç ekranda lazım: son geleni elde durur.
    liste: null,
    async oyuncular() {
      p.liste = (await kaynak.sor('players')).items;
      return p.liste;
    },
  };

  // ── CANLI ──────────────────────────────────────────────────────────
  async function yokla() {
    if (kaynak.durum !== 'acik') return;
    try {
      const v = await kaynak.sor('live', { watch: !izleniyor });
      if (v.events) {
        canli.olaylar = v.events;
        izleniyor = true;
      }
      canli.veri = v;
      yay();
    } catch { /* bağlantı koptuysa aşağıda yazıyor; bir sonrakinde gelir */ }
  }
  function yay() {
    const b = canli.veri?.pending, n = b ? b.player + b.bug : 0;
    document.title = n ? `(${n}) ${BASLIK}` : BASLIK;
    for (const r of kok.querySelectorAll('[data-bekleyen]')) {
      r.hidden = !n;
      r.textContent = n > 99 ? '99+' : n;
    }
    if (canli.veri) for (const f of canliDinleyen) f(canli);
  }
  kaynak.dinle('olay', (o) => {
    canli.olaylar?.unshift(o);
    if (canli.olaylar?.length > 150) canli.olaylar.pop();
    if (o.kind === 'report') bildir('Yeni şikayet geldi', false, 'bayrak');
    if (o.kind === 'report' || o.kind === 'bug') yokla();
    else yay();
  });
  document.addEventListener('visibilitychange', () => !document.hidden && yokla());

  // ── EKRAN ──────────────────────────────────────────────────────────
  const baslik = el('h1', { tabindex: -1 }), arac = el('div.dugmeler'), govde = el('div');

  function goster() {
    const yol = location.hash.slice(1) || 'ozet';
    const [, kimlik] = /^oyuncu-(\d+)$/.exec(yol) ?? [];
    const ad = kimlik ? 'oyuncular' : yol in EKRANLAR ? yol : 'ozet';
    // Oyuncudan listeye dönünce kaldığı yerde dursun.
    const donus = !kimlik && acik?.yol.startsWith('oyuncu-');
    if (acik) kaydirma.set(acik.yol, scrollY);
    for (const f of temizlik) f();
    temizlik = [];
    degistir(govde);
    degistir(arac);
    const ekran = EKRANLAR[ad];
    baslik.textContent = kimlik ? 'Oyuncu' : ekran.ad;
    acik = { yol, ...(kimlik ? oyuncu(p, +kimlik) : ekran.ciz(p)) };
    degistir(arac, acik.arac, el('button.dugme.ince.kucuk', { type: 'button', onclick: () => { acik.tazele?.(); yokla(); } }, simge('yenile'), 'Yenile'));
    degistir(govde, acik.govde);
    for (const a of kok.querySelectorAll('[data-yol]')) {
      if (a.dataset.yol === ad) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const daha = kok.querySelector('#daha');
    if (ALTTA.includes(ad)) daha?.removeAttribute('aria-current');
    else daha?.setAttribute('aria-current', 'page');
    acik.tazele?.();
    scrollTo(0, donus ? kaydirma.get(yol) ?? 0 : 0);
    yay();
  }
  addEventListener('hashchange', () => {
    if (kaynak.durum !== 'acik' && kaynak.durum !== 'kopuk') return;
    document.querySelector('dialog[open]')?.close();
    goster();
    baslik.focus({ preventScroll: true });
  });

  // ── ÇATI ───────────────────────────────────────────────────────────
  const bag = (yol, kisa) => el('a', { href: `#${yol}`, 'data-yol': yol }, simge(EKRANLAR[yol].simge),
    el('span', {}, kisa ? EKRANLAR[yol].kisa ?? EKRANLAR[yol].ad : EKRANLAR[yol].ad),
    yol === 'kutu' && el('span.rozet', { 'data-bekleyen': '', hidden: true, title: 'bakılmamış' }));
  const nokta = el('span.nokta'), durumYazi = el('span');
  const cik = () => el('button.dugme.kucuk', { type: 'button', onclick: () => kaynak.cikis() }, simge('cikis'), 'Çıkış yap');

  function daha() {
    const d = pencere({
      baslik: 'Daha fazla',
      icerik: el('nav.gez', { onclick: (e) => e.target.closest('a') && d.close() },
        Object.keys(EKRANLAR).filter((y) => !ALTTA.includes(y)).map((y) => bag(y)),
        !kaynak.deneme && el('button', { type: 'button', onclick: () => { d.close(); kaynak.cikis(); } }, simge('cikis'), 'Çıkış yap')),
    });
  }

  function cati() {
    degistir(kok,
      el('a.atla', { href: '#icerik', onclick: (e) => { e.preventDefault(); baslik.focus(); } }, 'İçeriğe geç'),
      el('div.iskelet', {},
        el('aside.yan', {},
          el('a.marka', { href: '#ozet' }, el('b', {}, '101 Dayama'), el('span', {}, 'Yönetim paneli')),
          el('nav.gez', { 'aria-label': 'Bölümler' }, Object.keys(EKRANLAR).map((y) => bag(y))),
          el('div.yan-alt', {}, el('div.baglanti', {}, nokta, durumYazi), !kaynak.deneme && el('div', {}, cik()))),
        el('main.ana', { id: 'icerik' }, el('header.ust', {}, baslik, arac), govde),
        el('nav.alt-gez', { 'aria-label': 'Bölümler' }, ALTTA.map((y) => bag(y, true)),
          el('button', { type: 'button', id: 'daha', onclick: daha }, simge('menu'), 'Daha'))));
    goster();
  }

  function durumDegisti(d) {
    clearInterval(yoklayici);
    izleniyor = false;
    if (d === 'giris') {
      canli.veri = canli.olaylar = p.liste = acik = null;
      document.title = BASLIK;
      return degistir(kok, giris(kaynak));
    }
    if (d === 'baglaniyor') {
      return degistir(kok, el('main.giris', {}, el('div.giris-kart', {}, el('h1', {}, '101 Dayama'),
        el('p', { role: 'status' }, 'Sunucuya bağlanıyor. Uyuyorsa uyanması bir dakikayı bulabilir.'), el('div.bekliyor'))));
    }
    nokta.className = `nokta ${d === 'acik' ? 'acik' : 'kopuk'}`;
    durumYazi.textContent = d === 'acik' ? `${kaynak.ad} bağlı` : 'Bağlantı koptu, deniyor';
    if (d !== 'acik') return bildir('Bağlantı koptu, yeniden bağlanıyor', true);
    if (!govde.isConnected) cati();
    else acik?.tazele?.();
    yokla();
    yoklayici = setInterval(() => !document.hidden && yokla(), YOKLAMA);
  }
  kaynak.dinle('durum', durumDegisti);
  durumDegisti(kaynak.durum);
  kaynak.basla?.();

  // "/" her yerden oyuncu aramaya götürür.
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select') || kaynak.durum !== 'acik') return;
    e.preventDefault();
    location.hash = '#oyuncular';
    setTimeout(() => document.getElementById('oyuncu-ara')?.focus(), 60);
  });
  return p;
}
