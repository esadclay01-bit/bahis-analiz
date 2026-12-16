// Hakem katsayısının ağırlığını sınar: node sina-hakem.mjs
// KH: az maçlı hakemi ortalama hakeme çeken ağırlık (maç sayısı cinsinden). Sonraki maçları en iyi tahmin eden değer seçilir.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.dirname(fileURLToPath(import.meta.url));
import { kur, toplam, hakemBirlestir } from './site/model.mjs';
const V = JSON.parse(fs.readFileSync(path.join(KOK, 'site/veri.json'), 'utf8')); hakemBirlestir(V);
const oyn = V.m.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1);
const AG = [2, 5, 10, 20, 30, 50, 100];
for (const k of ['kart', 'fa', 'of']) {
  const top = AG.map(() => ({ s: 0, s2: 0 })); let n = 0;
  for (const [a, b] of [[0.4, 0.6], [0.6, 0.8], [0.8, 1]]) { // her dilim, kendinden önceki maçlarla kurulan modelle tahmin edilir
    const M = kur({ ...V, d: {}, m: oyn.slice(0, Math.floor(oyn.length * a)) });
    for (const m of oyn.slice(Math.floor(oyn.length * a), Math.floor(oyn.length * b))) {
      const g = toplam(m, k), t = M.beklenen({ ...m, r: '' }, k), h = M.hakem[m.r]?.st[k]; if (g == null || !t || !h || h.n < 3) continue; n++;
      AG.forEach((K, i) => { const o = h.b / h.n, c = (h.t + K * o) / (h.b + K * o), d = (g * Math.log(c) - t.top * (c - 1)) / t.phiM; top[i].s += d; top[i].s2 += d * d; });
    } }
  console.log(k.padEnd(5), n + ' maç  kazanç (maç başına x1000, + iyi):', AG.map((K, i) => { const x = top[i], o = x.s / n; return `KH=${K}: ${(1000 * o).toFixed(1)}±${(1000 * Math.sqrt((x.s2 / n - o * o) / n)).toFixed(1)}`; }).join('  '));
}
