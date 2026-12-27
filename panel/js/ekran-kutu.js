// GELEN KUTUSU: oyuncu şikayetleri ve hata bildirimleri.
import { el, simge, bildir, yukle, kart, secim, zaman, bos, pencere, alan, kopyala, degistir } from './parca.js';
import { kisiBagi, etiket } from './sozluk.js';
import { sustur, yasakla } from './isler.js';

const secili = { kutu: 'player', bekleyen: true };

export function kutu(p) {
  const ust = el('div.arac'), yer = el('div');
  let onceki = null;
  function sekmeler(b) {
    const n = (k) => (b ? ` ${b[k]}` : '');
    degistir(ust,
      secim('Kutu', [['player', `Oyuncu şikayetleri${n('player')}`], ['bug', `Hata bildirimleri${n('bug')}`]], secili.kutu, (k) => { secili.kutu = k; tazele(); }, true),
      p.yeni && secim('Hangileri', [[true, 'Bekleyen'], [false, 'Hepsi']], secili.bekleyen, (d) => { secili.bekleyen = d; tazele(); }));
  }
  sekmeler();
  const tazele = yukle(yer, () => p.sor('inbox', { box: secili.kutu, pending: p.yeni ? secili.bekleyen : undefined }), (v) => {
    if (v.pending && JSON.stringify(v.pending) !== onceki) {
      onceki = JSON.stringify(v.pending);
      sekmeler(v.pending);
    }
    if (!v.items.length) return kart('Kutu boş', {}, bos('tamam', secili.bekleyen && p.yeni ? 'Bakılmamış bir şey yok.' : 'Hiç bildirim gelmedi.'));
    return el('div.yigin', {}, v.items.map((x) => el('section.kart', {}, v.box === 'bug' ? hataKarti(p, x) : sikayetKarti(p, x))));
  });
  return { govde: el('div', {}, ust, yer), tazele };
}

function bakildi(p, kutuAdi, x) {
  if (!p.kaynak.destekler('resolve')) return null;
  if (x.doneAt) return el('button.dugme.kucuk', { type: 'button', onclick: () => p.hemen('reopen', { box: kutuAdi, id: x.id }) }, simge('tekrar'), 'Yeniden aç');
  return el('button.dugme.kucuk.altin', {
    type: 'button',
    onclick: () => {
      const not = el('input', { id: 'bakildi-not', maxlength: 300, autocomplete: 'off', placeholder: 'isteğe bağlı' });
      pencere({ baslik: 'Bakıldı diye kapatılsın mı?', dugme: 'Kapat', icerik: [alan('Not', not)], gonder: () => p.yap('resolve', { box: kutuAdi, id: x.id, note: not.value.trim() || undefined }) });
    },
  }, simge('tik'), 'Baktım');
}
const silDugmesi = (p, kutuAdi, x) => el('button.dugme.ince.kucuk', {
  type: 'button',
  onclick: () => pencere({ baslik: 'Bildirim silinsin mi?', dugme: 'Sil', tehlike: true, icerik: el('p.sonuc', {}, 'Geri alınamaz.'), gonder: () => p.yap('deleteReport', { box: kutuAdi, id: x.id }) }),
}, simge('sil'), 'Sil');
const kapanis = (x) => x.doneAt && el('p.solgun', {}, etiket('iyi', 'tik', 'bakıldı'), ' ', zaman(x.doneAt), x.doneNote && `, ${x.doneNote}`);

