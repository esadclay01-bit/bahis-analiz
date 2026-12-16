// Senaryo ve hakem hesabını gerçek veriyle sınar: node sina-senaryo.mjs
// İlk %60 maçla kurulan katsayılar, kalan %40 maçın ikinci yarılarını skoru bilmeden kurulan hesaba göre daha iyi tahmin ediyor mu?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KOK = path.dirname(fileURLToPath(import.meta.url));
import * as X from './site/model.mjs';
const V = JSON.parse(fs.readFileSync(path.join(KOK, 'site/veri.json'), 'utf8'));
X.hakemBirlestir(V);
const oyn = V.m.filter(m => m.s), kes = Math.floor(oyn.length * 0.6), f = x => x.toFixed(2);
console.log(`${oyn.length} maç, olayı olan ${oyn.filter(m => m.e).length}; istatistiği boş ofsayt: ${oyn.filter(m => X.toplam(m, 'of') == null).length}`);

// Süre hesabı: 30. dakikada ev golü, 60. dakikada dep golü → ev 30 dk berabere, 30 dk önde, 30 dk berabere
console.log('süre denemesi', JSON.stringify(X.sureler([[30, 0], [60, 1]])), '(beklenen [[0,30,15],[0,30,15]])');

const tum = X.kur(V), S = X.senaryoKur(oyn, tum);
console.log('\nKat tablosu (bütün sezon)  1.yarı geride/berabere/önde | 2.yarı geride/berabere/önde | maç');
for (const { k, ad } of X.STAT) console.log(ad.padEnd(17), S.kat[k].map(r => r.map(f).join(' ')).join(' | '), '|', S.mac[k]);

const egit = oyn.slice(0, kes), M = X.kur({ ...V, m: egit }), SE = X.senaryoKur(egit, M);
const pay = [0.31, 0.38, 0.31]; // 2. yarıda durumların yaklaşık süre payı
const duz = {}; // skoru bilmeyen hesap: yalnız devre payı
console.log('\nSonraki maçların 2. yarısı: log-olabilirlik kazancı (maç-takım başına, + iyi) ve devreye göre gerçek / skorlu / skorsuz ortalama');
for (const { k, ad } of X.STAT) {
  if (k === 'gol' || k === 'kart') continue;
  let eo = 0, ee = 0; for (const m of egit) { if (!m.e) continue; const b = M.beklenen({ ...m, r: '' }, k); if (!b) continue; for (const y of [0, 1]) { const t = X.deger(m, y, k), i = m.s[y][X.ILK + X.SI[k].i]; if (t == null || i == null) continue; eo += t - i; ee += b.sezon[y ? 'dep' : 'ev'] / 2; } }
  duz[k] = eo / ee;
  let kaz = 0, kaz2 = 0, n = 0; const g = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const m of oyn.slice(kes)) { if (!m.e) continue; const b = M.beklenen({ ...m, r: '' }, k); if (!b) continue; const w = X.sureler(m.e.g);
    const dv = m.e.g.filter(x => x[0] <= 45).reduce((a, x) => a + (x[1] ? -1 : 1), 0);
    for (const y of [0, 1]) { const t = X.deger(m, y, k), i = m.s[y][X.ILK + X.SI[k].i]; if (t == null || i == null) continue;
      const o = Math.max(0, t - i), mu = b.sezon[y ? 'dep' : 'ev'], ww = (y ? X.ters(w) : w)[1];
      const gb = M.beklenen({ ...m, r: '' }, 'gol').sezon, yy = y ? 'dep' : 'ev', or = X.guc(gb[yy], gb[y ? 'ev' : 'dep']), gl = X.GOLLU.includes(k) ? m.e.g.filter(z => z[1] === y && z[0] > 45).length : 0;
      const oran = t => (gl ? gl : 0) + (X.GOLLU.includes(k) ? mu - gb[yy] : mu) * [0, 1, 2].reduce((a, d) => a + ww[d] / 90 * t[1][d], 0), p = oran(SE.ham[k][or]), q = X.GOLLU.includes(k) ? gl + (mu - gb[yy]) * SE.kat[k][1].reduce((a, v, d) => a + v * pay[d], 0) / 2 : mu / 2 * duz[k];
      const l = o * Math.log(p / q) - (p - q); kaz += l; kaz2 += l * l; n++;
      const c = g[X.durumu(y ? -dv : dv)]; c[0]++; c[1] += o; c[2] += p; c[3] += q; } }
  console.log(ad.padEnd(17), `${(kaz / n).toFixed(4)} (±${(Math.sqrt(kaz2) / n).toFixed(4)})`, g.map((c, i) => `${['geride', 'berabere', 'önde'][i]}: ${f(c[1] / c[0])}/${f(c[2] / c[0])}/${f(c[3] / c[0])} (${c[0]})`).join('  '));
}

