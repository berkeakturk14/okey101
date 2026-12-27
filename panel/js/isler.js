// OYUNCUYA YAPILAN İŞLERİN PENCERELERİ. Hepsinin sonucu yönetici günlüğünde.
import { el, degistir, pencere, alan, grup, secim, say, simge } from './parca.js';
import { LIGLER, lig, ligNo } from './sozluk.js';

const sayi = (girdi) => {
  const t = girdi.value.replaceAll(/[\s.]/g, '');
  return /^\d+$/.test(t) ? Number(t) : null;
};
const sayiAlani = (ozellik) => el('input', { inputmode: 'numeric', autocomplete: 'off', ...ozellik });
const nedenAlani = (id, ornek) => el('input', { id, maxlength: 200, autocomplete: 'off', placeholder: ornek });

export function cip(p, o) {
  let yon = 'ver';
  const miktar = sayiAlani({ id: 'cip-miktar', placeholder: '10000', oninput: yaz });
  const neden = nedenAlani('cip-neden', 'isteğe bağlı');
  const sonuc = el('p.sonuc', { 'aria-live': 'polite' });
  function hesap() {
    const n = sayi(miktar);
    return n == null ? null : yon === 'yaz' ? n : yon === 'ver' ? o.chips + n : Math.max(0, o.chips - n);
  }
  function yaz() {
    const y = hesap();
    degistir(sonuc, 'Bakiye ', el('b', {}, say(o.chips)), y != null && [' → ', el('b', {}, say(y))]);
  }
  yaz();
  pencere({
    baslik: `${o.username}: çip`, dugme: 'Uygula',
    icerik: [
      secim('Ne yapılacak', [['ver', 'Ver'], ['al', 'Al'], ['yaz', 'Bakiyeyi yaz']], yon, (y) => { yon = y; yaz(); }),
      alan('Miktar', miktar),
      el('div.dugmeler', { stil: { 'justify-content': 'flex-start', 'margin-top': 0 } }, [1000, 5000, 10000, 50000].map((n) =>
        el('button.dugme.kucuk', { type: 'button', onclick: () => { miktar.value = n; yaz(); } }, say(n)))),
      alan('Neden (günlüğe yazılır)', neden), sonuc,
    ],
    gonder: () => {
      const n = sayi(miktar);
      if (n == null || (n === 0 && yon !== 'yaz')) return 'Miktarı yaz';
      return p.yap('chips', { id: o.id, ...(yon === 'yaz' ? { set: n } : { delta: yon === 'ver' ? n : -n }), reason: neden.value.trim() || undefined });
    },
  });
}

export function kupa(p, o) {
  const girdi = sayiAlani({ id: 'kupa-sayi', value: o.kupa, oninput: yaz });
  const sonuc = el('p.sonuc', { 'aria-live': 'polite' });
  function yaz() {
    const n = sayi(girdi);
    degistir(sonuc, 'Lig: ', lig(o.kupa), n != null && ligNo(n) !== ligNo(o.kupa) && [' → ', lig(n)]);
  }
  yaz();
  pencere({
    baslik: `${o.username}: kupa`, dugme: 'Kaydet',
    icerik: [alan('Yeni kupa sayısı', girdi), sonuc, el('p.kucuk.solgun', {}, LIGLER.map((l) => `${l.ad} ${l.esik}`).join(', '))],
    gonder: () => (sayi(girdi) == null ? 'Kupa sayısını yaz' : p.yap('trophies', { id: o.id, set: sayi(girdi) })),
  });
}

export function seviyeVer(p, o) {
  const girdi = sayiAlani({ id: 'seviye-sayi', value: o.level });
  pencere({
    baslik: `${o.username}: seviye`, dugme: 'Kaydet',
    icerik: [alan('Yeni seviye (1–50)', girdi), el('p.sonuc', {}, 'Şimdiki seviye ', el('b', {}, o.level), '. Deneyim puanı o seviyenin başına ayarlanır.')],
    gonder: () => (sayi(girdi) == null ? 'Seviyeyi yaz' : p.yap('level', { id: o.id, level: sayi(girdi) })),
  });
}

export function mesaj(p, o) {
  const metin = el('textarea', { id: 'mesaj-metin', maxlength: 160, placeholder: 'Merhaba, …' });
  pencere({
    baslik: `${o.username} adlı oyuncuya mesaj`, dugme: 'Gönder',
    icerik: [alan('Mesaj (en çok 160 harf)', metin), el('p.sonuc', {}, 'Oyunun içinde, ekranın üstünde görünür. Yalnız şu an oyunda olana gider, cevap yazamaz.')],
    gonder: () => (metin.value.trim() ? p.yap('message', { id: o.id, text: metin.value.trim() }) : 'Mesajı yaz'),
  });
}

