// MASALAR (şu an açık olanlar) ve MAÇLAR (bitenler).
// Süren masada kimsenin eli ve sohbeti görünmez: sunucu göndermiyor.
import { el, simge, say, isaretli, yukle, kart, pencere, secim, bos, zaman, sure, akanListe, degistir } from './parca.js';
import { masaTuru, etiket, kisiBagi, ligNo, LIGLER } from './sozluk.js';

let suzgec = 'hepsi';
const SUZ = { hepsi: ['Hepsi', () => true], suren: ['Süren', (m) => m.running], bekleyen: ['Bekleyen', (m) => !m.running], acik: ['Açık', (m) => m.public], ozel: ['Arkadaş', (m) => !m.public] };

export function masalar(p) {
  const yer = el('div'), suzYeri = el('div.arac');
  let son = [];
  const ciz = () => {
    const l = son.filter(SUZ[suzgec][1]);
    return l.length ? el('div.masalar', {}, l.map((m) => masaKarti(p, m)))
      : kart('Açık masa yok', {}, bos('masa', son.length ? 'Bu süzgece uyan masa yok.' : 'Biri masa açınca burada görünür.'));
  };
  const tazele = yukle(yer, () => p.sor('tables'), ({ items }) => {
    son = items;
    const oturan = items.reduce((t, m) => t + m.seats.filter((s) => s.state === 'here').length, 0);
    degistir(suzYeri, secim('Süzgeç', Object.entries(SUZ).map(([k, [ad, f]]) => [k, `${ad} ${items.filter(f).length}`]), suzgec, (k) => {
      suzgec = k;
      degistir(yer, ciz());
    }, true), el('span.solgun', {}, `${oturan} kişi oturuyor`));
    return ciz();
  });
  p.tekrarla(6000, () => !document.querySelector('dialog[open]') && tazele());
  return { govde: el('div', {}, suzYeri, yer), tazele };
}

function masaKarti(p, m) {
  const koltuk = (s, i) => {
    const bot = s.state === 'bot';
    const sirada = m.turn === i;
    const ic = [
      el('span.ad.tek', {}, bot && !m.running ? 'boş' : s.name),
      !(bot && !m.running) && el('span.alt', {}, m.running ? [say(s.score), s.opened && ' · açtı', s.state === 'away' && ' · koptu']
        : s.kupa != null ? `${LIGLER[ligNo(s.kupa)].ad} ${s.kupa}` : 'oturuyor'),
    ];
    const ozellik = { stil: { 'grid-area': `k${i}` }, title: sirada ? 'sıra onda' : null };
    return bot ? el('div.koltuk.bot', ozellik, ic)
      : el(`button.koltuk${sirada ? '.sira' : ''}`, { type: 'button', ...ozellik, onclick: () => koltukPenceresi(p, m, s, i) }, ic);
  };
  return el('section.kart.masa', {},
    el('header', {}, el('span.kod', {}, m.code), etiket(m.public ? 'iyi' : '', m.public ? null : 'kilit', m.public ? 'açık masa' : 'arkadaş masası'),
      el('button.dugme.ince.kucuk', { type: 'button', stil: { 'margin-left': 'auto' }, 'aria-label': `${m.code} masasını kapat`, onclick: () => masaKapat(p, m) }, simge('kapat'), 'Kapat')),
    el('div.cuha', {}, m.seats.map(koltuk),
      el('div.orta', {}, el('b', {}, m.running ? (m.over ? 'Maç bitti' : `El ${m.round}/${m.rounds}`) : 'Bekliyor'),
        m.running ? m.startedAt && sure(Date.now() - Date.parse(m.startedAt)) : `${m.rounds} el`)),
    el('div.etiketler', { stil: { 'margin-top': '12px' } }, masaTuru(m).map((t) => etiket('', null, t)), !masaTuru(m).length && etiket('', null, 'Düz oyun')));
}