// Favori geride kalınca etkisi farklı mı?
console.log('\n2. yarı, devreyi geride bitirenler: gerçek/(normal beklenti/2), maç öncesi güce göre');
for (const k of ['of', 'su', 'is', 'ko', 'fa']) { const gr = { zayıf: [0, 0, 0], denk: [0, 0, 0], favori: [0, 0, 0] };
  for (const m of oyn) { if (!m.e) continue; const b = tum.beklenen({ ...m, r: '' }, k), gb = tum.beklenen(m, 'gol'); if (!b || !gb) continue; const dv = m.e.g.filter(x => x[0] <= 45).reduce((a, x) => a + (x[1] ? -1 : 1), 0);
    for (const y of [0, 1]) { if ((y ? -dv : dv) >= 0) continue; const t = X.deger(m, y, k), i = m.s[y][X.ILK + X.SI[k].i]; if (t == null || i == null) continue; const or = y ? gb.dep / gb.ev : gb.ev / gb.dep, c = gr[or > 1.35 ? 'favori' : or < 0.74 ? 'zayıf' : 'denk']; c[0] += t - i; c[1] += b.sezon[y ? 'dep' : 'ev'] / 2; c[2]++; } }
  console.log(k, Object.entries(gr).map(([a, c]) => `${a} ${f(c[0] / c[1])} ±${f(Math.sqrt(c[0]) / c[1])} (${c[2]})`).join('  ')); }

// Kanal sahibinin sorusu: ofsayt tuzağı kuran rakibe karşı geride kalan takım daha çok mu ofsayta düşüyor?
console.log('\nOfsayt, 2. yarı, rakip tuzak kuran takım (rakiplerini lig ortalamasının en az 1,2 katı düşüren): gerçek/(beklenti/2)');
for (const fav of [false, true]) { const gr = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const m of oyn) { if (!m.e) continue; const b = tum.beklenen({ ...m, r: '' }, 'of'), gb = tum.beklenen(m, 'gol'), T = tum.L[m.l].st.of.T; if (!b || !gb) continue; const dv = m.e.g.filter(x => x[0] <= 45).reduce((a, x) => a + (x[1] ? -1 : 1), 0);
    for (const y of [0, 1]) { const rk = y ? m.h : m.a, t = X.deger(m, y, 'of'), i = m.s[y][X.ILK]; if (T[rk].savunma < 1.2 || t == null || i == null) continue; if (fav && (y ? gb.dep / gb.ev : gb.ev / gb.dep) < 1.2) continue;
      const c = gr[X.durumu(y ? -dv : dv)]; c[0] += t - i; c[1] += b.sezon[y ? 'dep' : 'ev'] / 2; c[2]++; } }
  console.log(fav ? 'yalnız favoriler' : 'bütün takımlar ', gr.map((c, i) => `${['geride', 'berabere', 'önde'][i]} ${f(c[0] / c[1])} ±${f(Math.sqrt(c[0]) / c[1])} (${c[2]})`).join('  ')); }

// Hakem: ilk %60'taki katsayı sonrakini tahmin ediyor mu?
console.log('\nHakem (en az 4 eğitim maçı): sonraki maçlarda gerçek/beklenen, eğitimdeki katsayısı yüksek ve düşük hakemler');
for (const k of ['kart', 'fa', 'of']) { const a = { yüksek: [0, 0, 0], düşük: [0, 0, 0] };
  for (const m of oyn.slice(kes)) { const h = M.hakem[m.r], x = h?.st[k]; if (!x || x.n < 4) continue; const b = M.beklenen({ ...m, r: '' }, k), g = X.toplam(m, k); if (!b || g == null) continue; const c = a[x.carpan >= 1 ? 'yüksek' : 'düşük']; c[0] += g; c[1] += b.sezon.top; c[2]++; }
  console.log(k, Object.entries(a).map(([n, c]) => `${n} ${f(c[0] / c[1])} (${c[2]} maç)`).join('  ')); }

// Oynatma: golsüz katsayıda devre ihtimalleri ve ortalama, gerçek sezonla uyuşuyor mu?
let p = [0, 0, 0], gr = [0, 0, 0], tg = 0, gg = 0, n = 0;
for (const m of oyn.filter((m, i) => m.e && i % 6 === 0)) { const b = tum.beklenen(m, 'gol'); if (!b) continue; n++; const sim = X.oynat(b.ev, b.dep, S.kat.gol, { N: 1500 });
  for (const x of sim) { p[X.durumu(x.devre)] += 1 / sim.length; tg += (x.gh + x.ga) / sim.length; } gr[X.durumu(m.e.g.filter(x => x[0] <= 45).reduce((a, x) => a + (x[1] ? -1 : 1), 0))]++; gg += m.gh + m.ga; }
console.log(`\nOynatma (${n} maç): devre ev geride/berabere/önde model ${p.map(x => f(x / n)).join(' ')} gerçek ${gr.map(x => f(x / n)).join(' ')}; gol model ${f(tg / n)} gerçek ${f(gg / n)}`);
