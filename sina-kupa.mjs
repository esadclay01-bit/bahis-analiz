// Avrupa kupası maçında takımın ülke ligindeki gücü (lig seviyesine göre düzeltilmiş) başlangıç noktası olursa sonraki maçlar daha iyi tahmin ediliyor mu?
// Ayar geçen sezondan öğrenilir (ülke ligi gücü → kupa gücü), bu sezonun kupa maçlarında sırayla sınanır. node sina-kupa.mjs
import { oku } from './api.mjs';
import { kur, deger, STAT, KUPA_LIG, takimGecen } from './site/model.mjs';
import { ulkeGucu, ogren } from './kupa.mjs';
const V = oku('site/veri.json'), G = oku('veri/gecen.json');
const kupaMi = m => KUPA_LIG.has(m.l), DIGER = 'diğer';

const P = ogren(G.m);
console.log('β (hücum/savunma):', STAT.map(({ k }) => `${k} ${P[k + 0].beta.toFixed(2)}/${P[k + 1].beta.toFixed(2)}`).join('  '));
console.log('lig seviyesi (şut hücum):', Object.entries(P.su0.lig).map(([l, v]) => `${V.lig[l] || l} ${v.toFixed(2)}`).join(', '));

// Bu sezon: kupa maçları sırayla; her dilimde yalnız önceki maçlar bilinir
const gt0 = takimGecen(G.m), kupaMac = V.m.filter(m => m.s && kupaMi(m)).sort((a, b) => a.t < b.t ? -1 : 1), ulke = V.m.filter(m => m.s && !kupaMi(m));
const dil = [0.17, 0.34, 0.5, 0.67, 0.84, 1];
function yuru(tur) {
  const r = [];
  for (let i = 0; i + 1 < dil.length; i++) {
    const a = Math.floor(kupaMac.length * dil[i]), b = Math.floor(kupaMac.length * dil[i + 1]), z = kupaMac[a].t;
    const U = ulkeGucu(ulke.filter(m => m.t < z)), gt = JSON.parse(JSON.stringify(gt0));
    if (tur) for (const c of KUPA_LIG) for (const m of kupaMac.slice(0, b)) if (m.l === c) for (const t of [m.h, m.a]) {
      const u = U[t], eski = gt[c]?.[t]; if (tur === 'yoksa' && eski) continue;
      const g = {}; for (const { k } of STAT) g[k] = [0, 1].map(y => { const p = P[k + y], v = Math.exp(p.beta * (u ? u[k][y] : 0) + (p.lig[u ? u.lig : DIGER] ?? p.lig[DIGER]) + p.kupa[c]);
        return tur === 'ortala' && eski ? Math.sqrt(v * eski[k][y]) : v; });
      (gt[c] ??= {})[t] = g; }
    const M = kur({ d: {}, hg: [], gt, m: [...ulke, ...kupaMac.slice(0, a)] });
    for (const m of kupaMac.slice(a, b)) r.push([m, Object.fromEntries(STAT.map(({ k }) => [k, M.beklenen({ ...m, r: '' }, k)]))]);
  }
  return r;
}
const ll = (g, p, q, phi) => (g * Math.log(p / q) - (p - q)) / phi;
const yazK = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n); return `${(1000 * o).toFixed(0)}±${(1000 * s).toFixed(0)}`; };
const t0 = yuru('');
console.log(`${t0.length} kupa maçı sınandı. Sayı: 1000 maç başına iyileşme (artı iyi, ± belirsizlik)`);
for (const [tur, ad] of [['hepsi', 'ülke ligi gücü (herkes)'], ['yoksa', 'yalnız geçen sezonu olmayana'], ['ortala', 'ikisinin ortası']]) {
  const t = yuru(tur);
  console.log(ad.padEnd(30), STAT.map(({ k }) => { const l = []; t.forEach(([m, b], i) => { const x = b[k], y = t0[i][1][k], g = deger(m, 0, k), h = deger(m, 1, k);
    if (x && y && g != null && h != null) l.push(ll(g, x.ev, y.ev, y.phiT) + ll(h, x.dep, y.dep, y.phiT)); }); return `${k} ${yazK(l)}`; }).join('  '));
}
