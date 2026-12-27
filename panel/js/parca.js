// ORTAK PARÇALAR: öğe kurma, sayı ve zaman yazımı, pencere, bildirim.

/// Öğe kurar: el('div.kart', {id: 'x', onclick: f}, 'metin', baskaOge).
/// Metinler hep METİN olarak girer: oyuncunun yazdığı şey sayfada kod olamaz.
export function el(ad, ozellik, ...cocuk) {
  const [etiket, ...siniflar] = ad.split('.');
  const e = document.createElement(etiket || 'div');
  if (siniflar.length) e.className = siniflar.join(' ');
  donat(e, ozellik);
  ekle(e, cocuk);
  return e;
}

export function svg(ad, ozellik, ...cocuk) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', ad);
  donat(e, ozellik);
  ekle(e, cocuk);
  return e;
}

function donat(e, ozellik) {
  for (const [k, v] of Object.entries(ozellik ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'stil') for (const [a, d] of Object.entries(v)) e.style.setProperty(a, d);
    else e.setAttribute(k, v === true ? '' : v);
  }
}

function ekle(e, cocuk) {
  e.append(...cocuk.flat(9).filter((x) => x != null && x !== false && x !== '').map((x) => (x instanceof Node ? x : String(x))));
}

export function degistir(e, ...cocuk) {
  e.replaceChildren();
  ekle(e, cocuk);
  return e;
}

// ── SİMGELER (oyunun kendi yazı tipi, lib/ui/simge_yazisi.dart) ──────
const SIMGE = {
  kisi: 0xe044, kisiler: 0xe042, masa: 0xe05f, kupa: 0xe022, bayrak: 0xe029,
  cip: 0xe03f, zil: 0xe06e, liste: 0xe04a, ayar: 0xe056, menu: 0xe03d,
  yukselis: 0xe064, ara: 0xe051, geri: 0xe005, ileri: 0xe006, sag: 0xe017,
  kapat: 0xe019, yenile: 0xe04b, tamam: 0xe015, tik: 0xe014, hata: 0xe024,
  bilgi: 0xe030, bocek: 0xe00d, magaza: 0xe05d, robot: 0xe059, saat: 0xe04f,
  kilit: 0xe038, anahtar: 0xe06a, cikis: 0xe03a, sil: 0xe020, yasak: 0xe00b,
  sessiz: 0xe068, sesli: 0xe069, hediye: 0xe010, sohbet: 0xe013, eposta: 0xe03b,
  yeni: 0xe045, oyna: 0xe049, kopya: 0xe01e, simsek: 0xe00c, yildiz: 0xe05c,
  madalya: 0xe03e, takvim: 0xe00e, arti: 0xe002, telefon: 0xe047, kalkan: 0xe057,
  bulut: 0xe01b, kopuk: 0xe06c, gonder: 0xe052, tekrar: 0xe04e, temizle: 0xe018,
  cikar: 0xe046, tac: 0xe06d,
};

export const simge = (ad) =>
  el('span.sim', { 'aria-hidden': 'true' }, String.fromCodePoint(SIMGE[ad] ?? 0xe030));

// ── SAYI VE ZAMAN (Türkiye saati) ────────────────────────────────────
const bicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
export const say = (n) => (n == null ? '—' : bicim.format(n));

/// Dar yere sığan sayı: 1.250.000 → "1,25 Mn", 48.300 → "48,3 bin".
export function kisa(n) {
  if (n == null) return '—';
  const m = Math.abs(n);
  const b = (x, ad) => `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: x < 10 ? 2 : 1 }).format((Math.sign(n) * x))} ${ad}`;
  if (m >= 1e9) return b(m / 1e9, 'Mr');
  if (m >= 1e6) return b(m / 1e6, 'Mn');
  if (m >= 1e4) return b(m / 1e3, 'bin');
  return bicim.format(n);
}
export const isaretli = (n) => (n > 0 ? `+${say(n)}` : n < 0 ? `−${say(-n)}` : '0');
export const yuzde = (pay, payda) => (payda ? `%${Math.round((100 * pay) / payda)}` : '—');

const TR = 'Europe/Istanbul';
const dtf = (o) => new Intl.DateTimeFormat('tr-TR', { timeZone: TR, ...o });
const saatB = dtf({ hour: '2-digit', minute: '2-digit' });
const gunB = dtf({ day: 'numeric', month: 'short' });
const gunYilB = dtf({ day: 'numeric', month: 'short', year: 'numeric' });
const tamB = dtf({ day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const anahtarB = new Intl.DateTimeFormat('en-CA', { timeZone: TR, year: 'numeric', month: '2-digit', day: '2-digit' });
const haftaB = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const ayB = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'short' });

