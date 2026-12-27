// ÖZET: şu an ne oluyor, oyun nereye gidiyor.
import { el, degistir, simge, say, kisa, isaretli, yukle, kart, secim, zaman, bos, kilitli, gunAnahtari, tarih } from './parca.js';
import { kolonlar, cubuklar, olcer, kivilcim, isiHaritasi, grafikKarti } from './cizim.js';
import { LIGLER, GIRIS, lig, ligNo, olay, kisiBagi, kazanma } from './sozluk.js';

let gun = 7; // sayfa açık kaldıkça son seçim

export function ozet(p) {
  return p.yeni ? yeniOzet(p) : eskiOzet(p);
}

export const donemSecimi = (degisti) => secim('Dönem', [[7, '7 gün'], [30, '30 gün'], [90, '90 gün']], gun, (d) => {
  gun = d;
  degisti();
});
export const donem = () => gun;

// ── ŞU AN ────────────────────────────────────────────────────────────
function istaka(n, ad, alt) {
  return el('div.istaka-ust', {},
    el('div.istaka', { role: 'img', 'aria-label': `${n} ${ad}` }, [...String(n)].map((r) => el('span.tas', { 'aria-hidden': 'true' }, r))),
    el('div.istaka-yazi', {}, el('b', {}, ad), el('span.solgun', {}, alt)));
}

export function beklemeSeridi(b) {
  const parca = [b?.player && `${b.player} şikayet`, b?.bug && `${b.bug} hata bildirimi`].filter(Boolean);
  return parca.length > 0 && el('div.uyari-seridi', {}, simge('bayrak'), el('p', {}, `${parca.join(' ve ')} bekliyor`),
    el('a.dugme.kucuk', { href: '#kutu' }, 'Kutuyu aç'));
}

function simdi(v, olaylar) {
  const n = v.online.length + v.guests;
  const sonGelen = olaylar?.find((o) => o.kind === 'login' || o.kind === 'register');
  const masada = new Map();
  for (const o of v.online) masada.set(o.room ?? '', [...(masada.get(o.room ?? '') ?? []), o]);
  const siralar = [...masada].sort(([a], [b]) => !a - !b || a.localeCompare(b));
  return [
    istaka(n, 'kişi şu an oyunda', [`${v.tables} masa açık, ${v.running} maç sürüyor`, v.guests > 0 && `, ${v.guests} kişi girişsiz`].filter(Boolean).join('')),
    v.online.length ? el('dl.kimler', {}, siralar.map(([kod, l]) => [
      el('dt', {}, kod ? el('a.hap-kod', { href: '#masalar' }, kod) : 'Menüde'),
      el('dd', {}, l.slice(0, 24).map((o) => el('a.hap', { href: `#oyuncu-${o.id}` }, el('span.tek', {}, o.name ?? `#${o.id}`))),
        l.length > 24 && el('a.hap', { href: '#oyuncular' }, `${l.length - 24} kişi daha`))]))
      : el('p.solgun', { stil: { 'margin-top': '14px' } }, sonGelen ? ['Son gelen: ', kisiBagi(sonGelen.id, sonGelen.name), ', ', zaman(sonGelen.at)] : 'Şu an kimse yok.'),
  ];
}

function akis(olaylar) {
  if (!olaylar?.length) return bos('saat', 'Sunucu açıldığından beri bir şey olmadı.');
  return el('ol.akis.kaydir', { tabindex: 0, 'aria-label': 'Son olanlar' }, olaylar.slice(0, 60).map((o) => {
    const { simge: s, sinif, metin } = olay(o, kisiBagi);
    return el(`li${sinif ? `.${sinif}` : ''}`, {}, el('span.im', {}, simge(s)), el('p', {}, metin), zaman(o.at));
  }));
}

// ── ÖLÇÜLER ──────────────────────────────────────────────────────────
export function olcu(ad, deger, { onceki, veri, not, yazi } = {}) {
  const fark = onceki == null ? null : deger - onceki;
  return el('div.kart.k3.olcu', {},
    el('span.ad', {}, ad), el('span.deger', { title: say(deger) }, yazi ?? kisa(deger)),
    el('span.fark', {}, fark == null ? not : [el(fark > 0 ? 'b.iyi' : fark < 0 ? 'b.kotu' : 'b', {}, fark ? isaretli(fark) : 'aynı'), ` önceki ${gun} güne göre`]),
    veri && kivilcim(veri));
}

