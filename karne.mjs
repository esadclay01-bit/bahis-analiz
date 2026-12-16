// Karne: her maçın tahmini maçtan önce kaydedilir, maç bitince sonucu yanına yazılır. cek.mjs her çalışmada çağırır; tek başına: node karne.mjs
// Kaydı kaçan ya da karne kurulmadan önce oynanmış maçlar "geriye dönük" (x:1) eklenir: model yalnız o haftadan önceki maçlarla kurulur.
// Kayıt: {t, l, h, a, r, p:{istatistik:[ev, dep, takım yayılımı, toplam yayılımı]}, u:[[sistem, yön]], oi:{seçenek:[çizgi, üst, alt]} İddaa kapanış oranı, g:{istatistik:[ev, dep]} sonuç, x, w:[1,0,2] sitenin maç sonucu ihtimali, wi: İddaa'nın maçtan önceki son 1-0-2 oranı}
import { oku, yaz } from './api.mjs';
import { kur, gecmis, senaryoKur, oynat, kazanan, uyum, deger, hakemBirlestir, STAT, SISTEM } from './site/model.mjs';

const yv = x => Math.round(x * 100) / 100, yv3 = x => Math.round(x * 1000) / 1000;
const tahmin = (M, m) => { const p = {}; for (const { k } of STAT) { const b = M.beklenen(m, k); if (b) p[k] = [yv(b.ev), yv(b.dep), yv(b.phiT), yv(b.phiM)]; } return p; };
const sistemler = o => o ? SISTEM.flatMap(st => (st.yon ? [0, 1] : [0]).filter(y => uyum(st, o, y).tamam).map(y => [st.id, y])) : [];

export function karneIsle(V) {
  hakemBirlestir(V);
  const K = oku('veri/karne.json', {}); if (process.argv.includes('yenile')) for (const [i, k] of Object.entries(K)) if (k.x) delete K[i]; // model değişince geriye dönük olanlar yeniden hesaplanır
  const simdi = Date.now(), M = kur(V), S = senaryoKur(V.m, M), G = gecmis(V), eskiO = new Map(G.satir.map(r => [r.m.i, r]));
  const yazilacak = (m, M, o) => ({ t: m.t, l: m.l, h: m.h, a: m.a, r: m.r, p: tahmin(M, m), u: sistemler(o) });
  for (const m of V.m) { const z = Date.parse(m.t);
    if (m.gh == null && !m.x && z > simdi && z < simdi + 7 * 864e5) { const y = yazilacak(m, M, G.simdi(m)); if (y.p.gol) { const w = kazanan(oynat(y.p.gol[0], y.p.gol[1], S.kat.gol)).map(yv3); K[m.i] = { ...K[m.i], ...y, w }; } }
    // Maç başlamadan önceki son İddaa oranı (oi: seçenek → [çizgi, üst, alt]; her seçenekte bültendeki ilk çizgi), maç sonucu oranı (wi)
    const k = K[m.i], io = V.io?.[m.i]; if (k && io?.g && !k.g) { k.oi = {}; for (const [s, ks, c, u, a] of io.g) k.oi[s + '|' + ks] ??= [c, u, a]; }
    const h = V.mh?.[m.i]; if (k && h?.i?.length && !k.g) k.wi = h.i.at(-1).slice(1); }
  for (const k of Object.values(K)) { delete k.o; delete k.ws; } // önceden kaydedilen yurt dışı bahis sitesi oranları
  // Geriye dönük: hafta hafta, ilk dört haftadan sonra
  const hafta = {}, oyn = V.m.filter(m => m.s); for (const m of oyn) if (!K[m.i]) (hafta[Math.floor(Date.parse(m.t) / 6048e5)] ??= []).push(m);
  let geri = 0;
  for (const [h, l] of Object.entries(hafta)) { const bas = new Date(h * 6048e5).toISOString(), once = oyn.filter(m => m.t < bas); if (once.length < 300) continue;
    const Mh = kur({ ...V, m: once, d: Object.fromEntries(Object.entries(V.d || {}).map(([c, r]) => [c, r.filter(x => x.t < bas)])) });
    for (const m of l) { const y = yazilacak(m, Mh, eskiO.get(m.i)); if (y.p.gol) { K[m.i] = { ...y, x: 1 }; geri++; } } }
  let biten = 0;
  for (const m of oyn) { const k = K[m.i]; if (!k || k.g) continue; k.g = {}; for (const { k: s } of STAT) { const a = deger(m, 0, s), b = deger(m, 1, s); if (a != null && b != null) k.g[s] = [a, b]; } biten++; }
  yaz('veri/karne.json', K); yaz('site/karne.json', K);
  const hepsi = Object.values(K); console.log(`Karne: ${hepsi.filter(k => !k.x).length} canlı kayıt, ${hepsi.filter(k => k.x).length} geriye dönük (${geri} yeni), ${biten} yeni sonuç`);
}
if (process.argv[1]?.endsWith('karne.mjs')) karneIsle(oku('site/veri.json'));
