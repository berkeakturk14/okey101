// BİR OYUNCUNUN SAYFASI: kimliği, işler, oynadıkları, çipi, geçmişi.
import { el, simge, say, isaretli, yukle, kart, zaman, tarih, tamTarih, bos, kilitli, akanListe, gunAnahtari } from './parca.js';
import { cubuklar, takvim, tablo } from './cizim.js';
import { LIGLER, SEVIYE_XP, ESYA, BASARIM, SEBEP, GIRIS, IS, aciklama, lig, ligNo, avatar, isaretler, etiket, oran, kisiBagi } from './sozluk.js';
import { macSatiri } from './ekran-masalar.js';
import { sikayetKarti, hataKarti } from './ekran-kutu.js';
import { dugmeler } from './isler.js';

export function oyuncu(p, id) {
  const yer = el('div');
  const silinince = () => (location.hash = '#oyuncular');
  const tazele = yukle(yer, async () => {
    if (p.yeni) return p.sor('player', { id });
    const o = (await p.oyuncular()).find((x) => x.id === id);
    if (!o) throw new Error('Bu oyuncu yok, silinmiş olabilir');
    return { player: o, eski: true };
  }, (v) => (v.eski ? eskiSayfa(p, v.player, silinince) : sayfa(p, v, silinince)));
  return {
    arac: el('a.dugme.ince.kucuk', { href: '#oyuncular' }, simge('geri'), 'Oyuncular'),
    govde: yer, tazele,
  };
}

function kimlik(o, v = {}) {
  return el('div.kimlik', {}, avatar(o.username, { acik: v.online, buyuk: true }),
    el('div.bilgi', {}, el('h2.gizli', {}, 'Kimlik'), el('h1', {}, o.username),
      el('div.etiketler', {},
        v.online && etiket('iyi', null, 'şu an oyunda'), v.room && el('a.etiket.iyi', { href: '#masalar' }, `masada ${v.room}`),
        isaretler({ ...o, hasNote: false }), etiket('', null, `#${o.id}`))));
}

const sayilar = (l) => el('div.sayilar', {}, l.filter(Boolean).map(([ad, deger, ipucu]) => el('div', { title: ipucu }, el('b', {}, deger), el('span', {}, ad))));
const yasakYazisi = (o) => [
  o.banned && el('p.sonuc-kotu', {}, `Yasak ${o.bannedUntil ? `${tamTarih(o.bannedUntil)} tarihinde bitiyor` : 'sürüyor'}${o.banReason ? `: ${o.banReason}` : '.'}`),
  o.muted && el('p.sonuc-kotu', {}, `Sohbeti ${tamTarih(o.mutedUntil)} tarihine kadar kapalı.`),
];

function eskiSayfa(p, o, silinince) {
  return el('div.izgara', {},
    el('section.kart.k7', {}, el('div.yigin', {}, kimlik(o), yasakYazisi(o),
      sayilar([[['kupa, ', lig(o.kupa)], say(o.kupa)], ['seviye', o.level, `${say(o.xp)} XP`], ['çip', say(o.chips)]]),
      el('dl.ozellik', {}, ikili('Kayıt', tamTarih(o.created)), ikili('Günlük bonus', o.lastBonus ? `${o.streak}. gün, son ${tarih(o.lastBonus)}` : 'hiç almadı')))),
    kart('İşler', { sinif: 'k5' }, dugmeler(p, o, { silinince })),
    kart('Ayrıntılar', { sinif: 'k12' }, kilitli('Maçları, çip hareketleri, arkadaşları, eşyaları, notlar ve şikayet geçmişi.')));
}

