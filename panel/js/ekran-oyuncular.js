// OYUNCULAR: arama, süzgeç, sıralama. Liste birkaç yüz kişi olduğu için
// hepsi bir kerede gelir, ayıklama burada yapılır.
import { el, degistir, simge, say, yukle, secim, zaman, sade, tarih, bos, gunAnahtari } from './parca.js';
import { lig, avatar, isaretler, kazanma, cipYazisi } from './sozluk.js';

const SAYFA = 60;
const secili = { ara: '', suz: 'hepsi', sira: 'gorulme', kac: SAYFA };

const HAFTA = 7 * 864e5;
export const SUZGEC = {
  hepsi: ['Hepsi', () => true],
  oyunda: ['Oyunda', (o) => o.online],
  bugun: ['Bugün giren', (o) => o.lastSeen && gunAnahtari(o.lastSeen) === gunAnahtari(Date.now())],
  yeni: ['Yeni kaydolan', (o) => Date.now() - Date.parse(o.created) < HAFTA],
  uzak: ['Bir haftadır yok', (o) => o.lastSeen && Date.now() - Date.parse(o.lastSeen) > HAFTA],
  yasakli: ['Yasaklı', (o) => o.banned],
  sessiz: ['Susturulmuş', (o) => o.muted],
  notlu: ['Notlu', (o) => o.hasNote],
  yonetici: ['Yönetici', (o) => o.admin],
};
const an = (t) => (t ? Date.parse(t) : 0);
export const SIRA = {
  gorulme: ['Son giren önce', (a, b) => (b.online ?? 0) - (a.online ?? 0) || an(b.lastSeen) - an(a.lastSeen)],
  yeni: ['Son kaydolan önce', (a, b) => an(b.created) - an(a.created)],
  kupa: ['Kupası çok olan', (a, b) => b.kupa - a.kupa || b.xp - a.xp],
  seviye: ['Seviyesi yüksek olan', (a, b) => b.xp - a.xp],
  cip: ['Çipi çok olan', (a, b) => b.chips - a.chips],
  el: ['Çok oynayan', (a, b) => (b.counters?.el ?? 0) - (a.counters?.el ?? 0)],
  ad: ['Ada göre', (a, b) => a.username.localeCompare(b.username, 'tr')],
};

/// Arama: adın içinde geçen ya da "#12" gibi numara.
export function ayikla(liste, { ara, suz, sira }) {
  const s = sade(ara.trim()), no = /^#?(\d+)$/.exec(ara.trim())?.[1];
  return liste.filter((o) => SUZGEC[suz][1](o) && (!s || sade(o.username).includes(s) || (no && String(o.id) === no))).sort(SIRA[sira][1]);
}

