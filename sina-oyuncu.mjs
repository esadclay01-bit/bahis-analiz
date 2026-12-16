// Oyuncu hesaplarını sınar: node sina-oyuncu.mjs. Her maç yalnız kendinden önceki maçların oyuncu sayılarıyla tahmin edilir.
import fs from 'node:fs';
import { oku, KOK } from './api.mjs';
import { kur, deger, olasilik } from './site/model.mjs';
const V = oku('site/veri.json'), P = Object.assign({}, ...fs.readdirSync(KOK + '/veri/oyuncu').map(f => oku('veri/oyuncu/' + f)));
const oyn = V.m.filter(m => m.s && P[m.i]).sort((a, b) => a.t < b.t ? -1 : 1);
const ST = { of: p => p[6], su: p => p[4], is: p => p[5], fa: p => p[7], kart: p => p[9] + p[10] };
// Oyuncu toplamı takımın resmî sayısını tutuyor mu?
for (const k of Object.keys(ST)) { let a = 0, b = 0; for (const m of oyn) for (const y of [0, 1]) { const v = deger(m, y, k); if (v == null) continue; a += P[m.i][y].reduce((t, p) => t + ST[k](p), 0); b += v; } console.log(`${k}: oyuncuların toplamı / takım sayısı ${(a / b).toFixed(3)}`); }
for (const K of [3, 6, 10, 15]) { // oyuncuyu mevki ortalamasına çeken ağırlık (90 dakika cinsinden)
  const O = {}, mv = {}, gecmis = {}, r = {}, kal = {};
  const hiz = (id, pos, k) => { const o = O[id], mm = mv[pos] || mv.M, g = mm[k] / mm.dk * 90; return o ? (o[k] + K * g) / (o.dk / 90 + K) : g; };
  const kes = [0.4, 0.55, 0.7, 0.85].map(x => Math.floor(oyn.length * x)); let M = null;
  oyn.forEach((m, i) => {
    if (kes.includes(i)) M = kur({ d: {}, hg: [], m: oyn.slice(0, i) });
    for (const y of [0, 1]) { const t = y ? m.a : m.h, ilk = P[m.i][y].filter(p => p[3]);
      if (M && ilk.length === 11 && gecmis[t]?.length >= 4) for (const k of Object.keys(ST)) { const b = M.beklenen({ ...m, r: '' }, k), g = deger(m, y, k); if (!b || g == null) continue; const mu = b[y ? 'dep' : 'ev'];
        const X = l => l.reduce((a, [id, pos]) => a + hiz(id, pos, k), 0), or = X(ilk.map(p => [p[0], p[1]])) / (gecmis[t].reduce((a, l) => a + X(l), 0) / gecmis[t].length);
        for (const al of [0.25, 0.5, 0.75, 1]) { const c = or ** al, x = (r[k + al] ??= []); x.push((g * Math.log(c) - mu * (c - 1)) / b.phiT); }
        (r[k + 'or'] ??= []).push(or);
        for (const p of ilk) { const o = O[p[0]]; if (!o || o.ilk < 4) continue; const s = M.L[m.l].st[k], rk = s.T[y ? m.h : m.a].savunma, mp = hiz(p[0], p[1], k) * (o.ilkDk / o.ilk) / 90 * rk * (y ? s.La : s.Lh) / s.Lm;
          for (const c of k === 'su' ? [0.5, 1.5, 2.5] : k === 'fa' ? [0.5, 1.5] : [0.5]) { const q = olasilik(mp, 1, c).ust, d = ((kal[`${k} ${c}`] ??= {})[Math.min(9, Math.floor(q * 10))] ??= [0, 0, 0]); d[0] += q; d[1] += ST[k](p) > c; d[2]++; } } } }
    for (const y of [0, 1]) { const t = y ? m.a : m.h; (gecmis[t] ??= []).push(P[m.i][y].filter(p => p[3]).map(p => [p[0], p[1]]));
      for (const p of P[m.i][y]) { const o = (O[p[0]] ??= { dk: 0, ilk: 0, ilkDk: 0, of: 0, su: 0, is: 0, fa: 0, kart: 0 }), v = (mv[p[1]] ??= { dk: 0, of: 0, su: 0, is: 0, fa: 0, kart: 0 }); o.dk += p[2]; v.dk += p[2]; if (p[3]) { o.ilk++; o.ilkDk += p[2]; } for (const k of Object.keys(ST)) { o[k] += ST[k](p); v[k] += ST[k](p); } } }
  });
  console.log(`\nK=${K}`); for (const k of Object.keys(ST)) console.log(' kadro', k.padEnd(5), [0.25, 0.5, 0.75, 1].map(al => { const l = r[k + al], n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0)) / n; return `üs ${al}: ${(1000 * o).toFixed(1)}±${(1000 * s).toFixed(1)}`; }).join('  '), `(${r[k + 'or'].length}; oran yayılımı ${Math.sqrt(r[k + 'or'].reduce((a, x) => a + (x - 1) ** 2, 0) / r[k + 'or'].length).toFixed(2)})`);
  if (K === 6 || K === 10) for (const [a, d] of Object.entries(kal)) console.log(' oyuncu', a.padEnd(8), Object.entries(d).map(([q, x]) => `${Math.round(100 * x[0] / x[2])}→${Math.round(100 * x[1] / x[2])} (${x[2]})`).join('  '));
}
