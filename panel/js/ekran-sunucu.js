// DUYURU, YÖNETİCİ GÜNLÜĞÜ, SUNUCU.
import { el, degistir, simge, say, yukle, kart, bos, zaman, sure, boyut, tamTarih, secim, alan, grup, pencere, akanListe, kilitli } from './parca.js';
import { tablo } from './cizim.js';
import { IS, kisiBagi } from './sozluk.js';

// ── DUYURU ───────────────────────────────────────────────────────────
const SURE = [[1, '1 saat'], [6, '6 saat'], [24, '1 gün'], [72, '3 gün'], [168, '1 hafta']];
const EN_UZUN = 160;

export function duyuru(p) {
  if (!p.yeni) return { govde: kart('Duyuru', {}, kilitli('Yazdığın duyuru, o an oyunda olan herkesin ekranında çıkar; sonra girenler de görür.')) };
  let saat = 24;
  const acik = el('div'), gecmis = el('div');
  const metin = el('textarea', { id: 'duyuru-metin', maxlength: EN_UZUN, placeholder: 'Yeni sürüm geldi: taş sesleri değişti.', oninput: onizle });
  const kalan = el('span.kucuk.solgun'), ornek = el('p');
  function onizle() {
    kalan.textContent = `${EN_UZUN - metin.value.length} harf kaldı`;
    ornek.textContent = metin.value.trim() || 'Yazdığın duyuru burada görünecek.';
  }
  onizle();
  function gonder() {
    const t = metin.value.trim();
    if (!t) return metin.focus();
    const n = p.canli.veri?.online.length ?? 0;
    pencere({
      baslik: 'Duyuru açılsın mı?', dugme: 'Herkese göster',
      icerik: [el('p.sonuc', {}, el('b', {}, t)), el('p.solgun', {}, `Şu an oyunda olan ${n} kişi hemen görür. ${SURE.find(([s]) => s === saat)[1]} boyunca sonradan girenler de görür.`)],
      gonder: async () => {
        const hata = await p.yap('announce', { text: t, hours: saat });
        if (!hata) { metin.value = ''; onizle(); }
        return hata;
      },
    });
  }
  p.canliDinle(({ veri }) => {
    const d = veri.announcement;
    degistir(acik, d ? kart('Şu an açık olan duyuru', {},
      el('div.yigin', {}, el('p', {}, d.text), el('p.solgun', {}, `${tamTarih(d.until)} tarihine kadar görünüyor.`),
        el('div.dugmeler', {}, el('button.dugme.kucuk.tehlike', { type: 'button', onclick: () => p.hemen('unannounce') }, simge('kapat'), 'Duyuruyu kaldır')))) : null);
  });
  const tazele = yukle(gecmis, () => p.sor('log'), ({ items }) => {
    const l = items.filter((x) => x.action === 'announce');
    return l.length ? el('ol.akis', {}, l.map((x) => el('li', {}, el('span.im', {}, simge('zil')), el('p', {}, x.detail?.replace(/^\d+ saat: /, '')), zaman(x.at)))) : bos('zil', 'Daha önce duyuru açılmadı.');
  });
  return {
    govde: el('div.izgara', {},
      el('div.yigin.k7', {}, acik, kart('Yeni duyuru', { alt: 'Yenisi öncekinin yerine geçer' }, el('div.yigin', {},
        el('div', {}, alan('Ne yazsın', metin), kalan), grup('Ne kadar görünsün', secim('Süre', SURE, saat, (s) => (saat = s))),
        el('div', {}, el('p.kucuk.solgun', { stil: { 'margin-bottom': '6px' } }, 'Oyuncunun göreceği'),
          el('div.duyuru-onizleme', {}, simge('zil'), el('div', {}, el('b', {}, 'DUYURU'), ornek))),
        el('div.dugmeler', {}, el('button.dugme.altin', { type: 'button', onclick: gonder }, simge('gonder'), 'Duyuruyu aç'))))),
      kart('Önceki duyurular', { sinif: 'k5' }, gecmis)),
    tazele,
  };
}

