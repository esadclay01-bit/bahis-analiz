// Maç sonucu: gol tahmininden çıkan ev / beraberlik / deplasman ihtimalleri doğru mu, düşük skor düzeltmesi (Dixon-Coles) gerekir mi? node sina-sonuc.mjs
import { oku } from './api.mjs';
import { kur, takimGecen } from './site/model.mjs';
const V = oku('site/veri.json'), G = oku('veri/gecen.json'), dil = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1];
const poi = mu => { const l = [Math.exp(-mu)]; for (let i = 1; i < 12; i++) l.push(l[i - 1] * mu / i); return l; };
const sonuc = (a, b, rho) => { const x = poi(a), y = poi(b), o = [0, 0, 0]; let t = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const d = i + j === 0 ? 1 - a * b * rho : i === 0 && j === 1 ? 1 + a * rho : i === 1 && j === 0 ? 1 + b * rho : i === 1 && j === 1 ? 1 - rho : 1, p = x[i] * y[j] * d; t += p; o[i > j ? 0 : i === j ? 1 : 2] += p; } return o.map(v => v / t); };
for (const [ad, maclar, gt] of [['geçen sezon', G.m, undefined], ['bu sezon', V.m, takimGecen(G.m)]]) {
  const oyn = maclar.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1), R = [];
  for (let i = 0; i + 1 < dil.length; i++) { const a = Math.floor(oyn.length * dil[i]), b = Math.floor(oyn.length * dil[i + 1]), M = kur({ d: {}, hg: [], gt, m: oyn.slice(0, a) }); for (const m of oyn.slice(a, b)) { const z = M.beklenen({ ...m, r: '' }, 'gol'); if (z) R.push([m, z]); } }
  const g = [0, 0, 0]; let gb = 0; for (const [m] of R) { g[m.gh > m.ga ? 0 : m.gh === m.ga ? 1 : 2]++; gb += m.gh === m.ga && m.gh < 2; }
  console.log(`${ad}, ${R.length} maç. Gerçek ev/ber/dep: ${g.map(v => (100 * v / R.length).toFixed(1)).join(' / ')}`);
  for (const rho of [0, -.03, -.06, -.1, -.13]) { const o = [0, 0, 0], l = [], kal = Array.from({ length: 10 }, () => [0, 0, 0]); for (const [m, z] of R) { const p = sonuc(z.ev, z.dep, rho), p0 = sonuc(z.ev, z.dep, 0), s = m.gh > m.ga ? 0 : m.gh === m.ga ? 1 : 2; p.forEach((v, i) => { o[i] += v; const k = kal[Math.min(9, Math.floor(v * 10))]; k[0] += v; k[1] += i === s; k[2]++; }); l.push(Math.log(p[s] / p0[s])); }
    const n = l.length, ort = l.reduce((a, b) => a + b, 0) / n, se = Math.sqrt(l.reduce((a, b) => a + (b - ort) ** 2, 0) / n / n);
    console.log(`  düzeltme ${rho}: ${o.map(v => (100 * v / n).toFixed(1)).join(' / ')}  kazanç x1000 ${(1000 * ort).toFixed(1)}±${(1000 * se).toFixed(1)}`, rho ? '' : '| dedi/oldu ' + kal.filter(k => k[2] > 30).map(k => `${Math.round(100 * k[0] / k[2])}/${Math.round(100 * k[1] / k[2])}`).join(' ')); }
}