/// '2026-12-27' (Türkiye günü).
export const gunAnahtari = (t) => anahtarB.format(new Date(t));
export const gunAdi = (anahtar) => ayB.format(new Date(`${anahtar}T12:00:00Z`));
export const gunUzun = (anahtar) => haftaB.format(new Date(`${anahtar}T12:00:00Z`));
export const tarih = (t) => (t ? gunYilB.format(new Date(t)) : '—');
export const tamTarih = (t) => (t ? tamB.format(new Date(t)) : '—');

export function once(t, simdi = Date.now()) {
  if (!t) return '—';
  const an = new Date(t);
  const sn = (simdi - an) / 1000;
  if (sn < 45) return 'şimdi';
  if (sn < 3600) return `${Math.max(1, Math.round(sn / 60))} dk önce`;
  const bugun = gunAnahtari(simdi);
  if (gunAnahtari(an) === bugun) return sn < 6 * 3600 ? `${Math.round(sn / 3600)} sa önce` : `bugün ${saatB.format(an)}`;
  if (gunAnahtari(an) === gunAnahtari(simdi - 864e5)) return `dün ${saatB.format(an)}`;
  if (sn < 7 * 86400) return `${Math.round(sn / 86400)} gün önce`;
  return (sn > 300 * 86400 ? gunYilB : gunB).format(an);
}

/// Kendi kendine tazelenmeyen zaman yazısı; üstüne gelince tam tarih.
export const zaman = (t) => el('time', { datetime: t, title: tamTarih(t) }, once(t));

export function sure(ms) {
  const dk = Math.floor(ms / 60000);
  if (dk < 1) return '1 dakikadan az';
  if (dk < 60) return `${dk} dk`;
  const s = Math.floor(dk / 60);
  if (s < 24) return dk % 60 ? `${s} sa ${dk % 60} dk` : `${s} sa`;
  const g = Math.floor(s / 24);
  return s % 24 ? `${g} gün ${s % 24} sa` : `${g} gün`;
}

export function boyut(b) {
  if (b == null) return '—';
  if (b >= 1048576) return `${bicim.format(b / 1048576)} MB`;
  return `${bicim.format(b / 1024)} KB`;
}

/// Türkçe arama: büyük/küçük harf ve İ/ı farkı aranırken takılmasın.
export const sade = (s) => String(s ?? '').toLocaleLowerCase('tr-TR').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '');

// ── BİLDİRİM ─────────────────────────────────────────────────────────
export function bildir(metin, kotu = false, im = kotu ? 'hata' : 'tamam') {
  let kutu = document.getElementById('bildirim');
  if (!kutu) document.body.append((kutu = el('div', { id: 'bildirim', role: 'status' })));
  const p = el(kotu ? 'p.kotu' : 'p', {}, simge(im), metin);
  kutu.append(p);
  setTimeout(() => p.remove(), kotu ? 7000 : 4200);
}

