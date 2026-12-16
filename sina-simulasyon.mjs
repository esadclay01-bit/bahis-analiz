// Simülasyonda sayıların birbirine bağını (KOR) ölçer ve "birlikte tutar mı" ihtimallerini sınar: node sina-simulasyon.mjs
// Bağ sezonun ilk yarısından bulunur, ikinci yarısında denenir. Beklenenler karnedendir (her maç yalnız önceki haftalarla).
import { oku } from './api.mjs';
import { kur, senaryoKur, oynat, sureler, simTaban, yukHesap, macSim, tersSay, normalF, olasilik, rasgele, kokMatris, korTam, GOLLU, SIMK } from './site/model.mjs';
const V = oku('site/veri.json'), K = oku('veri/karne.json'), S = senaryoKur(V.m, kur(V)), n = SIMK.length, R = rasgele(5);
const maclar = V.m.filter(m => m.s && m.e && K[m.i]?.g && SIMK.every(k => K[m.i].p[k] && K[m.i].g[k])).sort((a, b) => a.t < b.t ? -1 : 1).map(m => {
  const p = K[m.i].p, B = Object.fromEntries(Object.entries(p).map(([k, [ev, dep, phiT, phiM]]) => [k, { ev, dep, phiT, phiM }])), T = simTaban(S, B, oynat(B.gol.ev, B.gol.dep, S.kat.gol, { N: 600 })), w = sureler(m.e.g), g = K[m.i].g;
  const mu = [0, 1].flatMap(y => SIMK.map(k => T[k][y] * yukHesap(S, T.gr[y], k, w, y))), phi = [0, 1].flatMap(() => SIMK.map(k => B[k].phiT)), o = [0, 1].flatMap(y => SIMK.map(k => Math.max(0, g[k][y] - (GOLLU.includes(k) ? g.gol[y] : 0))));
  return { B, g, mu, phi, o }; });
const nt = u => { let a = -6, b = 6; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (normalF(c) < u) a = c; else b = c; } return (a + b) / 2; };
// Sayının, dağılımındaki yerinin normal karşılığı (aynı sayıya düşen aralıkta rastgele)
const yer = (x, mu, phi) => { const alt = x ? 1 - olasilik(mu, phi, x - .5).ust : 0, ust = 1 - olasilik(mu, phi, x + .5).ust; return nt(Math.min(.99999, Math.max(.00001, alt + R() * (ust - alt)))); };
const bag = l => { const z = l.map(x => x.o.map((v, i) => yer(v, x.mu[i], x.phi[i]))), N = 2 * n, o = Array(N).fill(0), C = Array.from({ length: N }, () => Array(N).fill(0)); for (const r of z) r.forEach((v, i) => o[i] += v / z.length); for (const r of z) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) C[i][j] += (r[i] - o[i]) * (r[j] - o[j]); const A = C.map((r, i) => r.map((v, j) => v / Math.sqrt(C[i][i] * C[j][j])));
  const ort = (a, b) => (a + b) / 2; return { ayni: SIMK.map((_, i) => SIMK.map((_, j) => ort(A[i][j], A[i + n][j + n]))), karsi: SIMK.map((_, i) => SIMK.map((_, j) => ort(A[i][j + n], A[j][i + n]))) }; };
export function korBul(l) { const hedef = bag(l); let kor = JSON.parse(JSON.stringify(hedef));
  for (let tur = 0; tur < 4; tur++) { const L = kokMatris(korTam(kor)), yap = [...l, ...l, ...l].map(x => { const z = Array.from({ length: 2 * n }, () => nt(Math.min(.99999, Math.max(.00001, R())))); return { ...x, o: x.mu.map((mu, s) => { let t = 0; for (let j = 0; j <= s; j++) t += L[s][j] * z[j]; return tersSay(normalF(t), mu, x.phi[s]); }) }; }), olan = bag(yap);
    for (const a of ['ayni', 'karsi']) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!(a === 'ayni' && i === j)) kor[a][i][j] = Math.max(-.95, Math.min(.97, kor[a][i][j] + hedef[a][i][j] - olan[a][i][j])); }
  return kor; }
