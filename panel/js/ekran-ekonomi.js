// EKONOMİ: çip nereden geliyor, nereye gidiyor, mağazada ne satılıyor.
import { el, degistir, say, kisa, yukle, kart, bos, zaman, isaretli, secim } from './parca.js';
import { kolonlar, cubuklar, grafikKarti, tablo } from './cizim.js';
import { ESYA, HEDIYE, SEBEP, aciklama, kisiBagi } from './sozluk.js';
import { donemSecimi, donem, olcu } from './ekran-ozet.js';
import { defter } from './ekran-oyuncu.js';

let sebep = '';

export function ekonomi(p) {
  const yer = el('div'), defterYeri = el('div');
  const tazele = yukle(yer, () => p.sor('economy', { days: donem() }), ciz);
  const defteriAc = () => degistir(defterYeri, defter(p, null, { sebep, kim: true }));
  if (p.yeni) defteriAc();
  return {
    govde: el('div', {}, p.yeni && el('div.arac', {}, donemSecimi(() => tazele())), yer,
      p.yeni && el('div', { stil: { 'margin-top': '14px' } }, kart('Çip defteri', { alt: 'Bütün oyuncular, en yenisi üstte' },
        el('div.arac', {}, secim('Neden', [['', 'Hepsi'], ...['magaza', 'hediye', 'mac', 'lig', 'bonus', 'gorev', 'basarim', 'yonetici'].map((s) => [s, SEBEP[s]])], sebep, (s) => { sebep = s; defteriAc(); }, true)), defterYeri))),
    tazele,
  };
}

const topla = (l) => l.reduce((a, b) => a + b, 0);

function ciz(v) {
  const giren = topla(v.in), cikan = topla(v.out), g = donem();
  const sebepler = (alan) => v.reasons.filter((x) => x[alan] > 0 && x.reason !== 'yonetici').sort((a, b) => b[alan] - a[alan])
    .map((x) => ({ ad: SEBEP[x.reason] ?? x.reason, deger: x[alan], not: `çip, ${say(x.count)} kez` }));
  const satis = [...v.sales].sort((a, b) => b.count - a.count || b.chips - a.chips);
  const hic = Object.keys(ESYA).filter((k) => !v.owners[k]);
  const hediye = [...v.gifts].sort((a, b) => b.count - a.count);
  return [
    el('div.izgara', {},
      olcu('Oyunculardaki çip', v.supply, { not: `${say(v.players)} oyuncuda, yöneticiler hariç` }),
      olcu('Ortadaki oyuncunun çipi', v.median, { not: 'yarısı bundan zengin, yarısı fakir' }),
      olcu('Oyuna giren çip', giren, { not: `son ${g} günde dağıtılan`, veri: v.in }),
      olcu('Harcanan çip', cikan, { not: giren ? `girenin %${Math.round((100 * cikan) / giren)} kadarı` : `son ${g} günde`, veri: v.out })),
    el('div.izgara', {}, grafikKarti('Gün gün çip', 'Yöneticinin elle verdikleri sayılmaz', kolonlar({
      ad: 'Gün gün çip', gunler: v.days, seriler: [{ ad: 'Giren', veri: v.in }, { ad: 'Harcanan', veri: v.out }],
    }), 'k12')),
    el('div.izgara', {},
      kart('Nereden geliyor', { sinif: 'k6' }, sebepler('in').length ? cubuklar(sebepler('in'), { bicim: kisa }) : bos('cip', 'Bu dönemde çip dağıtılmadı.')),
      kart('Nereye gidiyor', { sinif: 'k6' }, sebepler('out').length ? cubuklar(sebepler('out'), { bicim: kisa, seri: 1 }) : bos('cip', 'Bu dönemde çip harcanmadı.'))),
    el('div.izgara', {},
      kart('Mağazada satılanlar', { sinif: 'k7', alt: `Son ${g} gün` },
        satis.length ? el('div.akis.kaydir', {}, tablo(['Eşya', 'Satış', 'Çip', 'Sahibi'], satis.map((s) => [
          el('span', {}, ESYA[s.item]?.ad ?? s.item, el('div.kucuk.solgun', {}, ESYA[s.item]?.tur)), say(s.count), kisa(s.chips), say(v.owners[s.item] ?? 0)]))) : bos('magaza', 'Bu dönemde satış yok.'),
        hic.length > 0 && el('details', { stil: { 'margin-top': '10px' } }, el('summary', {}, `Hiç kimsenin almadığı ${hic.length} eşya`),
          el('p.solgun', {}, hic.map((k) => ESYA[k].ad).join(', ')))),
      kart('Hediyeler', { sinif: 'k5', alt: `Son ${g} gün` }, hediye.length ? cubuklar(hediye.map((h) => ({ ad: HEDIYE[h.gift]?.ad ?? h.gift, deger: h.count, not: `kez, ${kisa(h.chips)} çip` }))) : bos('hediye', 'Bu dönemde hediye gönderen olmadı.'))),
    el('div.izgara', {}, kart('En büyük hareketler', { sinif: 'k12', alt: `Son ${g} gün` }, v.biggest.length ? tablo(['Oyuncu', 'Çip', 'Zaman'], v.biggest.slice(0, 8).map((x) => [
      el('span', {}, x.accountId ? kisiBagi(x.accountId, x.username) : x.username, el('div.kucuk.solgun', {}, SEBEP[x.reason] ?? x.reason, aciklama(x.reason, x.detail) && `: ${aciklama(x.reason, x.detail)}`)),
      el(x.delta >= 0 ? 'span.iyi' : 'span.kotu', {}, isaretli(x.delta)), zaman(x.at)])) : bos('cip', 'Hareket yok.'))),
  ];
}