function sayfa(p, v, silinince) {
  const o = v.player, c = o.counters ?? {};
  const ust = SEVIYE_XP[o.level] ?? null, taban = SEVIYE_XP[o.level - 1] ?? 0;
  const sonrakiLig = LIGLER[ligNo(o.kupa) + 1];
  const gunler = Array.from({ length: 60 }, (_, i) => gunAnahtari(Date.now() - (59 - i) * 864e5));
  const oynanan = new Map(v.days.map((d) => [d.day, d]));
  return [
    el('div.izgara', {},
      el('section.kart.k7', {}, el('div.yigin', {}, kimlik(o, v), yasakYazisi(o),
        el('dl.ozellik', {},
          ikili('Kayıt', tamTarih(o.created)), ikili('Son giriş', v.online ? 'şu an oyunda' : zaman(o.lastSeen)),
          ikili('Giriş yolu', (o.login ?? []).map((g) => GIRIS[g] ?? g).join(', ') || '—'), ikili('E-posta', o.email ?? 'yok'),
          ikili('Açık oturum', `${o.sessions} cihaz`), ikili('Günlük bonus', o.lastBonus ? `${o.streak}. gün, son ${tarih(o.lastBonus)}` : 'hiç almadı')))),
      kart('İşler', { sinif: 'k5', alt: 'Her iş yönetici günlüğüne yazılır' }, dugmeler(p, o, { silinince }))),
    el('div.izgara', {},
      kart('Oyundaki yeri', { sinif: 'k7' }, sayilar([
        [['kupa, ', lig(o.kupa)], say(o.kupa), sonrakiLig && `${sonrakiLig.ad} için ${sonrakiLig.esik - o.kupa} kupa daha`],
        ['seviye', o.level, ust ? `${say(o.xp - taban)} / ${say(ust - taban)} XP` : 'son seviye'],
        ['çip', say(o.chips)],
        ['el', say(c.el ?? 0), `${say(c.elKazan ?? 0)} kazandı`], ['kazandığı el', `%${oran(c.elKazan ?? 0, c.el)}`, say(c.elKazan ?? 0)],
        ['maç', say(c.mac ?? 0)], ['kazandığı maç', `%${oran(c.macKazan ?? 0, c.mac)}`, say(c.macKazan ?? 0)],
        ['okeyle bitiş', say(c.okeyBitis ?? 0)], ['çiftten bitiş', say(c.ciftBitis ?? 0)], ['elden bitiş', say(c.eldenBitis ?? 0)], ['gönderdiği hediye', say(c.hediye ?? 0)],
      ])),
      kart('Son 60 gün', { sinif: 'k5', alt: `${v.days.length} gün girdi` },
        takvim(gunler, oynanan, (d) => (d ? `${say(d.hands)} el, ${say(d.matches)} maç` : 'girmedi')),
        el('div.olcek', {}, 'az', [0, 1, 2, 3, 4, 5].map((k) => el('i', { stil: { background: `var(--s${k})` } })), 'çok'))),
    el('div.izgara', {},
      kart('Son maçları', { sinif: 'k7' }, macListesi(p, o.id, v.matches)),
      el('div.yigin.k5', {}, notKarti(p, o), arkadaslar(v.friends), gorevler(v.quests))),
    el('div.izgara', {},
      kart('Çipi nereden geldi, nereye gitti', { sinif: 'k5' }, cipOzeti(v.chipReasons)),
      kart('Çip hareketleri', { sinif: 'k7' }, defter(p, o.id))),
    el('div.izgara', {}, esyalar(v), basarimlar(v.achievements)),
    el('div.izgara', {},
      kart('Şikayetler', { sinif: 'k6', alt: 'Hakkındaki ve kendi ettiği' }, v.reports.length ? el('div.yigin', {}, v.reports.map((r) => sikayetKarti(p, r, { kucuk: true, ben: o.id }))) : bos('bayrak', 'Şikayet yok.')),
      kart('Yönetici işlemleri', { sinif: 'k6' }, v.log.length ? el('ol.akis', {}, v.log.map((g) => el('li', {}, el('span.im', {}, simge('kalkan')),
        el('p', {}, IS[g.action] ?? g.action, g.detail && el('span.solgun', {}, `: ${g.detail}`), el('span.kucuk.sonuk', {}, ` ${g.admin ?? ''}`)), zaman(g.at)))) : bos('kalkan', 'Bu oyuncuya hiç işlem yapılmadı.'))),
    v.bugs.length > 0 && el('div.izgara', {}, kart('Bildirdiği hatalar', { sinif: 'k12' }, el('div.yigin', {}, v.bugs.map((b) => hataKarti(p, b))))),
  ];
}

const ikili = (ad, deger) => [el('dt', {}, ad), el('dd', {}, deger)];

function notKarti(p, o) {
  const metin = el('textarea', { id: 'oyuncu-not', maxlength: 1000, 'aria-label': 'Yönetici notu', placeholder: 'Yalnız yöneticiler görür' });
  metin.value = o.note ?? '';
  const kaydet = el('button.dugme.kucuk', { type: 'button', disabled: true, onclick: () => p.hemen('note', { id: o.id, text: metin.value }) }, 'Notu kaydet');
  metin.addEventListener('input', () => (kaydet.disabled = metin.value.trim() === (o.note ?? '').trim()));
  return kart('Not', {}, metin, el('div.dugmeler', { stil: { 'margin-top': '10px', 'justify-content': 'flex-end' } }, kaydet));
}

