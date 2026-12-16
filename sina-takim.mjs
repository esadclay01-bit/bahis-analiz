// Takım ağırlığını (KS) sınar, yüksek ofsayt beklentisi tutuyor mu bakar: node sina-takim.mjs  (her dilim, kendinden önceki maçlarla tahmin edilir)
import { kur, deger, STAT, KS } from './site/model.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.dirname(fileURLToPath(import.meta.url));
const V = JSON.parse(fs.readFileSync(path.join(KOK, 'site/veri.json'), 'utf8'));
const oyn = V.m.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1);
for (const ag of ['sitedeki', 5, 10, 15, 20, 30]) {
  if (ag !== 'sitedeki') for (const k in KS) KS[k] = ag;
  const kova = [[0, 2], [2, 2.5], [2.5, 3], [3, 99]].map(a => ({ a, b: 0, g: 0, n: 0 })), kazanc = {}; let n = 0;
  for (const [a, b] of [[0.4, 0.6], [0.6, 0.8], [0.8, 1]]) { const M = kur({ ...V, d: {}, m: oyn.slice(0, Math.floor(oyn.length * a)) });
    for (const m of oyn.slice(Math.floor(oyn.length * a), Math.floor(oyn.length * b))) { for (const { k } of STAT) { const t = M.beklenen(m, k); if (!t) continue; const L = M.L[m.l].st[k];
      for (const y of [0, 1]) { const g = deger(m, y, k), mu = y ? t.dep : t.ev, l0 = y ? L.La : L.Lh; if (g == null) continue; kazanc[k] = (kazanc[k] || 0) + g * Math.log(mu / l0) - (mu - l0);
        if (k === 'of') { n++; const q = kova.find(q => mu >= q.a[0] && mu < q.a[1]); q.b += mu; q.g += g; q.n++; } } } } }
  console.log(`KS=${ag}`.padEnd(12), kova.map(q => `${q.a[0]}-${q.a[1] === 99 ? '+' : q.a[1]}: ${(q.b / q.n).toFixed(2)} → ${(q.g / q.n).toFixed(2)} (${q.n})`).join('  '), '| kazanç x1000', Object.entries(kazanc).map(([k, v]) => `${k} ${(1000 * v / n).toFixed(0)}`).join(' '));
}
