// SÖZLÜK: sunucunun kısa adlarının Türkçesi ve oyundan gelen adlar.
import { LIGLER, SEVIYE_XP, ESYA, HEDIYE, GOREV, BASARIM } from './adlar.js';
import { el, simge, say, kisa, sade } from './parca.js';

export { LIGLER, SEVIYE_XP, ESYA, HEDIYE, GOREV, BASARIM };

export const ligNo = (kupa) => LIGLER.findLastIndex((l) => (kupa ?? 0) >= l.esik);
export const lig = (kupa, yazi) => {
  const n = ligNo(kupa);
  return el(`span.lig.lig-${n}`, {}, el('i', { 'aria-hidden': 'true' }), yazi ?? LIGLER[n].ad);
};
export const seviye = (xp) => Math.max(1, SEVIYE_XP.findLastIndex((x) => xp >= x) + 1);

export const SEBEP = {
  bonus: 'Günlük bonus', gorev: 'Günlük görev', basarim: 'Başarım ve seviye', mac: 'Maç ödülü', lig: 'Lig ödülü',
  magaza: 'Mağaza', hediye: 'Hediye', reklam: 'Reklam', yonetici: 'Yönetici', iade: 'İade',
  giris: 'Masa girişi (eski)', pot: 'Pot (eski)',
};
export const GIRIS = { sifre: 'Şifre', google: 'Google', facebook: 'Facebook', apple: 'Apple' };
const YENI_GIRIS = { ...GIRIS, sifre: 'şifreyle', google: 'Google ile', facebook: 'Facebook ile', apple: 'Apple ile' };

/// Defterdeki açıklama: "magaza / tt_neon" → "Neon (Taş Teması)".
export function aciklama(sebep, d) {
  if (!d) return '';
  if (sebep === 'magaza') return ESYA[d] ? `${ESYA[d].ad} (${ESYA[d].tur})` : d;
  const mac = /^masa (\w+), sira (\d)$/.exec(d), hediye = /^(\w+) \(masa (\w+)\)$/.exec(d), bonus = /^seri (\d+)$/.exec(d), lig_ = /^(\S+) \((\d+)\)$/.exec(d);
  if (sebep === 'hediye' && hediye) return `${HEDIYE[hediye[1]]?.ad ?? hediye[1]}, ${hediye[2]} masasında`;
  if (sebep === 'mac' && mac) return `${mac[1]} masasında ${mac[2]}. oldu`;
  if (sebep === 'lig' && lig_) return `${lig_[1]} ligine çıktı`;
  if (sebep === 'bonus' && bonus) return `üst üste ${bonus[1]}. gün`;
  if (sebep === 'gorev') return GOREV[d.split(' ')[0]] ?? d;
  if (sebep === 'basarim') return BASARIM[d]?.ad ?? d.replace('->', '→');
  if (sebep === 'yonetici') return d.replace(/^yonetici #\d+:?\s*/, '').replace('(dogrudan ayarladi)', '(bakiye elle yazıldı)').trim();
  if (sebep === 'reklam') return '';
  return d;
}

export function masaTuru(m) {
  return [m.bloody && 'Kanlı', m.doubling && 'Katlamalı', m.pairs && 'Eşli', m.assisted && 'Yardımlı'].filter(Boolean);
}

/// Yönetici günlüğündeki işler.
export const IS = {
  closeTable: 'Masa kapattı', kick: 'Masadan çıkardı', announce: 'Duyuru açtı', unannounce: 'Duyuruyu kaldırdı',
  deletePrefix: 'Deneme hesaplarını sildi', chips: 'Çip değiştirdi', level: 'Seviye verdi', trophies: 'Kupa değiştirdi',
  ban: 'Yasakladı', unban: 'Yasağı kaldırdı', mute: 'Susturdu', unmute: 'Sesini açtı', bonus: 'Bonusu sıfırladı',
  logout: 'Cihazlardan çıkardı', message: 'Mesaj gönderdi', delete: 'Hesabı sildi',
};

/// Canlı akıştaki bir olay → {simge, sinif, metin (öğe dizisi)}
export function olay(o, kisiBagi) {
  const kim = o.id ? kisiBagi(o.id, o.name ?? `#${o.id}`) : o.name ?? 'Biri';
  const masa = o.room && el('span.hap-kod', {}, o.room);
  switch (o.kind) {
    case 'login': return { simge: 'kisi', metin: [kim, ' oyuna girdi'] };
    case 'register': return { simge: 'yeni', sinif: 'altin', metin: [kim, ` kaydoldu (${YENI_GIRIS[o.text] ?? o.text})`] };
    case 'buy': return { simge: 'magaza', metin: [kim, ` mağazadan ${o.text} aldı`] };
    case 'table': return { simge: 'masa', metin: [kim, ' masa açtı: ', masa, ` ${o.text}`] };
    case 'matchStart': return { simge: 'oyna', metin: [masa, ` maçı başladı: ${o.text}`] };
    case 'matchEnd': return { simge: 'kupa', metin: [masa, ` maçı bitti, ${o.text}`] };
    case 'matchLeft': return { simge: 'cikar', metin: [masa, ` maçı yarıda kaldı, ${o.text}`] };
    case 'league': return { simge: 'yukselis', sinif: 'altin', metin: [kim, ` ${o.text} ligine çıktı`] };
    case 'report': return { simge: 'bayrak', sinif: 'onemli', metin: ['Şikayet: ', kim, `, ${o.text}`] };
    case 'bug': return { simge: 'bocek', sinif: 'onemli', metin: ['Hata bildirimi: ', o.text] };
    case 'announce': return { simge: 'zil', sinif: 'altin', metin: ['Duyuru: ', o.text] };
    case 'admin': return { simge: 'kalkan', metin: ['Yönetici: ', o.text] };
  }
  return { simge: 'bilgi', metin: [o.text ?? o.kind] };
}

export const oran = (kazan, oynanan) => (oynanan ? Math.round((100 * kazan) / oynanan) : 0);
export const kazanma = (kazan = 0, oynanan = 0) => (oynanan ? `%${oran(kazan, oynanan)} kazandı` : 'hiç oynamadı');

/// Harfli taş: oyuncunun simgesi.
export const avatar = (ad, { acik, buyuk } = {}) =>
  el(`span.avatar${buyuk ? '.buyuk' : ''}${acik ? '.acik' : ''}`, { 'aria-hidden': 'true' }, [...(ad ?? '?')][0].toLocaleUpperCase('tr-TR'));

export const kisiBagi = (id, ad) => (id ? el('a', { href: `#oyuncu-${id}` }, ad) : ad);

export const etiket = (tur, simgeAdi, metin, ipucu) => el(`span.etiket.${tur}`, { title: ipucu }, simgeAdi && simge(simgeAdi), metin);

export function isaretler(o) {
  return [
    o.admin && etiket('bilgi', 'kalkan', 'yönetici'),
    o.banned && etiket('kotu', 'yasak', 'yasaklı', o.banReason),
    o.muted && etiket('uyari', 'sessiz', 'susturuldu'),
    o.hasNote && etiket('', 'liste', 'not var'),
  ];
}

export const cipYazisi = (n) => el('span', { title: `${say(n)} çip` }, kisa(n));
export { sade };