function koltukPenceresi(p, m, s, i) {
  const atabilir = p.kaynak.destekler('kick');
  const neden = el('input', { id: 'cikar-neden', maxlength: 200, autocomplete: 'off', placeholder: 'Yönetici seni masadan çıkardı' });
  pencere({
    baslik: s.name, dugme: atabilir && 'Masadan çıkar', tehlike: true,
    icerik: [
      el('p.solgun', {}, `${m.code} masasında${m.running ? `, puanı ${say(s.score)}` : ''}${s.level ? `, seviye ${s.level}` : ''}.`),
      s.id ? el('a.dugme', { href: `#oyuncu-${s.id}` }, simge('kisi'), 'Oyuncunun sayfası') : el('p.sonuc', {}, 'Girişsiz oynuyor, hesabı yok.'),
      atabilir && el('label.alan', {}, el('span', {}, 'Çıkarırsan oyuncunun göreceği yazı'), neden),
      atabilir && m.running && el('p.sonuc', {}, 'Yerine bot geçer, maç sürer. Çıkan kişi maçı bırakmış sayılmaz.'),
    ],
    gonder: () => p.yap('kick', { code: m.code, seat: i, reason: neden.value.trim() || undefined }),
  });
}

function masaKapat(p, m) {
  pencere({
    baslik: `${m.code} masası kapansın mı?`, dugme: 'Masayı kapat', tehlike: true,
    icerik: el('p.sonuc', {}, m.running ? 'Süren maç biter, kimsenin kupası değişmez. Oturanlar "Masa yönetici tarafından kapatıldı" yazısını görür.' : 'Oturanlar "Masa yönetici tarafından kapatıldı" yazısını görür.'),
    gonder: () => p.yap('closeTable', { code: m.code }),
  });
}

// ── MAÇLAR ───────────────────────────────────────────────────────────
const KOLTUK = { bot: 'Bot', misafir: 'Girişsiz oyuncu', oyuncu: 'Silinmiş hesap', sonradan: 'Sonradan oturan' };

/// [ben]: bu oyuncunun koltuğu öne çıkar.
export function macSatiri(m, ben) {
  const sirali = [...m.seats].sort((a, b) => a.place - b.place || a.seat - b.seat);
  return el('li.mac', {},
    el('div.bas', {}, el('b', {}, m.room), el('span', {}, m.public ? 'açık masa' : 'arkadaş masası'), masaTuru(m).map((t) => etiket('', null, t)),
      m.finished ? el('span', {}, `${m.rounds} el, ${sure(Date.parse(m.endedAt) - Date.parse(m.startedAt))}`) : etiket('uyari', null, `yarıda kaldı, ${m.played}/${m.rounds} el`), zaman(m.endedAt)),
    el('ol', {}, sirali.map((s) => el(`li${m.finished && s.place === 1 ? '.birinci' : ''}${ben && s.id === ben ? '.ben' : ''}`, {},
      el('span.yer', { 'aria-label': `${s.place}. sırada` }, m.finished ? s.place : '–'),
      el('span.tek', {}, s.name ? kisiBagi(s.id, s.name) : el('span.solgun', {}, KOLTUK[s.kind])),
      el('span.alt', {}, `${say(s.score)} puan`, s.trophies ? el(s.trophies > 0 ? 'span.kupa.iyi' : 'span.kupa.kotu', { title: 'kupa' }, isaretli(s.trophies), simge('kupa')) : null, s.quit && ' · bıraktı', s.kind === 'sonradan' && s.name && ' · sonradan')))));
}

export function maclar(p) {
  const l = akanListe({
    kutu: el('ol'), sayfa: 30, bosu: bos('kupa', 'Maç kaydı sunucu güncellendikten sonra biten ilk maçla başlar.'),
    getir: async (once) => (await p.sor('matches', once ? { before: once } : {})).items, satir: (m) => macSatiri(m),
  });
  return { govde: kart('Biten maçlar', { alt: 'En yenisi üstte, en çok 400 gün saklanır' }, l.yer), tazele: l.tazele };
}
