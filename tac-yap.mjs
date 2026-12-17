// Taç atışı ve kale vuruşu: veri/tac-kale.json (SofaScore, tac-al.mjs) + site/veri.json → site/tac.json
// Hesap: takımın yaptığı × rakibin yaptırdığı / lig ortalaması; az maçı olan takım lig ortalamasına çekilir (K).
// Her maç kendinden önceki maçlarla sınanır (sınama); takım farkı lig ortalamasını geçmiyorsa sayfa bunu yazar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esle } from './iddaa.mjs';
const KOK = path.dirname(fileURLToPath(import.meta.url));
const oku = f => { try { return JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8')); } catch { return null; } };
export function tacYap() {
const D = oku('veri/tac-kale.json'), V = oku('site/veri.json');
const cikis = path.join(KOK, 'site/tac.json');
if (!D || !V) { console.log('tac.json için veri yok'); return; }
const K = 4, MIN = 3;           // takım başına çekme ağırlığı (maç sayısı), tahminde en az maç
const SON = 12;                  // takımın son kaç maçı hesaba girer

const rows = Object.entries(D.maclar).map(([id, r]) => ({ id, d: r[0], hn: r[2], an: r[3], r }));
const bitti = V.m.filter(m => m.gh != null && !m.x);
const es = esle(bitti, rows, tid => V.tk[tid]);
const byId = new Map(bitti.map(m => [m.i, m]));

// Takım-maç satırları: [t, lig, takım, rakip, taçYaptığı, taçYaptırdığı, kaleYaptığı, kaleYaptırdığı]
const tm = [];
for (const [i, e] of es) { const m = byId.get(i), r = e.r, t = Date.parse(m.t);
  tm.push([t, m.l, m.h, m.a, r[4], r[5], r[6], r[7]], [t, m.l, m.a, m.h, r[5], r[4], r[7], r[6]]); }
tm.sort((a, b) => a[0] - b[0]);

const ort = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const sd = l => { const o = ort(l); return Math.sqrt(ort(l.map(x => (x - o) ** 2))); };
const IDX = { ti: [4, 5], gk: [6, 7] };

// Bir takımın bu andan önceki son SON maçı ve lig ortalaması
function bilgi(gecmis, lig, tid, t, k) {
  const [f, g] = IDX[k], tum = gecmis.filter(x => x[1] === lig && x[0] < t);
  if (!tum.length) return null;
  const lg = ort(tum.map(x => x[f])), mine = tum.filter(x => x[2] === tid).slice(-SON);
  if (mine.length < MIN) return null;
  const sh = (l, n) => (l.reduce((a, b) => a + b, 0) + K * lg) / (n + K);
  return { lg, n: mine.length, yap: sh(mine.map(x => x[f]), mine.length), yaz: sh(mine.map(x => x[g]), mine.length) };
}
// duz: takım farkı sınamada işe yaramadıysa beklenen lig ortalamasıdır
const duz = {};
const beklenen = (H, A, k) => { const a = bilgi(tm, H[0], H[1], H[2], k), b = bilgi(tm, H[0], A, H[2], k); if (!a || !b) return null;
  return duz[k] ? { ev: a.lg, dep: a.lg, lg: a.lg } : { ev: a.yap * b.yaz / a.lg, dep: b.yap * a.yaz / a.lg, lg: a.lg }; };

// Sınama: her maç kendinden önceki maçlarla; model ile "lig ortalaması" karşılaştırılır
const sin = {};
for (const k of ['ti', 'gk']) {
  const [f] = IDX[k], hata = { m: [], b: [] }, kal = { top: [], takim: [] };
  const gorulen = new Set();
  for (const x of tm) { const key = `${x[0]}|${[x[2], x[3]].sort()}`; if (gorulen.has(key)) continue; gorulen.add(key);
    const ev = x, dep = tm.find(y => y[0] === x[0] && y[2] === x[3] && y[3] === x[2]); if (!dep) continue;
    const b = beklenen([x[1], x[2], x[0]], x[3], k); if (!b) continue;
    const gercek = ev[f] + dep[f];
    hata.m.push(Math.abs(b.ev + b.dep - gercek)); hata.b.push(Math.abs(2 * b.lg - gercek));
    kal.top.push(gercek - (b.ev + b.dep)); kal.takim.push(ev[f] - b.ev, dep[f] - b.dep); }
  sin[k] = { n: hata.m.length, mae: +ort(hata.m).toFixed(2), taban: +ort(hata.b).toFixed(2), sdTop: +sd(kal.top).toFixed(2), sdTakim: +sd(kal.takim).toFixed(2) };
  sin[k].iyi = sin[k].n >= 30 && sin[k].mae < sin[k].taban;   // sınama az ya da fark yoksa lig ortalaması kullanılır
  duz[k] = false;                                              // sınama modelle yapıldı; sonuç sonra uygulanır
}
for (const k of ['ti', 'gk']) duz[k] = !sin[k].iyi;

// Takım tablosu
const tk = {}, ligOzet = {};
const grup = {};   // lig → takım → maçları (kupadaki sayılar ülke liginden ayrı tutulur)
for (const x of tm) ((grup[x[1]] ??= {})[x[2]] ??= []).push(x);
for (const [lig, takimlar] of Object.entries(grup)) for (const [tid, tum] of Object.entries(takimlar)) { const s = tum.slice(-SON);
  (tk[lig] ??= {})[tid] = { n: s.length, ti: [ort(s.map(x => x[4])), ort(s.map(x => x[5]))].map(v => +v.toFixed(1)), gk: [ort(s.map(x => x[6])), ort(s.map(x => x[7]))].map(v => +v.toFixed(1)), son: s.slice(-5).map(x => [x[4] + x[5], x[6] + x[7]]) }; }
for (const m of bitti) { if (!es.has(m.i)) continue; const o = ligOzet[m.l] ??= { n: 0, ti: 0, gk: 0, son: 0 }, r = es.get(m.i).r; o.n++; o.ti += r[4] + r[5]; o.gk += r[6] + r[7]; o.son = Math.max(o.son, Date.parse(m.t)); }
for (const o of Object.values(ligOzet)) { o.ti = +(o.ti / o.n).toFixed(1); o.gk = +(o.gk / o.n).toFixed(1); o.son = new Date(o.son).toISOString().slice(0, 10); }

// Yaklaşan maçlar
const simdi = Date.now() - 3 * 36e5, ileri = Date.now() + 10 * 864e5, mac = [];   // önümüzdeki 10 gün
for (const m of V.m) { if (m.gh != null || m.x || Date.parse(m.t) < simdi || Date.parse(m.t) > ileri || !ligOzet[m.l]) continue;
  const t = Date.parse(m.t), ti = beklenen([m.l, m.h, t], m.a, 'ti'), gk = beklenen([m.l, m.h, t], m.a, 'gk');
  mac.push({ i: m.i, t: m.t, h: m.h, a: m.a, l: m.l, ti: ti && [ti.ev, ti.dep].map(v => +v.toFixed(1)), gk: gk && [gk.ev, gk.dep].map(v => +v.toFixed(1)) }); }
mac.sort((a, b) => a.t < b.t ? -1 : 1);

fs.writeFileSync(cikis, JSON.stringify({ g: D.g, n: tm.length / 2, es: `${es.size}/${rows.length}`, sin, lig: ligOzet, tk, mac }));
console.log(`tac.json: ${es.size}/${rows.length} maç eşleşti, ${Object.values(tk).reduce((a, o) => a + Object.keys(o).length, 0)} takım-lig, ${mac.length} yaklaşan maç`);
console.log('sınama', JSON.stringify(sin));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) tacYap();
