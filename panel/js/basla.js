import { canliKaynak } from './baglanti.js';
import { girisEkrani } from './giris.js';
import { baslat } from './panel.js';

baslat(canliKaynak(), { giris: girisEkrani });