// ── PENCERE ──────────────────────────────────────────────────────────
/// Form penceresi. [gonder] bir söz döner; metin dönerse hata olarak yazılır,
/// yoksa pencere kapanır.
export function pencere({ baslik, icerik, dugme, tehlike, gonder }) {
  const hata = el('p.hata', { role: 'alert', hidden: true });
  const onay = dugme && el(`button.dugme.${tehlike ? 'tehlike' : 'altin'}`, { type: 'submit' }, dugme);
  // Dokunmatikte klavye kendiliğinden açılıp seçenekleri örtmesin.
  const parmak = matchMedia('(pointer: coarse)').matches;
  const d = el('dialog', { 'aria-label': baslik, tabindex: -1, autofocus: parmak },
    el('form', { method: 'dialog', novalidate: true, onsubmit: yolla },
      el('h2', {}, baslik), icerik, hata,
      el('div.dugmeler', {}, el('button.dugme.ince', { type: 'button', onclick: () => d.close() }, dugme ? 'Vazgeç' : 'Kapat'), onay)));
  let suruyor = false;
  async function yolla(e) {
    e.preventDefault();
    if (suruyor) return;
    suruyor = true;
    onay.disabled = true;
    hata.hidden = true;
    let sonuc;
    try {
      sonuc = await gonder();
    } catch (x) {
      sonuc = x.message;
    }
    suruyor = false;
    onay.disabled = false;
    if (!sonuc) return d.close();
    hata.textContent = sonuc;
    hata.hidden = false;
  }
  d.addEventListener('click', (e) => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  if (!parmak) d.querySelector('input, textarea, select')?.focus();
  return d;
}

/// Yan yana seçenekler. [secenekler]: [[değer, yazı], …]
export function secim(ad, secenekler, secili, degisti, kaydir = false) {
  const kutu = el(kaydir ? 'div.secim.kaydir' : 'div.secim', { role: 'group', 'aria-label': ad });
  for (const [deger, yazi] of secenekler) {
    kutu.append(el('button', {
      type: 'button',
      'aria-pressed': String(deger === secili),
      onclick: (e) => {
        for (const b of kutu.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        degisti(deger);
      },
    }, yazi));
  }
  return kutu;
}

export const alan = (ad, girdi) => el('label.alan', {}, el('span', {}, ad), girdi);
/// Düğmeli seçim için: <label> olsa yazıya basmak ilk düğmeye basardı.
export const grup = (ad, oge) => el('div.alan', {}, el('span', {}, ad), oge);

export const bos = (simgeAdi, metin) => el('div.bos', {}, simge(simgeAdi), metin);

/// Kart: başlık + sağda araçlar + içerik.
export function kart(baslik, { sinif = '', alt, arac } = {}, ...icerik) {
  return el(`section.kart${sinif && `.${sinif}`}`, {},
    el('header', {}, el('h2', {}, baslik, alt && el('small', {}, alt)), arac), ...icerik);
}

export async function kopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    bildir('Kopyalandı');
  } catch {
    bildir('Kopyalanamadı', true);
  }
}

// ── YÜKLEME ──────────────────────────────────────────────────────────
/// Bugünkü sunucuda karşılığı olmayan bölüm.
export class EskiSunucu extends Error {
  constructor() {
    super('Bu bölüm sunucu güncellenince açılacak');
  }
}

export const kilitli = (metin) => el('div.kilit', {}, simge('kilit'), el('b', {}, 'Sunucu güncellenince açılacak'), metin);

/// Yeri doldurur: önce iskelet, sonra içerik. Yeniden çağrılınca eskisi
/// soluklaşıp yerinde bekler. Dönen işlev: tazele.
export function yukle(yer, getir, ciz) {
  let no = 0;
  return async function tazele() {
    const bu = ++no;
    if (yer.childElementCount) yer.classList.add('eskiyor');
    else yer.append(el('div.bekliyor', { role: 'status', 'aria-label': 'Yükleniyor' }));
    let icerik;
    try {
      icerik = ciz(await getir());
    } catch (e) {
      if (!(e instanceof EskiSunucu)) console.error(e);
      icerik = e instanceof EskiSunucu ? kilitli() : el('div.bos', {}, simge('hata'), e.message,
        el('div.dugmeler', { stil: { 'justify-content': 'center', 'margin-top': '12px' } }, el('button.dugme.kucuk', { type: 'button', onclick: tazele }, 'Tekrar dene')));
    }
    if (bu !== no) return;
    yer.classList.remove('eskiyor');
    degistir(yer, icerik);
  };
}

/// Uzun liste: [getir](once) eskiye doğru sayfa sayfa; [satir] bir kaydı çizer.
export function akanListe({ kutu, getir, satir, bosu, sayfa }) {
  const alt = el('div.dugmeler', { stil: { 'justify-content': 'center', 'margin-top': '12px' } });
  const yer = el('div', {}, kutu, alt);
  let son = null, no = 0;
  async function ekle_() {
    const bu = no;
    degistir(alt, el('span.solgun', {}, 'Yükleniyor…'));
    try {
      const items = await getir(son);
      if (bu !== no) return;
      if (son == null) degistir(kutu);
      kutu.classList.remove('eskiyor');
      kutu.append(...items.map(satir));
      son = items.at(-1)?.id ?? son;
      degistir(alt, !kutu.childElementCount ? bosu : items.length >= sayfa && el('button.dugme.kucuk', { type: 'button', onclick: ekle_ }, 'Daha eskiler'));
    } catch (e) {
      if (bu !== no) return;
      degistir(alt, e instanceof EskiSunucu ? kilitli() : [el('span.kotu', {}, e.message), el('button.dugme.kucuk', { type: 'button', onclick: ekle_ }, 'Tekrar dene')]);
    }
  }
  return {
    yer,
    tazele: () => {
      no++;
      son = null;
      kutu.classList.add('eskiyor');
      return ekle_();
    },
  };
}