const SURELER = [[1, '1 saat'], [24, '1 gün'], [72, '3 gün'], [168, '1 hafta'], [720, '1 ay'], [87600, 'Süresiz']];
const NEDENLER = ['Küfür / hakaret', 'Uygunsuz isim', 'Hile', 'Oyunu uzatıyor'];

function sureli(p, o, { is, baslik, dugme, aciklama, tehlike, saat: ilk, bos }) {
  let saat = ilk;
  const neden = nedenAlani(`${is}-neden`, 'Küfür / hakaret');
  pencere({
    baslik, dugme, tehlike,
    icerik: [
      grup('Ne kadar', secim('Süre', SURELER, saat, (s) => (saat = s))),
      alan(bos, neden),
      el('div.dugmeler', { stil: { 'justify-content': 'flex-start', 'margin-top': 0 } }, NEDENLER.map((n) => el('button.dugme.kucuk', { type: 'button', onclick: () => (neden.value = n) }, n))),
      el('p.sonuc', {}, aciklama),
    ],
    gonder: () => p.yap(is, { id: o.id, hours: saat, reason: neden.value.trim() || undefined }),
  });
}
export const yasakla = (p, o) => sureli(p, o, {
  is: 'ban', baslik: `${o.username} yasaklansın mı?`, dugme: 'Yasakla', tehlike: true, saat: 24, bos: 'Neden (oyuncu da görür)',
  aciklama: 'Süre bitene kadar giriş yapamaz. Masadaysa çıkarılır.',
});
export const sustur = (p, o) => sureli(p, o, {
  is: 'mute', baslik: `${o.username} susturulsun mu?`, dugme: 'Sustur', saat: 24, bos: 'Neden (günlüğe yazılır)',
  aciklama: 'Oynamaya devam eder ama masada yazı yazamaz.',
});

export function sil(p, o, sonra) {
  const ad = el('input', { id: 'sil-ad', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
  pencere({
    baslik: `${o.username} silinsin mi?`, dugme: 'Hesabı sil', tehlike: true,
    icerik: [
      el('p.sonuc', {}, `${say(o.chips)} çipi, kupaları, eşyaları ve arkadaşları da silinir. Geri alınamaz.`),
      alan('Emin olmak için oyuncunun adını yaz', ad),
    ],
    gonder: async () => {
      if (ad.value.trim() !== o.username) return 'Yazdığın ad oyuncunun adı değil';
      const hata = await p.yap('delete', { id: o.id, name: o.username }, !sonra);
      if (!hata) sonra?.();
      return hata;
    },
  });
}

/// Oyuncu sayfasındaki düğmeler. Sunucunun bilmediği iş hiç görünmez.
export function dugmeler(p, o, { silinince } = {}) {
  const d = (is, simgeAdi, yazi, f, tehlike) => p.kaynak.destekler(is) &&
    el(`button.dugme${tehlike ? '.tehlike' : ''}`, { type: 'button', onclick: f }, simge(simgeAdi), yazi);
  const korumali = !o.admin; // yöneticiye yapılamayanlar
  return el('div.islem', {},
    d('chips', 'cip', 'Çip ver, al', () => cip(p, o)),
    d('trophies', 'kupa', 'Kupa', () => kupa(p, o)),
    d('level', 'yukselis', 'Seviye', () => seviyeVer(p, o)),
    d('message', 'gonder', 'Mesaj', () => mesaj(p, o)),
    d('bonus', 'hediye', 'Bonusu yenile', () => p.hemen('bonus', { id: o.id })),
    korumali && d('logout', 'telefon', 'Çıkış yaptır', () => p.hemen('logout', { id: o.id })),
    korumali && (o.muted ? d('unmute', 'sesli', 'Sesini aç', () => p.hemen('unmute', { id: o.id })) : d('mute', 'sessiz', 'Sustur', () => sustur(p, o))),
    korumali && (o.banned ? d('unban', 'kilit', 'Yasağı kaldır', () => p.hemen('unban', { id: o.id })) : d('ban', 'yasak', 'Yasakla', () => yasakla(p, o), true)),
    korumali && d('delete', 'sil', 'Hesabı sil', () => sil(p, o, silinince), true));
}
