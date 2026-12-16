// Yeni hesap fikirlerini sınar: node sina-yeni.mjs
// Katsayı GEÇEN sezondan bulunur, BU sezonun maçlarında denenir. "kazanç" + ise hesap sonraki maçları daha iyi tahmin ediyor; ± değerinin iki katından küçükse güvenilmez.
import { oku } from './api.mjs';
import { kur, deger, toplam, hakemBirlestir, AYAR, STAT, guc, sureler } from './site/model.mjs';
import { hakemGecen } from './hakem-gecen.mjs';
const V = oku('site/veri.json'), G = oku('veri/gecen.json');
hakemBirlestir({ ...V, m: [...V.m, ...G.m] });
const hg = hakemGecen(G.m), sira = l => l.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1);
const bu = sira(V.m), ge = sira(G.m), dilim = [0.25, 0.4, 0.55, 0.7, 0.85, 1];
// Her dilim yalnız kendinden önceki maçlarla kurulan modelle tahmin edilir
function yuru(oyn, ek = {}) { const r = [];
  for (let i = 0; i + 1 < dilim.length; i++) { const a = Math.floor(oyn.length * dilim[i]), b = Math.floor(oyn.length * dilim[i + 1]), M = kur({ d: {}, hg: [], ...ek, m: oyn.slice(0, a) }); for (const m of oyn.slice(a, b)) r.push([m, M]); }
  return r; }
const ll = (g, p, q, phi) => (g * Math.log(p / q) - (p - q)) / phi;
const yazK = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n); return `${(1000 * o).toFixed(1)}±${(1000 * s).toFixed(1)}`; };

console.log('1) GOL BEKLENTİSİ: takım gücünde payı (x1000 kazanç, maç-takım)');
for (const [ad, oyn] of [['geçen sezon', ge], ['bu sezon', bu]]) { AYAR.xg = 0; const t0 = yuru(oyn).map(([m, M]) => [m, M.beklenen({ ...m, r: '' }, 'gol')]); const sat = [];
  for (const w of [0.3, 0.5, 0.6, 0.7, 0.85, 1]) { AYAR.xg = w; const t = yuru(oyn), k = []; t.forEach(([m, M], i) => { const b = M.beklenen({ ...m, r: '' }, 'gol'), a = t0[i][1]; if (a && b) k.push(ll(m.gh, b.ev, a.ev, 1) + ll(m.ga, b.dep, a.dep, 1)); }); sat.push(`pay ${w}: ${yazK(k)}`); }
  console.log(' ', ad, sat.join('  ')); } AYAR.xg = 0;

console.log('2) HAKEM: geçen sezonun ağırlığı (gh) ve çekme ağırlığı (kh); kazanç x1000, hakemsiz hesaba göre');
for (const k of ['kart', 'fa', 'of']) for (const gh of [0, 0.5, 1]) { const s = [];
  for (const kh of [5, 10, 20, 40]) { AYAR.gh = gh; AYAR.kh = kh; const l = []; for (const [m, M] of yuru(bu, { hg })) { const g = toplam(m, k), b = M.beklenen({ ...m, r: '' }, k), c = M.hakemKat(m.r, k); if (g == null || !b) continue; if (c !== 1 || gh) l.push(ll(g, b.top * c, b.top, b.phiM)); } s.push(`kh=${kh}: ${yazK(l)} (${l.length})`); }
  console.log(' ', k, `gh=${gh}`, s.join('  ')); } AYAR.gh = 0; AYAR.kh = 20;

// Ölçülen / beklenen oranını geçen sezonda gruplara göre bul, bu sezonda dene
const yGe = yuru(ge), yBu = yuru(bu);
function grupSina(ad, grup, ks, K = 150) { console.log(ad);
  for (const k of ks) { const o = {}, bul = (y, f) => { for (const [m, M] of y) { const b = M.beklenen({ ...m, r: '' }, k); if (!b) continue; for (const yn of [0, 1]) { const g = deger(m, yn, k), q = grup(m, yn, M); if (g == null || q == null) continue; f(q, g, b[yn ? 'dep' : 'ev'], b.phiT); } } };
    bul(yGe, (q, g, e) => { const x = (o[q] ??= [0, 0, 0]); x[0] += g; x[1] += e; x[2]++; });
    const t = Object.values(o).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]), g0 = t[0] / t[1], u = {}, kz = [];
    bul(yBu, (q, g, e, phi) => { const x = (u[q] ??= [0, 0, 0]); x[0] += g; x[1] += e; x[2]++; const c = o[q] ? (o[q][0] + K * g0) / (o[q][1] + K) / g0 : 1; kz.push(ll(g, e * c, e, phi)); });
    console.log(' ', k.padEnd(5), Object.keys(o).sort().map(q => `${q}: ${(o[q][0] / o[q][1] / g0).toFixed(2)} (${o[q][2]}) | ${u[q] ? (u[q][0] / u[q][1]).toFixed(2) + ' (' + u[q][2] + ')' : '-'}`).join('   '), ' kazanç', yazK(kz)); } }
