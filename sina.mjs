// Modeli gerçek veriyle sınar: node sina.mjs
// Geçmiş maçların ilk yarısıyla kurulan model, kalan maçlarda "üst" olasılıklarını ne kadar doğru veriyor?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.dirname(fileURLToPath(import.meta.url));
import { kur, olasilik, marj, deger, toplam, hakemBirlestir, STAT } from './site/model.mjs';
const V = JSON.parse(fs.readFileSync(path.join(KOK, 'site/veri.json'), 'utf8'));
hakemBirlestir(V);

// 1) Temel hesaplar
const o = olasilik(2.5, 1, 2.5);
console.log('Poisson ort 2,5, çizgi 2,5 → üst', o.ust.toFixed(3), '(beklenen 0,456)');
console.log('marj 1,85/1,85 →', marj(1.85, 1.85).marj.toFixed(4), '(beklenen 0,0811)');

// 2) Zaman sıralı sınama: maçların ilk %60'ı ile kur, kalan %40'ta ölç
const oyn = V.m.filter(m => m.s), kes = Math.floor(oyn.length * 0.6);
const M = kur({ ...V, m: oyn.slice(0, kes) });
console.log(`\n${oyn.length} maç; ilk ${kes} ile kuruldu, son ${oyn.length - kes} maçta ölçüldü`);
console.log('istatistik | kapsam | yayılım | ort. gerçek / ort. beklenen | tahmin dilimi: gerçekleşen üst oranı (maç)');
for (const { k, ad } of STAT) for (const kapsam of ['ev', 'top']) {
  let sg = 0, sb = 0, n = 0, phi = 0; const dilim = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (const m of oyn.slice(kes)) {
    const b = M.beklenen(m, k); if (!b) continue;
    const g = kapsam === 'ev' ? deger(m, 0, k) : toplam(m, k); if (g == null) continue;
    const cizgi = Math.floor(b[kapsam]) + 0.5, p = M.secenek(m, k, kapsam, cizgi).ust;
    sg += g; sb += b[kapsam]; n++; phi = kapsam === 'top' ? b.phiM : b.phiT;
    const d = dilim[p < 0.4 ? 0 : p < 0.5 ? 1 : p < 0.6 ? 2 : 3]; d[0] += g > cizgi; d[1]++;
  }
  console.log(`${ad.padEnd(13)}| ${kapsam.padEnd(3)} | ${phi.toFixed(2)} | ${(sg / n).toFixed(2)} / ${(sb / n).toFixed(2)} | ` +
    ['<%40', '%40-50', '%50-60', '>%60'].map((e, i) => `${e}: ${dilim[i][1] ? Math.round(100 * dilim[i][0] / dilim[i][1]) + '%' : '–'} (${dilim[i][1]})`).join('  '));
}

// 3) Ortadan uzak çizgiler: yayılım yanlışsa burada görünür. Beklenenin belli oranda altındaki ve üstündeki çizgide model / gerçek
console.log('\nUzak çizgiler (model üst ihtimali / gerçekleşen)  toplam: beklenenin %75\'i, %125\'i | takım: %70, %130');
for (const { k, ad } of STAT) { const r = [];
  for (const [kapsamlar, katlar] of [[['top'], [0.75, 1.25]], [['ev', 'dep'], [0.7, 1.3]]]) for (const kat of katlar) { let p = 0, g = 0, n = 0;
    for (const m of oyn.slice(kes)) for (const ks of kapsamlar) { const b = M.beklenen(m, k), v = ks === 'top' ? toplam(m, k) : deger(m, ks === 'ev' ? 0 : 1, k); if (!b || v == null) continue;
      const c = Math.floor(b[ks] * kat) + 0.5; p += M.secenek(m, k, ks, c).ust; g += v > c; n++; }
    r.push(`${Math.round(100 * p / n)}/${Math.round(100 * g / n)}`); }
  console.log(ad.padEnd(17), r[0].padEnd(8), r[1].padEnd(8), '|', r[2].padEnd(8), r[3].padEnd(8), ' yayılım', Object.values(M.L).map(l => l.st[k].phiM.toFixed(1)).join(' ')); }
