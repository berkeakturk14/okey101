// GRAFİKLER. Kural: en çok iki seri, tek eksen, her grafiğin tablosu var,
// yazı hiç seri renginde değil. Renkler panel.css'te (kart zemininde ölçüldü).
import { el, svg, degistir, say, kisa, yuzde, gunAdi, gunUzun, kart } from './parca.js';

const RENK = ['var(--seri-1)', 'var(--seri-2)'];

// ── İPUCU ────────────────────────────────────────────────────────────
let kutu, sayac;
export function ipucu(x, y, ...icerik) {
  if (!kutu) document.body.append((kutu = el('div', { id: 'ipucu' })));
  clearTimeout(sayac);
  kutu.hidden = false;
  degistir(kutu, ...icerik);
  const { width: g, height: b } = kutu.getBoundingClientRect();
  const sol = x + 14 + g > innerWidth - 8 ? x - 14 - g : x + 14;
  const ust = y - b - 12 < 8 ? y + 18 : y - b - 12;
  kutu.style.left = `${Math.max(8, Math.min(sol, innerWidth - g - 8))}px`;
  kutu.style.top = `${Math.max(8, ust)}px`;
}
export function ipucuKapat(gecikme = 0) {
  clearTimeout(sayac);
  sayac = setTimeout(() => kutu && (kutu.hidden = true), gecikme);
}
/// Dokununca parmak kalkar kalkmaz kaybolmasın.
function ipucuBagla(oge, goster, birak) {
  let bekleyen;
  const git = (e) => {
    clearTimeout(bekleyen);
    goster(e);
  };
  oge.addEventListener('pointermove', git);
  oge.addEventListener('pointerdown', git);
  oge.addEventListener('pointerleave', (e) => {
    const g = e.pointerType === 'mouse' ? 0 : 2500;
    ipucuKapat(g);
    bekleyen = setTimeout(() => birak?.(), g);
  });
}

/// Çizimi GERÇEK pikselle yapar: kutu değişince yeniden çizilir, yazı
/// ne büyür ne küçülür.
function boyutlu(yukseklik, ciz, ozellik) {
  const s = svg('svg', { height: yukseklik, ...ozellik });
  let eski = 0;
  new ResizeObserver(([o]) => {
    const g = Math.round(o.contentRect.width);
    if (!g || g === eski) return;
    eski = g;
    s.setAttribute('viewBox', `0 0 ${g} ${yukseklik}`);
    ciz(s, g, yukseklik);
  }).observe(s);
  return s;
}

/// 0'dan başlayan, yuvarlak adımlı eksen.
function eksen(enCok) {
  const kaba = Math.max(enCok, 1) / 3;
  const us = 10 ** Math.floor(Math.log10(kaba));
  const adim = Math.max(1, [1, 2, 5, 10].find((k) => k * us >= kaba) * us);
  const n = Math.ceil(Math.max(enCok, 1) / adim);
  return Array.from({ length: n + 1 }, (_, i) => i * adim);
}

/// Üstü yuvarlak, tabanı düz kolon.
const kolon = (x, y, g, b, r) => {
  const k = Math.min(r, g / 2, b);
  return `M${x} ${y + b}V${y + k}Q${x} ${y} ${x + k} ${y}H${x + g - k}Q${x + g} ${y} ${x + g} ${y + k}V${y + b}Z`;
};

const gosterge = (seriler) => seriler.length > 1 &&
  el('div.gosterge', {}, seriler.map((s, i) => el('span', {}, el('i', { stil: { background: RENK[i] } }), s.ad)));

