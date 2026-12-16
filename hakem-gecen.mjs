// Geçen sezonun maçlarından hakem özetini üretir: node hakem-gecen.mjs → veri/hakem-gecen.json  [{r, l, st:{kart:[maç, toplam, beklenen], …}, ek}]
// ek: [maç, sarı, kırmızı, penaltısı bilinen maç, penaltı, ev sahibine kart, deplasmana kart, 2,5 / 3,5 / 4,5 / 5,5 / 6,5 kart üst biten maç]
import { oku, yaz } from './api.mjs';
import { kur, toplam } from './site/model.mjs';
export function hakemGecen(m) {
  const M = kur({ m }), o = {};
  for (const x of m) { if (!x.s || !x.r) continue; const h = (o[x.r + '|' + x.l] ??= { r: x.r, l: x.l, ...(x.rc ? { rc: x.rc } : {}), st: {}, ek: Array(12).fill(0) });
    const [e, d] = x.s, kt = toplam(x, 'kart'); [1, e[3] + d[3], e[4] + d[4], x.e ? 1 : 0, x.e ? x.e.p : 0, e[3] + e[4], d[3] + d[4], ...[2.5, 3.5, 4.5, 5.5, 6.5].map(c => +(kt > c))].forEach((v, i) => h.ek[i] += v);
    for (const k of ['kart', 'fa', 'of']) { const g = toplam(x, k), b = M.beklenen({ ...x, r: '' }, k); if (g == null || !b) continue; const s = (h.st[k] ??= [0, 0, 0]); s[0]++; s[1] += g; s[2] = +(s[2] + b.top).toFixed(2); } }
  return Object.values(o);
}
if (process.argv[1]?.endsWith('hakem-gecen.mjs')) { const l = hakemGecen(oku('veri/gecen.json').m); yaz('veri/hakem-gecen.json', l); console.log(l.length, 'hakem-lig'); }