function yeniOzet(p) {
  const serit = el('div'), hero = el('div'), olanlar = el('div'), gidis = el('div'), alt = el('div');
  p.canliDinle(({ veri, olaylar }) => {
    degistir(serit, beklemeSeridi(veri.pending));
    degistir(hero, simdi(veri, olaylar));
    // Okunurken liste başa atlamasın.
    const eski = olanlar.querySelector('.akis')?.scrollTop ?? 0;
    degistir(olanlar, akis(olaylar));
    const yeni = olanlar.querySelector('.akis');
    if (yeni) yeni.scrollTop = eski;
  });
  const donemliTazele = yukle(gidis, () => p.sor('overview', { days: gun }), (v) => gidisat(v));
  const altTazele = yukle(alt, () => p.oyuncular(), (l) => el('div.izgara', {}, ligKarti(l), enCokOynayan(l)));
  return {
    govde: el('div', {}, serit,
      el('div.izgara', {}, kart('Şu an', { sinif: 'k7' }, hero), kart('Son olanlar', { sinif: 'k5' }, olanlar)),
      el('div.arac', { stil: { margin: '20px 0 14px' } }, donemSecimi(() => donemliTazele())),
      gidis, el('div', { stil: { height: '14px' } }), alt),
    tazele: () => Promise.all([donemliTazele(), altTazele()]),
  };
}

function gidisat(v) {
  const eski = v.active.map((n, i) => Math.max(0, n - v.newPlayers[i]));
  // Maç ve el kaydı sunucu güncellenince başladı: öncesiyle kıyas yanlış olur.
  const basi = v.matchesSince && gunAnahtari(v.matchesSince);
  const oncesiVar = basi && basi <= gunAnahtari(Date.parse(`${v.days[0]}T12:00:00Z`) - gun * 864e5);
  const macNotu = basi ? `kayıt ${tarih(v.matchesSince)} günü başladı` : 'ilk maç bitince dolacak';
  const [d1, n1] = v.back.day1, [d7, n7] = v.back.day7;
  const { eposta, ...yollar } = v.login;
  const giris = Object.entries(yollar).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  return [
    el('div.izgara', {},
      olcu('Giren oyuncu', v.totals.active, { onceki: v.before.active, veri: v.active }),
      olcu('Yeni oyuncu', v.totals.newPlayers, { onceki: v.before.newPlayers, veri: v.newPlayers }),
      olcu('Biten maç', v.totals.matches, { onceki: oncesiVar ? v.before.matches : null, not: macNotu, veri: v.openMatches.map((n, i) => n + v.privateMatches[i]) }),
      olcu('Oynanan el', v.totals.hands, { onceki: oncesiVar ? v.before.hands : null, not: macNotu, veri: v.hands })),
    el('div.izgara', {},
      grafikKarti('Her gün kaç kişi girdi', `Toplam ${say(v.totals.accounts)} hesap`, kolonlar({
        ad: 'Her gün giren oyuncu', gunler: v.days, yigin: true,
        seriler: [{ ad: 'Eski oyuncu', veri: eski }, { ad: 'Yeni kaydolan', veri: v.newPlayers }],
      }), 'k8'),
      kart('Geri dönüyorlar mı', { sinif: 'k4', alt: 'Kaydolanların kaçı yine giriyor' },
        olcer('Ertesi gün', d1, n1, n1 ? `Kaydolalı en az bir gün geçen son ${n1} kişiden ${d1} tanesi ertesi gün yine girdi.` : 'Bu dönemde kaydolan yok.'),
        olcer('Bir hafta içinde', d7, n7, n7 ? `Kaydolalı en az bir hafta geçen son ${n7} kişiden ${d7} tanesi ilk hafta içinde yine girdi.` : 'Bu dönemde kaydolan yok.'))),
    el('div.izgara', {},
      grafikKarti('Biten maçlar', null, kolonlar({
        ad: 'Her gün biten maç', gunler: v.days, yigin: true,
        seriler: [{ ad: 'Açık masa', veri: v.openMatches }, { ad: 'Arkadaş masası', veri: v.privateMatches }],
      }), 'k6', !oncesiVar && macNotu),
      grafikKarti('Günün en kalabalık anı', 'Aynı anda oyunda olan', kolonlar({ ad: 'Aynı anda en çok kişi', gunler: v.days, seriler: [{ ad: 'kişi', veri: v.peak }] }), 'k6')),
    el('div.izgara', {},
      grafikKarti('Hangi gün, hangi saat', 'Oynanan el, Türkiye saati', isiHaritasi(v.heat, 'el'), 'k8'),
      kart('Nasıl giriş yapıyorlar', { sinif: 'k4', alt: 'Bir kişi birkaç yol bağlayabilir' }, cubuklar(giris.map(([k, n]) => ({ ad: GIRIS[k] ?? k, deger: n }))),
        el('p.kucuk.solgun', { stil: { 'margin-top': '12px' } }, `${say(eposta)} kişinin e-postası kayıtlı, şifresini unutursa kendi yenileyebilir.`))),
  ];
}