// ── GÜN GÜN KOLONLAR ─────────────────────────────────────────────────
/// [seriler]: [{ad, veri}]. [yigin]: üst üste (toplamı anlamlıysa), yoksa yan
/// yana. [kacinci]: ilk serinin rengi (renk serinin kendisine ait, sırasına
/// değil).
export function kolonlar({ ad, gunler, seriler, yigin = false }) {
  const toplam = gunler.map((_, i) => seriler.reduce((t, s) => t + s.veri[i], 0));
  const enCok = Math.max(...(yigin ? toplam : seriler.flatMap((s) => s.veri)), 0);
  const izler = eksen(enCok);
  let secili = -1, olcu;

  const s = boyutlu(216, (kok, G, Y) => {
    const sol = 8 + Math.max(...izler.map((v) => kisa(v).length)) * 7.4;
    const alt = Y - 26, ust = 12, dilim = (G - sol - 2) / gunler.length;
    const tepe = izler.at(-1), yer = (v) => alt - ((alt - ust) * v) / tepe;
    olcu = { sol, dilim };
    const g = Math.max(1.5, Math.min(24, dilim * (yigin || seriler.length === 1 ? 0.66 : 0.38)));
    const parcalar = [svg('rect.serit', { class: 'serit', x: sol, y: ust, width: dilim, height: alt - ust, visibility: 'hidden' })];
    for (const v of izler) {
      parcalar.push(svg('line', { class: v ? 'ize' : 'taban', x1: sol, x2: G, y1: yer(v) + 0.5, y2: yer(v) + 0.5 }),
        svg('text', { x: sol - 8, y: yer(v) + 4, 'text-anchor': 'end' }, kisa(v)));
    }
    gunler.forEach((_, i) => {
      const orta = sol + dilim * (i + 0.5);
      if (yigin) {
        let y = alt;
        const dolu = seriler.map((x, j) => [x.veri[i], j]).filter(([v]) => v > 0);
        dolu.forEach(([v, j], k) => {
          const b = Math.max(1.5, alt - yer(v)), bosluk = k && b > 5 ? 2 : 0;
          y -= b;
          parcalar.push(svg('path', { d: kolon(orta - g / 2, y, g, b - bosluk, k === dolu.length - 1 ? 4 : 0), fill: RENK[j] }));
        });
      } else {
        const bas = orta - (seriler.length * g + (seriler.length - 1) * 2) / 2;
        seriler.forEach((x, j) => {
          const v = x.veri[i];
          if (v > 0) parcalar.push(svg('path', { d: kolon(bas + j * (g + 2), Math.min(yer(v), alt - 1.5), g, Math.max(1.5, alt - yer(v)), 4), fill: RENK[j] }));
        });
      }
    });
    // Gün yazıları birbirine girmesin; bugün hep yazılır.
    const atla = Math.max(1, Math.ceil(54 / dilim)), son = gunler.length - 1;
    for (let i = son; i >= 0; i -= atla) {
      const x = sol + dilim * (i + 0.5);
      const uc = x > G - 24 ? 'end' : x < sol + 18 ? 'start' : 'middle';
      parcalar.push(svg('text', { x: uc === 'end' ? G : uc === 'start' ? sol : x, y: Y - 7, 'text-anchor': uc }, i === son ? 'bugün' : gunAdi(gunler[i])));
    }
    degistir(kok, ...parcalar);
    if (secili >= 0) sec(secili);
  }, { class: 'grafik', role: 'img', tabindex: 0, 'aria-label': `${ad}. En yüksek ${say(enCok)}, bugün ${seriler.map((x) => `${x.ad} ${say(x.veri.at(-1))}`).join(', ')}. Sayılar tabloda.` });

  function sec(i) {
    secili = i;
    const r = s.querySelector('.serit');
    if (!r) return;
    r.setAttribute('visibility', i < 0 ? 'hidden' : 'visible');
    if (i >= 0) r.setAttribute('x', olcu.sol + olcu.dilim * i);
  }
  const yaz = (i) => [
    el('div.solgun.kucuk', {}, gunUzun(gunler[i])),
    ...seriler.map((x, j) => el('div.satir', {}, el('i', { stil: { background: RENK[j] } }), el('b', {}, say(x.veri[i])), el('span', {}, x.ad))),
    yigin && seriler.length > 1 && el('div.satir', {}, el('i'), el('b', {}, say(toplam[i])), el('span', {}, 'toplam')),
  ];
  ipucuBagla(s, (e) => {
    const k = s.getBoundingClientRect();
    const i = Math.max(0, Math.min(gunler.length - 1, Math.floor((e.clientX - k.left - olcu.sol) / olcu.dilim)));
    sec(i);
    ipucu(e.clientX, e.clientY, yaz(i));
  }, () => sec(-1));
  const klavye = (i) => {
    const k = s.getBoundingClientRect();
    sec(i);
    ipucu(k.left + olcu.sol + olcu.dilim * (i + 0.5), k.top + 60, yaz(i));
  };
  s.addEventListener('focus', () => s.matches(':focus-visible') && olcu && klavye(gunler.length - 1));
  s.addEventListener('blur', () => { sec(-1); ipucuKapat(); });
  s.addEventListener('keydown', (e) => {
    const yon = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!yon || !olcu) return;
    e.preventDefault();
    klavye(Math.max(0, Math.min(gunler.length - 1, (secili < 0 ? gunler.length - 1 : secili) + yon)));
  });
  return {
    oge: el('div', {}, gosterge(seriler), s),
    tablo: () => tablo(['Gün', ...seriler.map((x) => x.ad)], gunler.map((d, i) => [gunAdi(d), ...seriler.map((x) => say(x.veri[i]))]).reverse()),
  };
}

