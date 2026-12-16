// Avrupa kupası maçında takımın başlangıç noktası: ülke ligindeki gücü, lig seviyesine göre düzeltilmiş (sina-kupa.mjs ile sınandı).
// Yalnız geçen sezon aynı kupada olmayan takıma ve sınamada iyileştiren sayılara uygulanır.
import { kur, STAT, KUPA_LIG } from './site/model.mjs';
export const KUPA_STAT = ['su', 'is', 'ko', 'fa', 'gol', 'kur']; // ofsayt ve kartta iyileştirmedi
const kupaMi = m => KUPA_LIG.has(m.l), DIGER = 'diğer';
// Ülke ligi gücü: takım → {lig, k → [log hücum, log savunma]}
export function ulkeGucu(maclar) {
  const M = kur({ m: maclar, d: {}, hg: [] }), o = {};
  for (const [l, x] of Object.entries(M.L)) for (const { k } of STAT) for (const [t, y] of Object.entries(x.st[k].T)) {
    const g = (o[t] ??= { lig: l }); g[k] = [Math.log(y.hucum), Math.log(y.savunma)]; }
  return o;
}
// Doğrusal denklem çözümü (Gauss)
function coz(A, b) { const n = b.length; A = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c <= n; c++) A[j][c] -= f * A[i][c]; } }
  return A.map((r, i) => r[n] / r[i]); }
// Geçen sezondan öğren: log kupa gücü = β·log ülke gücü + lig seviyesi + kupa farkı (lig seviyesi sıfıra çekilir)
export function ogren(maclar) {
  const U = ulkeGucu(maclar.filter(m => !kupaMi(m))), K = kur({ m: maclar.filter(kupaMi), d: {}, hg: [] });
  const ligler = [...new Set(Object.values(U).map(x => x.lig)), DIGER], kupalar = [...KUPA_LIG].map(String), P = {};
  for (const { k } of STAT) for (const y of [0, 1]) {
    const n = 1 + ligler.length + kupalar.length, A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0);
    for (const c of kupalar) for (const [t, x] of Object.entries(K.L[c]?.st[k].T || {})) {
      const u = U[t], f = Array(n).fill(0), w = x.n; f[0] = u ? u[k][y] : 0; f[1 + ligler.indexOf(u ? u.lig : DIGER)] = 1; f[1 + ligler.length + kupalar.indexOf(c)] = 1;
      const hedef = Math.log(y ? x.savunma : x.hucum);
      for (let i = 0; i < n; i++) { b[i] += w * f[i] * hedef; for (let j = 0; j < n; j++) A[i][j] += w * f[i] * f[j]; } }
    for (let i = 1; i <= ligler.length; i++) A[i][i] += 20; // lig seviyesini sıfıra çeken ağırlık (maç sayısı cinsinden)
    const s = coz(A, b); P[k + y] = { beta: s[0], lig: Object.fromEntries(ligler.map((l, i) => [l, s[1 + i]])), kupa: Object.fromEntries(kupalar.map((c, i) => [c, s[1 + ligler.length + i]])) };
  }
  return P;
}
// gt (takimGecen biçimi) içine, kupada geçen sezonu olmayan takımlar için başlangıç noktası yazar
export function kupaGt(maclar, gt, P, U = ulkeGucu(maclar.filter(m => m.s && !kupaMi(m))), stat = KUPA_STAT) {
  for (const m of maclar) if (kupaMi(m)) for (const t of [m.h, m.a]) {
    if (gt[m.l]?.[t]) continue; const u = U[t], g = {};
    for (const k of stat) g[k] = [0, 1].map(y => { const p = P[k + y]; return +Math.exp(p.beta * (u ? u[k][y] : 0) + (p.lig[u ? u.lig : DIGER] ?? p.lig[DIGER]) + p.kupa[m.l]).toFixed(3); });
    (gt[m.l] ??= {})[t] = g; }
  return gt;
}
