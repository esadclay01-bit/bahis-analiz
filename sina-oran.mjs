// Gol 2,5 üst/alt (İngiltere): bahis sitesinin payını ayıklamanın hangi yolu doğru; bizim hesap mı, oranlar mı daha isabetli? node sina-oran.mjs
// Oranlar: github.com/AnishKhetani/premier-league-data (asıl kaynak football-data.co.uk). Yalnız bellekte okunur, kaydedilmez.
import { oku } from './api.mjs';
import { kur, olasilik, takimGecen } from './site/model.mjs';
const csv = async ad => { const r = await fetch(`https://raw.githubusercontent.com/AnishKhetani/premier-league-data/HEAD/data/processed/${ad}.csv`); if (!r.ok) throw new Error(ad + ' ' + r.status); const [b, ...l] = (await r.text()).trim().split(/\r?\n/).map(x => x.split(',')); return l.map(x => Object.fromEntries(b.map((a, i) => [a, x[i]]))); };
const yol = { oransal: (u, a) => 1 / u / (1 / u + 1 / a), fark: (u, a) => 1 / u - (1 / u + 1 / a - 1) / 2, kuvvet: (u, a) => { let x = .5, y = 3; for (let i = 0; i < 50; i++) { const k = (x + y) / 2; if (u ** -k + a ** -k > 1) x = k; else y = k; } return u ** -x; } };
const ks = (p, o) => Math.log(Math.min(.999, Math.max(.001, o ? p : 1 - p)));
const oz = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n; return `${(1000 * o).toFixed(1)}±${(1000 * Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n)).toFixed(1)}`; };
const R = Object.fromEntries((await csv('results')).map(x => [x.match_id, x])), adlar = new Set(), M = (await csv('results_with_odds')).map(x => { for (const k in x) adlar.add(k); const al = s => { const u = +(x[`market_avg_over25${s}`] || x[`pinnacle_over25${s}`] || (!s && x.betbrain_avg_over25)), a = +(x[`market_avg_under25${s}`] || x[`pinnacle_under25${s}`] || (!s && x.betbrain_avg_under25)); return u > 1 && a > 1 ? [u, a] : null; }; const r = R[x.match_id]; return r && { g: r.date.slice(0, 10), h: +r.fthg, a: +r.ftag, o: +r.fthg + +r.ftag > 2.5, ilk: al(''), son: al('_close') }; }).filter(x => x && (x.ilk || x.son));
console.log(M.length, 'oranlı maç', M[0].g, M.at(-1).g, [...adlar].filter(k => /avg.*25/.test(k)).join(' '));
for (const y of ['fark', 'kuvvet']) console.log('payı ayıklama', y, '(oransala göre kazanç x1000)', oz(M.map(m => { const [u, a] = m.son || m.ilk; return ks(yol[y](u, a), m.o) - ks(yol.oransal(u, a), m.o); })));
const es = {}; for (const m of M) (es[`${m.g}|${m.h}-${m.a}`] ??= []).push(m);
const V = oku('site/veri.json'), G = oku('veri/gecen.json'), gt = takimGecen(G.m), sira = l => l.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1), sat = [];
const dil = Array.from({ length: 17 }, (_, i) => .2 + i * .05);
for (const [oyn, ek] of [[sira(G.m), {}], [sira(V.m), { gt }]]) for (let i = 0; i + 1 < dil.length; i++) { const a = Math.floor(oyn.length * dil[i]), b = Math.floor(oyn.length * Math.min(1, dil[i + 1])), K = kur({ d: {}, hg: [], ...ek, m: oyn.slice(0, a) });
  for (const m of oyn.slice(a, b)) { if (m.l !== 39) continue; const x = es[`${new Date(m.t).toLocaleDateString('sv-SE', { timeZone: 'Europe/London' })}|${m.gh}-${m.ga}`], q = K.beklenen({ ...m, r: '' }, 'gol'); if (x?.length === 1 && q) sat.push({ o: x[0].o, s: olasilik(q.top, q.phiM, 2.5).ust, r: yol.oransal(...(x[0].ilk || x[0].son)), c: yol.oransal(...(x[0].son || x[0].ilk)), u: (x[0].ilk || x[0].son)[0], a: (x[0].ilk || x[0].son)[1] }); } }
const ort = h => (sat.reduce((a, x) => a + ks(h(x), x.o), 0) / sat.length).toFixed(4), lo = p => Math.log(p / (1 - p)), li = x => 1 / (1 + Math.exp(-x));
console.log(`\n${sat.length} maç. Log puanı (0'a yakın iyi): hep %50 ${Math.log(.5).toFixed(4)}, bizim ${ort(x => x.s)}, maç öncesi oran ${ort(x => x.r)}, kapanış ${ort(x => x.c)}`);
console.log('bizim - kapanış x1000:', oz(sat.map(x => ks(x.s, x.o) - ks(x.c, x.o))));
for (const w of [.1, .2, .3, .5]) console.log(`oranla harman, bizim pay ${w}: kapanışa göre`, oz(sat.map(x => ks(li(w * lo(x.s) + (1 - w) * lo(x.c)), x.o) - ks(x.c, x.o))));
for (const e of [0, .05, .1]) { const l = []; for (const x of sat) for (const [p, o, t] of [[x.s, x.u, x.o], [1 - x.s, x.a, !x.o]]) if (p * o - 1 > e) l.push(t ? o - 1 : -1); console.log(`"artı %${e * 100}" üstü gösterilen ${l.length} seçenek, 1 birimde ortalama sonuç (x1000): ${l.length ? oz(l) : '-'}`); }