// ── YATAY ÇUBUKLAR ───────────────────────────────────────────────────
/// [satirlar]: [{ad (yazı ya da öğe), deger, not}]
export function cubuklar(satirlar, { bicim = say, seri = 0 } = {}) {
  const enCok = Math.max(1, ...satirlar.map((x) => x.deger));
  return el('div.cubuklar', {}, satirlar.map((x) => el('div.cubuk', {},
    el('div.tek', {}, x.ad),
    el('div.kanal', {}, x.deger > 0 && el('div.dolu', { stil: { width: `${(100 * x.deger) / enCok}%`, background: RENK[seri] } })),
    el('span.deger', {}, bicim(x.deger), x.not && el('span.solgun.kucuk', {}, ` ${x.not}`)))));
}

// ── ÖLÇER ────────────────────────────────────────────────────────────
export function olcer(ad, pay, payda, not) {
  const o = payda ? pay / payda : 0;
  return el('div.olcer', {},
    el('div.ust-satir', {}, el('span', {}, ad), el('b', {}, yuzde(pay, payda))),
    el('div.kanal', { role: 'img', 'aria-label': `${ad}: ${yuzde(pay, payda)}` }, el('i', { stil: { width: `${100 * o}%` } })),
    el('p.kucuk.solgun', {}, not));
}