export function oyuncular(p) {
  // Eski sunucu bunları bilmiyor: süzgeç ve sıralama hiç görünmesin.
  const yeniler = ['oyunda', 'bugun', 'uzak', 'sessiz', 'notlu'];
  const suzler = Object.keys(SUZGEC).filter((k) => p.yeni || !yeniler.includes(k));
  const siralar = Object.keys(SIRA).filter((k) => p.yeni || !['gorulme', 'el'].includes(k));
  if (!siralar.includes(secili.sira)) secili.sira = 'yeni';
  if (!suzler.includes(secili.suz)) secili.suz = 'hepsi';

  const suzYeri = el('div'), liste = el('div');
  const ara = el('input', {
    id: 'oyuncu-ara', type: 'search', placeholder: 'Oyuncu ara', 'aria-label': 'Oyuncu ara', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: secili.ara,
    title: 'Kısayol: /',
    oninput: () => { secili.ara = ara.value; secili.kac = SAYFA; ciz(); },
  });
  const sira = el('select', { id: 'oyuncu-sira', 'aria-label': 'Sıralama', onchange: () => { secili.sira = sira.value; ciz(); } },
    siralar.map((k) => el('option', { value: k, selected: k === secili.sira }, SIRA[k][0])));

  function suzgecler(l) {
    return secim('Süzgeç', suzler.map((k) => [k, el('span', {}, SUZGEC[k][0], ' ', el('span.sonuk.sayi', {}, k === 'hepsi' ? l.length : l.filter(SUZGEC[k][1]).length))]), secili.suz, (k) => {
      secili.suz = k;
      secili.kac = SAYFA;
      ciz();
    }, true);
  }
  function ciz() {
    const l = ayikla(p.liste ?? [], secili);
    degistir(liste, !l.length ? bos('ara', secili.ara ? `"${secili.ara}" diye biri yok.` : 'Bu süzgece uyan oyuncu yok.') : [
      tablo(p, l.slice(0, secili.kac)),
      el('div.dugmeler', { stil: { 'justify-content': 'center', 'align-items': 'center', 'margin-top': '12px' } },
        el('span.solgun.kucuk', {}, l.length > secili.kac ? `${say(l.length)} oyuncudan ${secili.kac} tanesi` : `${say(l.length)} oyuncu`),
        l.length > secili.kac && el('button.dugme.kucuk', { type: 'button', onclick: () => { secili.kac += 2 * SAYFA; ciz(); } }, 'Daha göster')),
    ]);
  }
  const hepsi = () => {
    degistir(suzYeri, suzgecler(p.liste));
    ciz();
  };
  const durum = el('div');
  const tazele = yukle(durum, () => p.oyuncular(), () => (hepsi(), null));
  if (p.liste) hepsi();
  return {
    govde: el('section.kart', {},
      el('div.arac', {}, el('div.ara', {}, simge('ara'), ara), sira), el('div.arac', {}, suzYeri), liste, durum),
    tazele: () => (p.liste ? p.oyuncular().then(hepsi, () => {}) : tazele()),
  };
}

function tablo(p, l) {
  const bugunku = p.yeni;
  return el('table.tablo', {},
    el('thead', {}, el('tr', {},
      el('th', { scope: 'col' }, 'Oyuncu'), bugunku && el('th.genis', { scope: 'col' }, 'Son giriş'), el('th.genis', { scope: 'col' }, 'Lig'),
      el('th.sag', { scope: 'col' }, 'Kupa'), el('th.sag.genis', { scope: 'col' }, 'Seviye'), el('th.sag', { scope: 'col' }, 'Çip'),
      bugunku && el('th.sag.cok-genis', { scope: 'col' }, 'Oynadığı el'), el('th.sag.cok-genis', { scope: 'col' }, 'Kayıt'))),
    el('tbody', { onclick: (e) => !e.target.closest('a') && !getSelection().toString() && e.target.closest('tr')?.querySelector('a')?.click() }, l.map((o) => el('tr', { 'data-git': o.id },
      el('td', { stil: { 'max-width': '46vw' } }, el('div.kisi', {}, avatar(o.username, { acik: o.online }),
        el('div', {}, el('a.tek', { href: `#oyuncu-${o.id}`, stil: { display: 'block' } }, o.username),
          el('span.kucuk.solgun.dar', {}, bugunku ? (o.online ? !o.room && 'şu an oyunda' : ['giriş: ', zaman(o.lastSeen)]) : ['kayıt: ', tarih(o.created)]),
          el('div.etiketler', {}, isaretler(o), o.room && el('a.etiket.iyi', { href: '#masalar' }, `masada ${o.room}`))))),
      bugunku && el('td.genis', {}, o.online ? el('span.iyi', {}, 'şu an oyunda') : zaman(o.lastSeen)),
      el('td.genis', {}, lig(o.kupa)), el('td.sag', {}, say(o.kupa)), el('td.sag.genis', {}, o.level), el('td.sag', {}, cipYazisi(o.chips)),
      bugunku && el('td.sag.cok-genis', {}, el('span', { title: kazanma(o.counters.elKazan, o.counters.el) }, say(o.counters.el ?? 0))),
      el('td.sag.cok-genis', {}, tarih(o.created))))));
}
