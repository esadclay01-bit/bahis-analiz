// site/index.html (Claude sayfası için gövde biçiminde) dosyasını tek başına açılan tam bir web sayfasına çevirir: _site/
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tacYap } from './tac-yap.mjs';
const KOK = path.dirname(fileURLToPath(import.meta.url));
const govde = fs.readFileSync(path.join(KOK, 'site/index.html'), 'utf8');
const bas = '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<title>Bahis Analiz · maç istatistiği ve ihtimal</title><meta name="description" content="Avrupa\'nın 18 ligi ve kupası için maç maç şut, korner, kart, faul, ofsayt beklentisi, hakem etkisi ve 10.000 kez oynatılan maç simülasyonu. Her gün kendiliğinden güncellenir.">' +
  '<meta property="og:title" content="Bahis Analiz"><meta property="og:description" content="18 lig ve kupa: maç maç istatistik beklentisi, hakem etkisi, simülasyon. Her gün güncel."><meta property="og:type" content="website"><meta property="og:url" content="https://esadclay01-bit.github.io/bahis-analiz/"><meta name="theme-color" content="#121a21">' +
  '<meta name="robots" content="noindex,nofollow"><style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0}[hidden]{display:none!important}</style></head><body>';
try { tacYap(); } catch (e) { console.log('tac.json yapılamadı:', e.message); } // taç ve kale sekmesi; yapılamazsa site onsuz yayınlanır
fs.mkdirSync(path.join(KOK, '_site'), { recursive: true });
// Model ve grafik dosyalarının adresine sürüm eklenir: telefonda eski model yeni sayfayla karışmasın
const surumlu = ['model.mjs', 'grafik.mjs'].reduce((s, f) => s.replace(`./${f}`, `./${f}?v=${createHash('sha1').update(fs.readFileSync(path.join(KOK, 'site', f))).digest('hex').slice(0, 8)}`), govde);
fs.writeFileSync(path.join(KOK, '_site/index.html'), bas + surumlu + '</body></html>');
for (const f of ['model.mjs', 'grafik.mjs', 'veri.json', 'oyuncu.json', 'karne.json', 'gecen.json', 'tac.json']) if (f !== 'tac.json' || fs.existsSync(path.join(KOK, 'site', f))) fs.copyFileSync(path.join(KOK, 'site', f), path.join(KOK, '_site', f));
console.log('_site hazır');