const hepsi = STAT.map(s => s.k), arka = d => d ? (/^[35]/.test(d) ? 'üçlü' : 'dörtlü') : null;
grupSina('3) DİZİLİŞ: rakibin savunması (geçen sezon | bu sezon, ölçülen/beklenen)', (m, y) => arka(m.e?.d?.[1 - y]), hepsi);
grupSina('   DİZİLİŞ: takımın kendi savunması', (m, y) => arka(m.e?.d?.[y]), hepsi);
// Takımın alışık olduğundan farklı dizilişle çıktığı maçlar
const alisik = oyn => { const c = {}; for (const m of oyn) for (const y of [0, 1]) { const a = arka(m.e?.d?.[y]); if (a) { const x = (c[y ? m.a : m.h] ??= { üçlü: 0, dörtlü: 0 }); x[a]++; } } return c; }, aG = alisik(ge), aB = alisik(bu);
const fark = (m, t, d) => { const c = (ge.includes(m) ? aG : aB)[t]; if (!arka(d) || !c) return null; const p = c.üçlü / (c.üçlü + c.dörtlü); return arka(d) === 'üçlü' ? (p < 0.4 ? 'üçlüye geçen' : null) : (p > 0.6 ? 'dörtlüye geçen' : null); };
const geS = new Set(ge); ge.includes = m => geS.has(m);
grupSina('   DİZİLİŞ: rakip alıştığından farklı çıktı', (m, y) => fark(m, y ? m.h : m.a, m.e?.d?.[1 - y]), hepsi, 50);

console.log('4) YORGUNLUK'); 
const takvim = (oyn, kupa) => { const t = {}; for (const m of oyn) for (const x of [m.h, m.a]) (t[x] ??= []).push(Date.parse(m.t)); for (const [x, l] of Object.entries(kupa)) for (const [g] of l) (t[x] ??= []).push(Date.parse(g + 'Z')); for (const l of Object.values(t)) l.sort((a, b) => a - b); return t; };
const tG = takvim(ge, oku('veri/gecen-kupa.json', {})), tB = takvim(bu, V.y);
const dinlen = (m, t) => { const l = (geS.has(m) ? tG : tB)[t], z = Date.parse(m.t); let s = null; for (const x of l) if (x < z - 36e5) s = x; return s ? (z - s) / 864e5 : null; };
const dg = g => g == null || g > 21 ? null : g < 3.6 ? 'a 3 gün' : g < 5.5 ? 'b 4-5' : 'c 6+';
grupSina('   kendi dinlenmesi', (m, y) => dg(dinlen(m, y ? m.a : m.h)), hepsi);
grupSina('   rakibinin dinlenmesi', (m, y) => dg(dinlen(m, y ? m.h : m.a)), hepsi);

console.log('5) KIRMIZI KART: kırmızıdan sonraki sürede hız, normalin kaç katı (geçen sezon | bu sezon)');
for (const k of hepsi) { const s = {}; for (const [ad, y] of [['geçen', yGe], ['bu', yBu]]) for (const [m, M] of y) { if (!m.e?.q?.length || m.e.q[0][0] > 80) continue; const b = M.beklenen({ ...m, r: '' }, k); if (!b) continue; const [dk, yn] = m.e.q[0], w = (90 - Math.min(90, dk)) / 90;
    for (const [kim, t] of [['eksik', yn], ['rakibi', 1 - yn]]) { let g, e; const mu = b[t ? 'dep' : 'ev'];
      if (k === 'gol') { g = m.e.g.filter(x => x[1] === t && x[0] > dk).length; e = mu * w * 1.1; } else if (k === 'kart') { g = m.e.k.filter(x => x[1] === t && x[0] > dk).length; e = mu * w * 1.45; } else { const v = deger(m, t, k); if (v == null) continue; g = v - mu * (1 - w); e = mu * w; }
      const x = (s[kim + ' ' + ad] ??= [0, 0, 0, 0]); x[0] += g; x[1] += e; x[2]++; x[3] += b.phiT * mu; } }
  console.log(' ', k.padEnd(5), Object.entries(s).map(([a, x]) => `${a}: ${(x[0] / x[1]).toFixed(2)} ±${(Math.sqrt(x[3]) / x[1]).toFixed(2)} (${x[2]})`).join('   ')); }
