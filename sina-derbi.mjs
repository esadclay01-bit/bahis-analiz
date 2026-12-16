// Derbi hesabını geçmiş derbilerle sınar: node sina-derbi.mjs
// Soru 1: derbilerde sayılar lig ortalamasından farklı mı?
// Soru 2: iki takımın önceki maçlarının ortalaması, bir sonraki derbiyi lig ortalamasından daha iyi tahmin ediyor mu?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.dirname(fileURLToPath(import.meta.url));
import { kur, toplam, hakemBirlestir, STAT } from './site/model.mjs';
const V = JSON.parse(fs.readFileSync(path.join(KOK, 'site/veri.json'), 'utf8'));
hakemBirlestir(V);
const M = kur({ ...V, d: {} });
const ligi = {}; for (const m of V.m) { ligi[m.h] = m.l; }
const ort = l => l.reduce((a, b) => a + b, 0) / l.length;

console.log('istatistik | derbi/lig oranı (maç) | ortalama hata: lig ort. | önceki derbiler | harman k=1 | k=3 | k=6 | (sınanan maç)');
for (const { k, ad } of STAT) {
  const oran = [], hata = { lig: [], onceki: [], 1: [], 3: [], 6: [] };
  for (const [cift, rows] of Object.entries(V.d || {})) {
    const lg = M.L[ligi[+cift.split('-')[0]]]; if (!lg) continue;
    if (!rows.some(x => toplam(x, k) != null)) continue; // kaleci kurtarışı eski derbilerde yok
    const taban = lg.st[k].Lh + lg.st[k].La;
    const l = rows.filter(x => k === 'gol' || x.s).sort((a, b) => a.t < b.t ? -1 : 1).map(x => toplam(x, k)).filter(v => v != null);
    for (const v of l) oran.push(v / taban);
    for (let i = 3; i < l.length; i++) {
      const once = l.slice(0, i), o = ort(once), g = l[i];
      hata.lig.push(Math.abs(g - taban)); hata.onceki.push(Math.abs(g - o));
      for (const kk of [1, 3, 6]) hata[kk].push(Math.abs(g - (once.length * o + kk * taban) / (once.length + kk)));
    }
  }
  console.log(`${ad.padEnd(13)}| ${ort(oran).toFixed(2)} (${oran.length}) | ${ort(hata.lig).toFixed(2)} | ${ort(hata.onceki).toFixed(2)} | ${ort(hata[1]).toFixed(2)} | ${ort(hata[3]).toFixed(2)} | ${ort(hata[6]).toFixed(2)} | (${hata.lig.length})`);
}