// ── KIVILCIM (küçük gidiş çizgisi) ───────────────────────────────────
export function kivilcim(veri) {
  const enCok = Math.max(1, ...veri);
  return boyutlu(34, (kok, G, Y) => {
    const x = (i) => 3 + ((G - 9) * i) / Math.max(1, veri.length - 1), y = (v) => Y - 5 - ((Y - 11) * v) / enCok;
    const yol = veri.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    degistir(kok,
      svg('path', { d: `${yol}L${x(veri.length - 1)} ${Y - 4}L3 ${Y - 4}Z`, fill: RENK[0], opacity: 0.14 }),
      svg('path', { d: yol, fill: 'none', stroke: RENK[0], 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
      svg('circle', { cx: x(veri.length - 1), cy: y(veri.at(-1)), r: 4, fill: RENK[0], stroke: 'var(--kart)', 'stroke-width': 2 }));
  }, { width: '100%', 'aria-hidden': 'true' });
}

// ── ISI HARİTASI: haftanın günü x saat ───────────────────────────────
const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const kademe = (v, enCok) => (v ? Math.max(1, Math.ceil((5 * v) / enCok)) : 0);

export function isiHaritasi(veri, birim) {
  const enCok = Math.max(1, ...veri.flat());
  const h = el('div.harita', { role: 'img', 'aria-label': 'Haftanın hangi günü, hangi saat kalabalık. Sayılar tabloda.' });
  h.append(el('span'));
  for (let s = 0; s < 24; s += 3) h.append(el('span.saat', {}, String(s).padStart(2, '0')));
  veri.forEach((satir, g) => {
    h.append(el('span.gun', {}, GUNLER[g]));
    satir.forEach((v, s) => h.append(el('i.goz', { 'data-g': g, 'data-s': s, stil: { background: `var(--s${kademe(v, enCok)})` } })));
  });
  ipucuBagla(h, (e) => {
    const { g, s } = e.target.dataset ?? {};
    if (g == null) return ipucuKapat();
    const iki = (n) => String(n % 24).padStart(2, '0');
    ipucu(e.clientX, e.clientY, el('div.solgun.kucuk', {}, `${GUNLER[g]} ${iki(+s)}.00–${iki(+s + 1)}.00`), el('b', {}, say(veri[g][s])), ` ${birim}`);
  });
  return {
    oge: el('div', {}, h, el('div.olcek', {}, 'az', [0, 1, 2, 3, 4, 5].map((k) => el('i', { stil: { background: `var(--s${k})` } })), 'çok')),
    tablo: () => tablo(['Saat', ...GUNLER], Array.from({ length: 24 }, (_, s) => [`${String(s).padStart(2, '0')}.00`, ...veri.map((x) => say(x[s]))])),
  };
}

// ── TAKVİM ŞERİDİ (bir oyuncunun son günleri) ────────────────────────
export function takvim(gunler, sayilar, yazi) {
  const enCok = Math.max(1, ...gunler.map((d) => sayilar.get(d)?.hands ?? 0));
  const ilk = (new Date(`${gunler[0]}T12:00:00Z`).getUTCDay() + 6) % 7;
  const t = el('div.takvim', { role: 'img', 'aria-label': 'Son günlerde kaç el oynadı' },
    ['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map((g) => el('span', {}, g)),
    Array.from({ length: ilk }, () => el('i.yok')),
    gunler.map((d) => {
      const x = sayilar.get(d);
      return el('i', { 'data-gun': d, stil: { background: `var(--s${x ? Math.max(1, kademe(x.hands, enCok)) : 0})` } });
    }));
  ipucuBagla(t, (e) => {
    const d = e.target.dataset?.gun;
    if (!d) return ipucuKapat();
    ipucu(e.clientX, e.clientY, el('div.solgun.kucuk', {}, gunUzun(d)), yazi(sayilar.get(d)));
  });
  return t;
}

// ── TABLO VE KART ────────────────────────────────────────────────────
export const tablo = (basliklar, satirlar) => el('div.tasma', {},
  el('table.tablo', {},
    el('thead', {}, el('tr', {}, basliklar.map((b, i) => el(i ? 'th.sag' : 'th', { scope: 'col' }, b)))),
    el('tbody', {}, satirlar.map((r) => el('tr', {}, r.map((h, i) => el(i ? 'td.sag' : 'td', {}, h)))))));

/// Grafik kartı: sağ üstteki düğme grafikle tablosu arasında geçer.
export function grafikKarti(baslik, alt, grafik, sinif, not) {
  const yer = el('div', {}, grafik.oge);
  let tabloda = false;
  const dugme = el('button.dugme.ince.kucuk', {
    type: 'button',
    onclick: () => {
      tabloda = !tabloda;
      dugme.textContent = tabloda ? 'Grafik' : 'Tablo';
      degistir(yer, tabloda ? el('div.akis.kaydir', {}, grafik.tablo()) : grafik.oge);
    },
  }, 'Tablo');
  return kart(baslik, { sinif, alt, arac: dugme }, yer, not && el('p.kucuk.solgun', { stil: { 'margin-top': '10px' } }, not));
}
