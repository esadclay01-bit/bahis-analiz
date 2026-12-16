// Geçen sezonun maçlarını bir kez çeker: node gecen.mjs → veri/gecen.json (hakem geçmişi ve sınamalar için). Yarıda kesilirse kaldığı yerden sürer.
import { LIGLER, elemeMi, SEZON, BITTI, oku, yaz, q, kotaOku, parcala, satirlar, olayCikar, ozet, sayac } from './api.mjs';
await kotaOku();
const G = oku('veri/gecen.json', { m: [] }), tk = (G.tk ??= {}), var_ = new Set(G.m.map(m => m.i));
for (const lig of Object.keys(LIGLER)) {
  const fx = (await q(`/fixtures?league=${lig}&season=${SEZON - 1}`) || []).filter(f => !elemeMi(f));
  for (const f of fx) for (const t of [f.teams.home, f.teams.away]) tk[t.id] = t.name;
  if (fx.length) { const ic = new Set(fx.map(f => f.fixture.id)); G.m = G.m.filter(m => m.l !== +lig || ic.has(m.i)); } // eleme turu sayılan eski kayıtlar çıkar
  const eksik = fx.filter(f => BITTI.has(f.fixture.status.short) && !var_.has(f.fixture.id)).map(f => f.fixture.id);
  for (const p of parcala(eksik, 20)) for (const f of await q(`/fixtures?ids=${p.join('-')}`) || []) G.m.push({ ...ozet(f), l: +lig, s: satirlar(f.statistics, f.teams.home.id, ['statistics']), e: olayCikar(f) });
  yaz('veri/gecen.json', G);
  const l = G.m.filter(m => m.l === +lig);
  console.log(`${LIGLER[lig]}: ${l.length} maç, istatistikli ${l.filter(m => m.s).length}, hakemli ${l.filter(m => m.r).length}, olaylı ${l.filter(m => m.e).length} (sorgu ${sayac.sorgu})`);
}
// Sayfanın isteyince yüklediği kısa döküm: [gün, lig, ev, deplasman, hakem, gol, gol, sonra kart, faul, ofsayt, şut, korner (ev, dep)]
const iki = (m, f) => m.s ? [f(m.s[0]), f(m.s[1])] : [null, null];
yaz('site/gecen.json', { tk, m: G.m.map(m => [m.t.slice(0, 10), m.l, m.h, m.a, m.r, m.gh, m.ga, ...iki(m, s => s[3] + s[4]), ...iki(m, s => s[6]), ...iki(m, s => s[0]), ...iki(m, s => s[1]), ...iki(m, s => s[5])]) });