const yv = k => JSON.stringify({ ayni: k.ayni.map(r => r.map(v => +v.toFixed(2))), karsi: k.karsi.map(r => r.map(v => +v.toFixed(2))) });
const yari = maclar.length >> 1, kor = korBul(maclar.slice(0, yari)); console.log(maclar.length, 'maç');
const tab = M => console.log('       ' + SIMK.map(k => k.padStart(6)).join('')) || M.forEach((r, i) => console.log(SIMK[i].padEnd(6), r.map(v => v.toFixed(2).padStart(6)).join('')));
console.log('Takımın kendi sayıları'); tab(kor.ayni); console.log('Takım (satır) ile rakibi (sütun)'); tab(kor.karsi);
// Birlikte tutma: aynı maçtan iki seçenek. "ayrı": ihtimallerin çarpımı, "birlikte": simülasyon
const top = (s, k) => i => s[k][0][i] + s[k][1][i], tk = (s, k, y) => i => s[k][y][i];
const CIFT = [['şut takım + korner takım', ['su', 0], ['ko', 0]], ['şut takım + isabetli takım', ['su', 0], ['is', 0]], ['toplam kart + toplam faul', ['kart', 2], ['fa', 2]], ['toplam gol + toplam isabetli', ['gol', 2], ['is', 2]], ['toplam şut + toplam korner', ['su', 2], ['ko', 2]], ['iki takımın kartı', ['kart', 0], ['kart', 1]], ['iki takımın şutu', ['su', 0], ['su', 1]], ['takım şutu + rakip ofsaytı', ['su', 0], ['of', 1]], ['toplam gol + toplam kart', ['gol', 2], ['kart', 2]], ['toplam ofsayt + toplam şut', ['of', 2], ['su', 2]]];
const sn = CIFT.map(() => ({ n: 0, g: 0, a: 0, b: 0, k: [] })), mr = {};
maclar.slice(yari).forEach((x, no) => { const s = macSim(S, x.B, { N: 3000, tohum: no + 1, kor });
  for (const k of ['gol', ...SIMK]) { const e = (mr[k] ??= { n: 0, b: 0, s: 0, g: 0, v: 0, gv: 0 }); let t = 0, q = 0; for (let i = 0; i < s.N; i++) { const v = s[k][0][i] + s[k][1][i]; t += v; q += v * v; } t /= s.N; const b = x.B[k].ev + x.B[k].dep, g = x.g[k][0] + x.g[k][1]; e.n++; e.b += b; e.s += t; e.g += g; e.v += q / s.N - t * t; e.gv += (g - t) ** 2; }
  CIFT.forEach(([, a, b], c) => { const bak = ([k, y]) => { const mu = y === 2 ? x.B[k].ev + x.B[k].dep : x.B[k][y ? 'dep' : 'ev'], cz = Math.max(0, Math.floor(mu)) + .5; return [y === 2 ? top(s, k) : tk(s, k, y), cz, (y === 2 ? x.g[k][0] + x.g[k][1] : x.g[k][y]) > cz]; }, [fa, ca, ga] = bak(a), [fb, cb, gb] = bak(b); let pa = 0, pb = 0, pp = 0; for (let i = 0; i < s.N; i++) { const u = fa(i) > ca, v = fb(i) > cb; pa += u; pb += v; pp += u && v; } pa /= s.N; pb /= s.N; pp /= s.N;
    const q = sn[c], o = ga && gb, sk = p => { p = Math.min(.999, Math.max(.001, p)); return o ? Math.log(p) : Math.log(1 - p); }; q.n++; q.g += o; q.a += pa * pb; q.b += pp; q.k.push(sk(pp) - sk(pa * pb)); }); });
console.log('\nToplamlar: beklenen | simülasyon | gerçek, dalgalanma (varyans) simülasyon | gerçek'); for (const [k, e] of Object.entries(mr)) console.log(k.padEnd(5), [e.b, e.s, e.g].map(v => (v / e.n).toFixed(2)).join(' | '), '  ', (e.v / e.n).toFixed(1), '|', (e.gv / e.n).toFixed(1));
console.log('\nİkisi birden tuttu: gerçek | ayrı ayrı çarpım | simülasyon, kazanç x1000'); sn.forEach((q, c) => { const o = q.k.reduce((a, b) => a + b, 0) / q.n, se = Math.sqrt(q.k.reduce((a, b) => a + (b - o) ** 2, 0) / q.n / q.n); console.log(CIFT[c][0].padEnd(30), [q.g, q.a, q.b].map(v => '%' + (100 * v / q.n).toFixed(1)).join(' | '), '  ', (1000 * o).toFixed(1) + '±' + (1000 * se).toFixed(1)); });
console.log('\nBütün sezondan KOR (model.mjs):'); console.log(yv(korBul(maclar)));