// ── YÖNETİCİ GÜNLÜĞÜ ─────────────────────────────────────────────────
export function gunluk(p) {
  const l = akanListe({
    kutu: el('ol.akis'), sayfa: 50, bosu: bos('liste', 'Daha işlem yapılmadı.'),
    getir: async (once) => (await p.sor('log', once ? { before: once } : {})).items,
    satir: (x) => el('li', {}, el('span.im', {}, simge('kalkan')),
      el('p', {}, el('b', {}, x.admin ?? 'silinmiş yönetici'), ` ${(IS[x.action] ?? x.action).toLocaleLowerCase('tr-TR')}`, x.targetId && [': ', kisiBagi(x.targetId, x.target)], x.detail && el('span.solgun', {}, ` (${x.detail})`)), zaman(x.at)),
  });
  return { govde: kart('Kim ne yaptı', { alt: 'Panelden yapılan her iş, en yenisi üstte' }, l.yer), tazele: l.tazele };
}

// ── SUNUCU ───────────────────────────────────────────────────────────
// Ücretsiz planların sınırları (Render bellek, Neon veritabanı).
const BELLEK = 512 * 1048576, VERITABANI = 512 * 1048576;
const TABLO = {
  accounts: 'Hesaplar', account_identities: 'Google, Facebook bağları', account_items: 'Alınan eşyalar', ad_rewards: 'Reklam ödülleri', admin_log: 'Yönetici günlüğü', announcements: 'Duyurular',
  bug_reports: 'Hata bildirimleri', chip_ledger: 'Çip defteri', daily_activity: 'Günlük girişler', daily_quests: 'Günlük görevler', friends: 'Arkadaşlıklar', friend_scores: 'Arkadaş skorları',
  hourly_stats: 'Saatlik sayılar', match_log: 'Maçlar', match_seats: 'Maç koltukları', password_resets: 'Şifre yenileme kodları', player_notes: 'Oyuncu notları', player_reports: 'Şikayetler',
  push_subscriptions: 'Bildirim izinleri', rooms: 'Açık masalar', server_keys: 'Bildirim anahtarı', sessions: 'Oturumlar', weekly_xp: 'Haftalık XP',
};
const OZELLIK = { google: 'Google ile giriş', facebook: 'Facebook ile giriş', apple: 'Apple ile giriş', email: 'Şifre sıfırlama e-postası', push: 'Telefon bildirimi' };

export function sunucu(p) {
  const yer = el('div'), temizlik = el('div');
  const tazele = yukle(yer, () => p.sor('server'), sunucuCiz);
  const temizle = yukle(temizlik, () => p.oyuncular(), (l) => denemeHesaplari(p, l));
  if (p.yeni) p.tekrarla(20000, tazele);
  return {
    govde: el('div', {}, yer, el('div', { stil: { 'margin-top': '14px' } }, kart('Deneme hesaplarını temizle', { alt: 'Adı aynı sözcükle başlayanlar, hepsi birden' }, temizlik))),
    tazele: () => Promise.all([tazele(), temizle()]),
  };
}

function doluluk(ad, deger, sinir, not) {
  const o = Math.min(1, deger / sinir);
  return el('div.olcer', {}, el('div.ust-satir', {}, el('span', {}, ad), el('b', {}, boyut(deger))),
    el('div.kanal', { role: 'img', 'aria-label': `${ad} ${Math.round(100 * o)} dolu` }, el('i', { stil: { width: `${100 * o}%` } })),
    el('p.kucuk.solgun', {}, `${boyut(sinir)} sınırın %${Math.round(100 * o)} kadarı. `, not));
}

