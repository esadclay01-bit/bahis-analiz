// GitHub'daki açık modellerden alınan fikirler sonraki maçları daha iyi tahmin ettiriyor mu? node sina-github.mjs
// rakip: takım gücü, oynadığı rakiplerin gücüne ve ev/deplasman dengesine göre düzeltilir (penaltyblog, Dixon-Coles'un ortak hesabı)
// capraz: bir sayının gücüne başka bir sayının gücü karışır · elo: iki sezonluk Elo farkı · top: topla oynama payı
import { oku } from './api.mjs';
import { kur, deger, xgDeger, AYAR, KS, KSG, STAT, takimGecen } from './site/model.mjs';
const V = oku('site/veri.json'), G = oku('veri/gecen.json'), gt = takimGecen(G.m), D = STAT.map(s => s.k);
const oyn = V.m.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1), dil = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1];
// Elo: geçen sezon + bu sezon, maç maç; her maçın önündeki fark saklanır
const elo = {}, eloF = {};
for (const m of [...G.m, ...V.m].filter(m => m.gh != null).sort((a, b) => a.t < b.t ? -1 : 1)) {
  const h = elo[m.h] ??= 1500, a = elo[m.a] ??= 1500, f = h + 60 - a, b = 1 / (1 + 10 ** (-f / 400)), s = m.gh > m.ga ? 1 : m.gh < m.ga ? 0 : .5, d = 20 * Math.log(1 + Math.abs(m.gh - m.ga) || 2) * (s - b);
  eloF[m.i] = h - a; elo[m.h] += d; elo[m.a] -= d;
}
const dilim = []; for (let i = 0; i + 1 < dil.length; i++) { const a = Math.floor(oyn.length * dil[i]), b = Math.floor(oyn.length * dil[i + 1]); dilim.push([oyn.slice(0, a), oyn.slice(a, b)]); }
const modeller = dilim.map(([once]) => kur({ d: {}, hg: [], gt, m: once }));
// Rakibe göre düzeltilmiş güçler
function duzelt(once, tur) {
  const L = {}; for (const m of once) (L[m.l] ??= []).push(m);
  const o = {};
  for (const [l, hepsi] of Object.entries(L)) for (const k of D) {
    const mac = hepsi.filter(m => deger(m, 0, k) != null && deger(m, 1, k) != null); if (!mac.length) continue;
    let xt = 0, go = 0; if (k === 'gol') for (const m of mac) { const x = xgDeger(m, 0), y = xgDeger(m, 1); if (x != null && y != null) { xt += x + y; go += m.gh + m.ga; } }
    const olc = (m, y) => { const v = deger(m, y, k), x = xt ? xgDeger(m, y) : null; return x == null ? v : AYAR.xg * x * go / xt + (1 - AYAR.xg) * v; };
    const n = mac.length, Lh = mac.reduce((a, m) => a + deger(m, 0, k), 0) / n, La = mac.reduce((a, m) => a + deger(m, 1, k), 0) / n, Lm = (Lh + La) / 2 || 1, T = {};
    for (const m of mac) for (const t of [m.h, m.a]) T[t] ??= { h: 1, s: 1 };
    for (const [id, t] of Object.entries(T)) { const g = gt[l]?.[id]?.[k]; t.K = (g ? KSG : KS)[k]; [t.bh, t.bs] = (g || [1, 1]).map(x => 1 + AYAR.gt * (x - 1)); t.h = t.bh; t.s = t.bs; }
    for (let i = 0; i < tur; i++) { const S = {}; for (const id in T) S[id] = [0, 0, 0, 0];
      for (const m of mac) { const H = T[m.h], A = T[m.a], oh = olc(m, 0), oa = olc(m, 1); S[m.h][0] += oh; S[m.h][1] += Lh * A.s; S[m.h][2] += oa; S[m.h][3] += La * A.h; S[m.a][0] += oa; S[m.a][1] += La * H.s; S[m.a][2] += oh; S[m.a][3] += Lh * H.h; }
      for (const id in T) { const t = T[id], s = S[id]; t.h = (s[0] + t.K * Lm * t.bh) / (s[1] + t.K * Lm); t.s = (s[2] + t.K * Lm * t.bs) / (s[3] + t.K * Lm); } }
    (o[l] ??= {})[k] = { Lh, La, T };
  }
  return (m, k) => { const x = o[m.l]?.[k], H = x?.T[m.h], A = x?.T[m.a]; return H && A ? { ev: x.Lh * H.h * A.s, dep: x.La * A.h * H.s } : null; };
}
const ll = (g, p, q, phi) => (g * Math.log(p / q) - (p - q)) / phi;
const yazK = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n); return `${(1000 * o).toFixed(1)}±${(1000 * s).toFixed(1)}${o > 2 * s ? ' *' : o < -2 * s ? ' -' : ''}`; };
const kiyas = (ad, f, yarim) => console.log(ad.padEnd(24), D.map(k => { const l = []; dilim.forEach(([, son], i) => { if (yarim != null && (i >= 4) !== !!yarim) return; for (const m of son) { const y = modeller[i].beklenen({ ...m, r: '' }, k), x = y && f(m, k, i, y), g = deger(m, 0, k), h = deger(m, 1, k); if (x && g != null && h != null) l.push(ll(g, x.ev, y.ev, y.phiT) + ll(h, x.dep, y.dep, y.phiT)); } }); return `${k} ${yazK(l)}`.padEnd(17); }).join(''));
for (const tur of [1, 2, 8]) { const F = dilim.map(([once]) => duzelt(once, tur)), f = (m, k, i) => F[i](m, k); kiyas(`rakip, ${tur} tur`, f); if (tur === 8) { kiyas('  ilk yarı', f, 0); kiyas('  ikinci yarı', f, 1); } }
for (const b of [.02, .05, .1, .15]) { const f = (m, k, i, y) => { const e = Math.exp(b * (eloF[m.i] || 0) / 100); return { ev: y.ev * e, dep: y.dep / e }; }; kiyas(`elo ${b}`, f); }
for (const kay of ['su', 'is', 'gol', 'ko', 'fa']) for (const w of [.15, .3]) kiyas(`capraz ${kay} ${w}`, (m, k, i, y) => { if (k === kay) return y; const s = modeller[i].L[m.l].st[kay], z = modeller[i].beklenen({ ...m, r: '' }, kay); return z && { ev: y.ev * (z.ev / s.Lh) ** w, dep: y.dep * (z.dep / s.La) ** w }; });
// Topla oynama: takımın son maçlarındaki ortalama payı
const pay = dilim.map(([once]) => { const o = {}; for (const m of once) [m.h, m.a].forEach((t, y) => { const v = parseFloat(m.s[y][8]); if (v) (o[t] ??= []).push(v); }); return Object.fromEntries(Object.entries(o).map(([t, l]) => [t, (l.reduce((a, b) => a + b, 0) + 50 * 5) / (l.length + 5)])); });
for (const b of [.05, .1, .2]) kiyas(`top ${b}`, (m, k, i, y) => { const e = Math.exp(b * ((pay[i][m.h] || 50) - (pay[i][m.a] || 50)) / 10); return { ev: y.ev * e, dep: y.dep / e }; });