export function sikayetKarti(p, s, { kucuk, ben } = {}) {
  const hedef = { id: s.targetId, username: s.target };
  const sohbet = Array.isArray(s.chat) ? s.chat : [];
  return el('article.kutu-kart', {},
    el('div.bas', {}, el(kucuk ? 'h3' : 'h2', {}, ben === s.targetId && s.targetId ? 'Hakkında' : kisiBagi(s.targetId, s.target ?? 'silinmiş hesap')),
      etiket('kotu', 'bayrak', s.reason || 'neden yazılmamış'), s.banned && etiket('kotu', 'yasak', 'yasaklı'), s.muted && etiket('uyari', 'sessiz', 'susturuldu'),
      !kucuk && s.targetCount > 1 && etiket('uyari', null, `hakkında toplam ${s.targetCount} şikayet`), zaman(s.at)),
    el('p.solgun', {}, 'Şikayet eden: ', s.reporterId ? kisiBagi(s.reporterId, s.reporter) : s.reporter ?? 'silinmiş hesap'),
    sohbet.length ? el('ol.sohbet', { tabindex: 0, 'aria-label': 'O sıradaki konuşma' }, sohbet.map((l) => el(l.name === s.target ? 'li.hedef' : 'li', {}, el('span.tek', {}, l.name), el('div', {}, l.text))))
      : !kucuk && el('p.solgun.kucuk', {}, 'Masada konuşma yokmuş.'),
    kapanis(s),
    el('div.dugmeler', {}, bakildi(p, 'player', s),
      !kucuk && s.targetId && !s.muted && p.kaynak.destekler('mute') && el('button.dugme.kucuk', { type: 'button', onclick: () => sustur(p, hedef) }, simge('sessiz'), 'Sustur'),
      !kucuk && s.targetId && !s.banned && el('button.dugme.kucuk.tehlike', { type: 'button', onclick: () => yasakla(p, hedef) }, simge('yasak'), 'Yasakla'),
      silDugmesi(p, 'player', s)));
}

/// Oyunun o anki hâli, okunur satırlarla.
export function durumMetni(s) {
  const o = s?.okunur;
  if (!o) return null;
  const evet = (x, t) => (x ? t : null);
  const liste = (ad, l) => (l?.length ? [ad, ...l.map((x) => `  ${typeof x === 'string' ? x : JSON.stringify(x)}`)] : []);
  return [
    [`El ${o.el}/${o.toplamEl}`, evet(o.kanli, 'kanlı'), evet(o.katlamali, 'katlamalı'), evet(o.esli, 'eşli'), evet(o.yardimli, 'yardımlı'), `sıra ${o.sira}`, o.faz].filter(Boolean).join(', '),
    `Okey ${o.okey}, gösterge ${o.gosterge}, destede ${o.destedeKalan} taş`,
    `Istaka üst: ${o.istakaUst}`, `Istaka alt: ${o.istakaAlt}`,
    ...liste('Masa:', o.masa), ...liste('Atılanlar:', o.atiklar), ...liste('Oyuncular:', o.oyuncular),
    o.sonMesaj && `Son mesaj: ${o.sonMesaj}`,
  ].filter(Boolean).join('\n');
}

export function hataKarti(p, b) {
  const s = b.snapshot ?? {}, durum = durumMetni(s);
  async function tam() {
    try {
      const metin = b.tam ?? (await p.sor('bug', { id: b.id })).snapshot;
      metin ? kopyala(metin) : bildir('Bu bildirimde oyun kaydı yok', true);
    } catch (e) {
      bildir(e.message, true);
    }
  }
  return el('article.kutu-kart', {},
    el('div.bas', {}, el('h2', {}, b.note || 'Not yazılmamış'), zaman(b.at)),
    el('p.solgun', {}, b.accountId ? kisiBagi(b.accountId, b.username) : b.username ?? 'Girişsiz oyuncu',
      [s.platform, s.online === true ? `online${s.oda ? `, masa ${s.oda}` : ''}` : s.online === false ? 'botlara karşı' : null, s.ekran].filter(Boolean).map((x) => `, ${x}`)),
    durum && el('details', {}, el('summary', {}, 'Oyunun o anki hâli'), el('pre', { tabindex: 0 }, durum)),
    kapanis(b),
    el('div.dugmeler', {}, bakildi(p, 'bug', b), el('button.dugme.kucuk', { type: 'button', onclick: tam }, simge('kopya'), 'Tam kaydı kopyala'), silDugmesi(p, 'bug', b)));
}