function sunucuCiz(v) {
  const kutucuk = (ad, deger, alt) => el('div.kart.k3.olcu', {}, el('span.ad', {}, ad), el('span.deger', {}, deger), el('span.fark', {}, alt));
  const satir = v.db.tables.reduce((t, x) => t + x.rows, 0);
  return [
    el('div.izgara', {},
      kutucuk('Açık kaldığı süre', sure(Date.parse(v.now) - Date.parse(v.started)), `${tamTarih(v.started)} tarihinden beri`),
      kutucuk('Bağlı cihaz', say(v.connections), `${v.tables} masa açık`),
      kutucuk('Veritabanı cevabı', `${say(v.db.ms)} ms`, v.db.ms < 150 ? 'hızlı' : v.db.ms < 600 ? 'normal' : 'yavaş, yeni uyanmış olabilir'),
      kutucuk('Kayıt sayısı', say(satir), `${v.db.tables.length} tabloda`)),
    el('div.izgara', {},
      kart('Doluluk', { sinif: 'k6' }, doluluk('Bellek', v.rss, BELLEK, `En çok ${boyut(v.maxRss)} oldu.`), doluluk('Veritabanı', v.db.bytes, VERITABANI)),
      kart('Neler açık', { sinif: 'k6' }, el('dl.ozellik', {}, Object.entries(OZELLIK).map(([k, ad]) => [el('dt', {}, ad), el('dd', {}, v.features?.[k] ? el('span.iyi', {}, 'açık') : el('span.sonuk', {}, 'kapalı'))]),
        el('dt', {}, 'Sürüm'), el('dd', {}, v.commit ? v.commit.slice(0, 7) : 'bilinmiyor'), el('dt', {}, 'Dart'), el('dd', {}, v.dart)))),
    el('div.izgara', {},
      kart('Tablolar', { sinif: 'k6' }, el('div.akis.kaydir', {}, tablo(['Tablo', 'Kayıt', 'Yer'], v.db.tables.map((t) => [el('span', { title: t.name }, TABLO[t.name] ?? t.name), say(t.rows), boyut(t.bytes)])))),
      kart('Son hatalar', { sinif: 'k6', alt: 'Sunucu açıldığından beri' }, v.errors.length ? el('pre', { tabindex: 0 }, v.errors.map((h) => `${tamTarih(h.at)}  ${h.text}`).join('\n')) : bos('tamam', 'Hata yok.'))),
  ];
}

function denemeHesaplari(p, liste) {
  const onek = el('input', { id: 'onek', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'test_', oninput: yaz });
  const sonuc = el('p.solgun', { 'aria-live': 'polite' });
  const dugme = el('button.dugme.tehlike', { type: 'button', disabled: true, onclick: sor }, simge('temizle'), 'Sil');
  const bul = () => {
    const s = onek.value.trim();
    return s.length >= 3 && s.endsWith('_') ? liste.filter((o) => o.username.startsWith(s) && !o.admin) : null;
  };
  function yaz() {
    const l = bul();
    dugme.disabled = !l?.length;
    sonuc.textContent = !onek.value.trim() ? '' : l == null ? 'En az 3 harf yaz ve _ ile bitir.' : l.length ? `${l.length} hesap: ${l.slice(0, 8).map((o) => o.username).join(', ')}${l.length > 8 ? '…' : ''}` : 'Böyle başlayan hesap yok.';
  }
  function sor() {
    const l = bul();
    pencere({
      baslik: `${l.length} hesap silinsin mi?`, dugme: 'Hepsini sil', tehlike: true,
      icerik: el('p.sonuc', {}, l.map((o) => o.username).join(', '), '. Geri alınamaz.'),
      gonder: () => p.yap('deletePrefix', { prefix: onek.value.trim() }),
    });
  }
  return el('div.yigin', {}, el('div.arac', { stil: { margin: 0 } }, el('div', { stil: { flex: '1 1 200px', 'max-width': '320px' } }, onek), dugme), sonuc);
}

