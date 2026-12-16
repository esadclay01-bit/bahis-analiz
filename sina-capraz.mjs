// Bir sayının tahminine öbür sayıların gücü de karışsın mı? Ağırlıklar GEÇEN sezondan öğrenilir, BU sezonda sınanır. node sina-capraz.mjs
import { oku } from './api.mjs';
import { kur, deger, STAT, takimGecen, AYAR } from './site/model.mjs';
if (AYAR.capraz != null) AYAR.capraz = 0;
const V = oku('site/veri.json'), G = oku('veri/gecen.json'), D = STAT.map(s => s.k), dil = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1];
function satirlar(maclar, gt) {
  const oyn = maclar.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1), R = [];
  for (let i = 0; i + 1 < dil.length; i++) { const a = Math.floor(oyn.length * dil[i]), b = Math.floor(oyn.length * dil[i + 1]), M = kur({ d: {}, hg: [], gt, m: oyn.slice(0, a) });
    for (const m of oyn.slice(a, b)) { const B = {}, x = [[], []]; let tam = true;
      for (const k of D) { const z = B[k] = M.beklenen({ ...m, r: '' }, k); if (!z) { tam = false; break; } const s = M.L[m.l].st[k]; x[0].push(Math.log(z.ev / s.Lh)); x[1].push(Math.log(z.dep / s.La)); }
      if (tam) R.push({ m, B, x, y: i >= 4 }); } }
  return R;
}
const onceki = satirlar(G.m), simdi = satirlar(V.m, takimGecen(G.m));
console.log(`öğrenme ${onceki.length} maç (geçen sezon), sınama ${simdi.length} maç (bu sezon)`);
// Poisson regresyonu: log(beklenen) = log(şimdiki hesap) + sabit + Σ w·x ; sabit ev/dep ayrı
function coz(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let j = i; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c]; } } return M.map((r, i) => r[n] / r[i]); }
const X = (r, y, oz) => [y ? 0 : 1, y ? 1 : 0, ...oz.map(j => j < 8 ? r.x[y][j] : r.x[1 - y][j - 8])];
function ogren(R, k, oz, ridge) { let w = Array(oz.length + 2).fill(0);
  for (let t = 0; t < 8; t++) { const n = w.length, H = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j && i > 1 ? ridge : 0)), g = w.map((v, i) => i > 1 ? -ridge * v : 0);
    for (const r of R) for (const y of [0, 1]) { const v = deger(r.m, y, k); if (v == null) continue; const b = r.B[k], x = X(r, y, oz), mu = (y ? b.dep : b.ev) * Math.exp(x.reduce((a, z, i) => a + z * w[i], 0)), f = b.phiT; x.forEach((z, i) => { g[i] += z * (v - mu) / f; x.forEach((q, j) => { H[i][j] += z * q * mu / f; }); }); }
    const d = coz(H, g); w = w.map((v, i) => v + d[i]); }
  return w; }
const ll = (g, p, q, phi) => (g * Math.log(p / q) - (p - q)) / phi;
const yazK = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n); return `${(1000 * o).toFixed(1)}±${(1000 * s).toFixed(1)}${o > 2 * s ? ' *' : o < -2 * s ? ' -' : ''}`; };
const olc = (R, k, oz, w) => R.map(r => { let t = 0; for (const y of [0, 1]) { const v = deger(r.m, y, k); if (v == null) return null; const b = r.B[k], x = X(r, y, oz), q = y ? b.dep : b.ev, p = q * Math.exp(x.reduce((a, z, i) => i > 1 ? a + z * w[i] : a, 0)); t += ll(v, p, q, b.phiT); } return t; });
const ozler = { 'kendi 8': [0, 1, 2, 3, 4, 5, 6, 7], 'kendi+rakip 16': [...Array(16).keys()] };
for (const [ad, oz] of Object.entries(ozler)) for (const ridge of [20, 100, 400]) console.log(`${ad} çekme ${ridge}`.padEnd(28), D.map(k => `${k} ${yazK(olc(simdi, k, oz, ogren(onceki, k, oz, ridge)).filter(v => v != null))}`.padEnd(17)).join(''));
console.log('\nAğırlıklar (16, çekme 100); sütunlar kendi:' + D.join(' ') + ' | rakip:' + D.join(' '));
const A = {}; for (const k of D) { const w = ogren(onceki, k, ozler['kendi+rakip 16'], 100); A[k] = w.slice(2).map(v => Math.round(v * 100) / 100); console.log(k.padEnd(5), A[k].slice(0, 8).join(' '), '|', A[k].slice(8).join(' '));
  const u = olc(simdi, k, ozler['kendi+rakip 16'], w); console.log('      ilk yarı', yazK(u.filter((v, i) => v != null && !simdi[i].y)), ' ikinci yarı', yazK(u.filter((v, i) => v != null && simdi[i].y))); }
console.log('\nmodel.mjs için: export const CAPRAZ=' + JSON.stringify(Object.fromEntries(['su', 'kart', 'ko', 'gol', 'kur'].map(k => [k, A[k]]))) + ';');
// Siteye giren hâliyle (kur → beklenen) aynı maçlarda
if (AYAR.capraz != null) { const eski = simdi; AYAR.capraz = 1; const yeni = satirlar(V.m, takimGecen(G.m)); AYAR.capraz = 0;
  console.log('Sitedeki hâli:', D.map(k => `${k} ${yazK(eski.map((r, i) => { let t = 0; for (const y of [0, 1]) { const v = deger(r.m, y, k); if (v == null) return null; const b = r.B[k], c = yeni[i].B[k]; t += ll(v, y ? c.dep : c.ev, y ? b.dep : b.ev, b.phiT); } return t; }).filter(v => v != null))}`).join('  ')); }
