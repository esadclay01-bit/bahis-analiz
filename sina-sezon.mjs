// Sezon sonu simülasyonu geçen sezonun ortasında kurulsaydı, dedikleri çıkar mıydı? node sina-sezon.mjs
import { oku } from './api.mjs';
import { kur, sezonSim } from './site/model.mjs';
const G = oku('veri/gecen.json'), L = {}; for (const m of G.m) if (m.gh != null && (!m.w || /^Regular/.test(m.w))) (L[m.l] ??= []).push(m);
for (const oran of [0.4, 0.65]) for (const s of [0, 0.05, 0.1, 0.15, 0.2]) { const kal = {}, puan = {};
  for (const [l, hepsi] of Object.entries(L)) { const mac = hepsi.sort((a, b) => a.t < b.t ? -1 : 1), kes = Math.floor(mac.length * oran), once = mac.slice(0, kes), n = new Set(mac.map(m => m.h)).size;
    const M = kur({ d: {}, hg: [], m: once.filter(m => m.s) }), r = sezonSim(mac.map((m, i) => i < kes ? m : { ...m, gh: null, ga: null }), M, { N: 2000, s }), son = sezonSim(mac, M, { N: 1 }); if (!r) { console.log('eksik', l); continue; }
    const yer = Object.fromEntries(son.T.map(x => [x.t, x.yer.indexOf(Math.max(...x.yer))]));
    for (const x of r.T) for (const [ad, f] of [['ilk', i => i === 0], ['ilk4', i => i < 4], ['son3', i => i >= n - 3]]) { const p = x.yer.reduce((a, v, i) => a + (f(i) ? v : 0), 0), o = f(yer[x.t]) ? 1 : 0;
      const k = (kal[ad] ??= Array.from({ length: 5 }, () => [0, 0, 0]))[Math.min(4, Math.floor(p * 5))]; k[0] += p; k[1] += o; k[2]++; (puan[ad] ??= []).push(Math.log(Math.max(.002, o ? p : 1 - p))); } }
  console.log(`sezonun %${oran * 100}'i, oynama ${s}`.padEnd(30), Object.keys(kal).map(a => `${a}: puan ${(puan[a].reduce((x, y) => x + y, 0) / puan[a].length).toFixed(4)} dedi/oldu ${kal[a].map(k => k[2] ? `${Math.round(100 * k[0] / k[2])}/${Math.round(100 * k[1] / k[2])}(${k[2]})` : '–').join(' ')}`).join(' | ')); }
