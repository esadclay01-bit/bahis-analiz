// Takımın geçen sezonki gücü ve son maçların ağırlığı sonraki maçları daha iyi tahmin ettiriyor mu? node sina-takim-gecen.mjs
import { oku } from './api.mjs';
import { kur, deger, AYAR, KS, STAT, takimGecen } from './site/model.mjs';
const V = oku('site/veri.json'), G = oku('veri/gecen.json'), A0 = { ...AYAR }, K0 = { ...KS };
AYAR.gt = 0; AYAR.yari = 0; const gt = takimGecen(G.m);
const oyn = V.m.filter(m => m.s).sort((a, b) => a.t < b.t ? -1 : 1), dil = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 1];
const yuru = () => { const r = []; for (let i = 0; i + 1 < dil.length; i++) { const a = Math.floor(oyn.length * dil[i]), b = Math.floor(oyn.length * dil[i + 1]), M = kur({ d: {}, hg: [], gt, m: oyn.slice(0, a) }); for (const m of oyn.slice(a, b)) r.push([m, Object.fromEntries(STAT.map(({ k }) => [k, M.beklenen({ ...m, r: '' }, k)]))]); } return r; };
const ll = (g, p, q, phi) => (g * Math.log(p / q) - (p - q)) / phi;
const yazK = l => { const n = l.length, o = l.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(l.reduce((a, b) => a + (b - o) ** 2, 0) / n / n); return `${(1000 * o).toFixed(1)}±${(1000 * s).toFixed(1)}`; };
const t0 = yuru(), kiyas = (ad, f = () => true) => { const t = yuru(); console.log(ad.padEnd(26), STAT.map(({ k }) => { const l = []; t.forEach(([m, b], i) => { if (!f(i / t.length)) return; const x = b[k], y = t0[i][1][k], g = deger(m, 0, k), h = deger(m, 1, k); if (x && y && g != null && h != null) l.push(ll(g, x.ev, y.ev, y.phiT) + ll(h, x.dep, y.dep, y.phiT)); }); return `${k} ${yazK(l)}`; }).join('  ')); };
for (const g of [0.25, 0.5, 0.75, 1]) { AYAR.gt = g; kiyas(`geçen sezon payı ${g}`); }
for (const g of [0.5, 0.75]) { AYAR.gt = g; kiyas(`  payı ${g}, ilk yarı`, x => x < 0.5); kiyas(`  payı ${g}, ikinci yarı`, x => x >= 0.5); }
for (const c of [1.5, 2, 3]) { AYAR.gt = 0.75; for (const k in KS) KS[k] = K0[k] * c; kiyas(`payı 0,75, çekme x${c}`); } Object.assign(KS, K0);
AYAR.gt = 0; for (const y of [30, 60, 120]) { AYAR.yari = y; kiyas(`yarılanma ${y} gün`); }
Object.assign(AYAR, A0);