function arkadaslar(l) {
  const ARK = { istek: 'istek gönderdi', bekliyor: 'cevap bekliyor' };
  return kart('Arkadaşları', { alt: `${l.filter((f) => f.status === 'arkadas').length} kişi` }, l.length ? el('ul.akis.kaydir', {}, l.map((f) => el('li', {}, avatar(f.username, { acik: f.online }),
    el('div', {}, kisiBagi(f.id, f.username), el('div.kucuk.solgun', {}, ARK[f.status] ?? [`${LIGLER[ligNo(f.kupa)].ad}, seviye ${f.level}`, f.skor && `, aralarında ${f.skor.ben}–${f.skor.o}`]))))) : bos('kisiler', 'Arkadaşı yok.'));
}

function gorevler(l) {
  return l.length > 0 && kart('Bugünkü görevleri', {}, el('dl.ozellik', {}, l.map((g) => ikili(g.text, g.progress >= g.target ? el('span.iyi', {}, 'bitti') : `${g.progress}/${g.target}`))));
}

function cipOzeti(l) {
  const ciz = (alan) => cubuklar(l.filter((x) => x[alan] > 0).sort((a, b) => b[alan] - a[alan]).map((x) => ({ ad: SEBEP[x.reason] ?? x.reason, deger: x[alan], not: `${x.count} kez` })), { seri: alan === 'in' ? 0 : 1 });
  const giren = l.some((x) => x.in > 0), cikan = l.some((x) => x.out > 0);
  if (!giren && !cikan) return bos('cip', 'Çip hareketi yok.');
  return [giren && [el('h3.ara-baslik', {}, 'Geldi'), ciz('in')], cikan && [el('h3.ara-baslik', {}, 'Gitti'), ciz('out')]];
}

/// İlk altısı görünür; gerisi istenince (önce eldekiler, sonra sunucudan).
function macListesi(p, id, ilk) {
  const l = akanListe({
    kutu: el('ol'), sayfa: 6, bosu: bos('kupa', 'Kayıtlı maçı yok.'), satir: (m) => macSatiri(m, id),
    getir: async (once) => {
      const eldeki = once ? ilk.filter((m) => m.id < once) : ilk.slice(0, 6);
      return eldeki.length || !once ? eldeki : (await p.sor('matches', { id, before: once })).items;
    },
  });
  l.tazele();
  return l.yer;
}

/// Çip defteri; [kim] verilmezse bütün oyuncular (Ekonomi ekranı).
export function defter(p, id, { sebep, kim } = {}) {
  const l = akanListe({
    kutu: el('tbody'), sayfa: 50, bosu: bos('cip', 'Çip hareketi yok.'),
    getir: async (once) => (await p.sor('ledger', { ...(id && { id }), ...(sebep && { reason: sebep }), ...(once && { before: once }) })).items,
    satir: (x) => el('tr', {},
      kim && el('td', {}, x.accountId ? kisiBagi(x.accountId, x.username) : x.username),
      el('td', {}, SEBEP[x.reason] ?? x.reason, el('div.kucuk.solgun', {}, aciklama(x.reason, x.detail))),
      el('td.sag', {}, el(x.delta >= 0 ? 'span.iyi' : 'span.kotu', {}, isaretli(x.delta)), el('div.kucuk.solgun', {}, say(x.balance))),
      el('td.sag.genis', {}, zaman(x.at))),
  });
  l.yer.prepend(el('div.tasma.akis.kaydir', { tabindex: 0, 'aria-label': 'Çip hareketleri' }, el('table.tablo', {},
    el('thead', {}, el('tr', {}, kim && el('th', { scope: 'col' }, 'Oyuncu'), el('th', { scope: 'col' }, 'Neden'), el('th.sag', { scope: 'col' }, 'Çip, bakiye'), el('th.sag.genis', { scope: 'col' }, 'Zaman'))), l.yer.firstChild)));
  l.tazele();
  return l.yer;
}

function esyalar(v) {
  const takili = new Set(Object.values(v.selected ?? {}));
  return kart('Eşyaları', { sinif: 'k6', alt: `${v.items.length} eşya aldı` }, v.items.length ? el('div.akis.kaydir', {}, tablo(['Eşya', 'Fiyat', 'Aldığı gün'],
    v.items.map((i) => [el('span', {}, ESYA[i.id]?.ad ?? i.id, el('div.kucuk.solgun', {}, ESYA[i.id]?.tur, takili.has(i.id) && ', takılı')), say(ESYA[i.id]?.fiyat), tarih(i.at)]))) : bos('magaza', 'Mağazadan bir şey almadı.'));
}

function basarimlar(l) {
  const var_ = new Set(l);
  return kart('Başarımları', { sinif: 'k6', alt: `${l.length}/${Object.keys(BASARIM).length}` }, el('div.etiketler', {}, Object.entries(BASARIM).map(([k, b]) =>
    etiket(var_.has(k) ? 'iyi' : '', var_.has(k) ? 'tik' : 'kilit', b.ad, b.ne))));
}