// ── OYUNCU LİSTESİNDEN ───────────────────────────────────────────────
const gercek = (l) => l.filter((o) => !o.admin);

function ligKarti(liste) {
  const say_ = LIGLER.map(() => 0);
  for (const o of gercek(liste)) say_[ligNo(o.kupa)]++;
  return kart('Ligler', { sinif: 'k5', alt: 'Hangi ligde kaç oyuncu var' }, cubuklar(LIGLER.map((l, i) => ({ ad: lig(l.esik), deger: say_[i] })).reverse()));
}

function enCokOynayan(liste) {
  const sira = gercek(liste).filter((o) => o.counters?.el).sort((a, b) => b.counters.el - a.counters.el).slice(0, 8);
  return kart('En çok oynayanlar', { sinif: 'k7', alt: 'Bütün zamanlar' }, sira.length ? cubuklar(sira.map((o) => ({
    ad: kisiBagi(o.id, o.username), deger: o.counters.el, not: `el, ${kazanma(o.counters.elKazan, o.counters.el)}`,
  }))) : bos('oyna', 'Daha kimse el bitirmedi.'));
}

// ── BUGÜNKÜ SUNUCUYLA ────────────────────────────────────────────────
function eskiOzet(p) {
  const hero = el('div'), gidis = el('div');
  p.canliDinle(({ veri }) => degistir(hero, istaka(veri.seated, 'kişi şu an masada', `${veri.tables} masa açık, ${veri.running} maç sürüyor`)));
  const tazele = yukle(gidis, () => p.oyuncular(), (l) => {
    const gunler = Array.from({ length: gun }, (_, i) => gunAnahtari(Date.now() - (gun - 1 - i) * 864e5));
    const yeri = new Map(gunler.map((d, i) => [d, i]));
    const yeni = gunler.map(() => 0);
    let once = 0;
    const onceIlk = gunAnahtari(Date.now() - (2 * gun - 1) * 864e5);
    for (const o of l) {
      const d = gunAnahtari(o.created), i = yeri.get(d);
      if (i != null) yeni[i]++;
      else if (d >= onceIlk) once++;
    }
    const oyuncu = gercek(l);
    const cip = oyuncu.reduce((t, o) => t + o.chips, 0);
    const bugun = l.filter((o) => o.lastBonus && gunAnahtari(o.lastBonus) === gunAnahtari(Date.now())).length;
    const zengin = [...oyuncu].sort((a, b) => b.xp - a.xp).slice(0, 8);
    return [
      el('div.izgara', {},
        olcu('Yeni oyuncu', yeni.reduce((a, b) => a + b, 0), { onceki: once, veri: yeni }),
        olcu('Toplam hesap', l.length, { not: `${l.filter((o) => o.banned).length} yasaklı` }),
        olcu('Bugün bonus alan', bugun, { not: 'bugün girenlerin çoğu' }),
        olcu('Oyunculardaki çip', cip, { not: 'yönetici hesapları hariç' })),
      el('div.izgara', {},
        grafikKarti('Her gün kaç kişi kaydoldu', null, kolonlar({ ad: 'Her gün kaydolan', gunler, seriler: [{ ad: 'kişi', veri: yeni }] }), 'k7'), ligKarti(l)),
      el('div.izgara', {},
        kart('En çok deneyim toplayanlar', { sinif: 'k6' }, cubuklar(zengin.map((o) => ({ ad: kisiBagi(o.id, o.username), deger: o.xp, not: `XP, seviye ${o.level}` })))),
        kart('Daha fazlası', { sinif: 'k6' }, kilitli('Kim oyunda, canlı akış, geri dönenler, maç sayıları ve kalabalık saatler.'))),
    ];
  });
  return {
    govde: el('div', {}, kart('Şu an', {}, hero), el('div.arac', { stil: { margin: '20px 0 14px' } }, donemSecimi(() => tazele())), gidis),
    tazele,
  };
}
