// GİRİŞ EKRANI (yalnız gerçek panelde; örnek sayfaya girmez).
import { el, simge, alan } from './parca.js';

export function girisEkrani(kaynak) {
  const hata = el('p.kotu', { role: 'alert' }, kaynak.hata);
  const ad = el('input', { id: 'ad', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true });
  const sifre = el('input', { id: 'sifre', name: 'password', type: 'password', autocomplete: 'current-password', required: true });
  const dugmeler = [];
  async function dene(is) {
    hata.textContent = '';
    for (const d of dugmeler) d.disabled = true;
    try {
      await is();
    } catch (e) {
      hata.textContent = e.message;
      for (const d of dugmeler) d.disabled = false;
    }
  }
  const oyun = kaynak.oyunOturumu();
  const oyundan = oyun && el('button.dugme.altin', { type: 'button', onclick: () => dene(kaynak.oyundanGir) }, simge('oyna'), `${oyun.ad} olarak gir`);
  const gir = el(`button.dugme${oyun ? '' : '.altin'}`, { type: 'submit' }, 'Giriş yap');
  dugmeler.push(gir, ...(oyundan ? [oyundan] : []));
  return el('main.giris', {}, el('div.giris-kart', {},
    el('div', {}, el('h1', {}, '101 Dayama'), el('p.solgun', {}, 'Yönetim paneli')), hata,
    oyundan, oyundan && el('p.kucuk.solgun', {}, 'Bu tarayıcıda oyunda açık olan hesap.'), oyundan && el('div.ya', {}, 'ya da'),
    el('form', { onsubmit: (e) => { e.preventDefault(); dene(() => kaynak.giris(ad.value.trim(), sifre.value)); } },
      alan('Kullanıcı adı', ad), alan('Şifre', sifre), gir)));
}
