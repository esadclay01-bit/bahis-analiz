// Bahis Analiz — veri çekme.
//   node cek.mjs        bütün veri: maçlar, istatistik, oyuncular, oranlar, eski maçlar → site/veri.json, site/oyuncu.json
//   node cek.mjs hafif  yalnız başlamak üzere olan maçların ilk 11'i ve hakemi, saatte bir İddaa oranları; site/veri.json'un üstüne yazar
// Yarıda kesilirse kaldığı yerden sürer.
import fs from 'node:fs';
import { LIGLER, elemeMi, SEZON, TURLER, BITTI, oku, yaz, q, kotaOku, sayac, parcala, satirlar, olayCikar, oyuncuCikar, ozet } from './api.mjs';
import { ciftAd, takimGecen, kur, senaryoKur, oynat, kazanan } from './site/model.mjs';
import { karneIsle } from './karne.mjs';
import { iddaaCek } from './iddaa.mjs';
import { kupaGt, ogren } from './kupa.mjs';
// Takımın geçen sezonki gücü; Avrupa kupasında geçen sezonu olmayan takıma ülke ligindeki gücü (kupa.mjs)
const gecenGuc = m => { const G = oku('veri/gecen.json', { m: [] }).m; return kupaGt(m, takimGecen(G), ogren(G)); };

const ONUMUZDEKI_GUN = 7;       // oran ve eski maç çekilecek pencere
// Takımların dinlenme süresini bulmak için: ülke kupaları (yalnız maç günleri; Avrupa kupaları lig olarak çekilir)
const KUPALAR = { 45: 'FA Cup', 48: 'Lig Kupası', 81: 'Almanya Kupası', 137: 'İtalya Kupası', 66: 'Fransa Kupası', 143: 'Kral Kupası', 206: 'Türkiye Kupası', 90: 'Hollanda Kupası', 147: 'Belçika Kupası', 121: 'Danimarka Kupası', 181: 'İskoçya Kupası', 185: 'İskoçya Lig Kupası', 96: 'Portekiz Kupası', 97: 'Portekiz Lig Kupası' };
const YOK = new Set(['CANC', 'ABD', 'AWD', 'WO']), ERTELENDI = new Set(['PST', 'SUSP', 'INT']);

// Başlamasına 80 dakikadan az kalan ya da oynanmakta olan maçların ilk 11'leri ve hakemi
async function kadroCek(maclar, kadro) {
  const simdi = Date.now(); let yeni = 0;
  const l = maclar.filter(m => m.gh == null && !kadro[m.i] && Date.parse(m.t) < simdi + 80 * 6e4 && Date.parse(m.t) > simdi - 110 * 6e4);
  for (const p of parcala(l, 20)) for (const f of await q(`/fixtures?ids=${p.map(m => m.i).join('-')}`) || []) {
    const m = l.find(x => x.i === f.fixture.id), r = ozet(f).r;
    if (r && r !== m.r) { m.r = r; yeni++; }
    const iki = [m.h, m.a].map(t => f.lineups?.find(x => x.team.id === t));
    if (iki.every(x => x?.startXI?.length === 11)) { kadro[m.i] = iki.map(x => ({ d: x.formation || '', o: x.startXI.map(y => [y.player.id, y.player.name, y.player.pos]) })); yeni++; }
  }
  return yeni;
}

// Maç sonucu oranlarının hareketi: maç → {s: bahis sitelerinin ortancası, i: İddaa}, her biri [[an, 1, 0, 2]]; değişmediyse yazılmaz
// Eski veride kalan yurt dışı bahis sitesi oranlarını siler (önceden alınıyordu)
function yalnizIddaa(V) { if (!V) return V; delete V.o; delete V.og; delete V.mo; for (const h of Object.values(V.mh || {})) delete h.s; return V; }
function hareketEkle(mh, i, yan, l) { const d = ((mh[i] ??= {})[yan] ??= []), s = d.at(-1); if (!s || l.some((x, n) => x !== s[n + 1])) d.push([new Date().toISOString().slice(0, 16), ...l]); }
// Önümüzdeki iki haftanın maç sonucu ihtimalleri; hakem golü etkilemediği için önceden hesaplanır, sayfa hızlı açılır
function kazananYaz(V) {
  const M = kur(V), S = senaryoKur(V.m, M); V.w = {};
  for (const m of V.m) { const z = Date.parse(m.t); if (m.gh != null || m.x || z < Date.now() - 2 * 36e5 || z > Date.now() + 14 * 864e5) continue;
    const b = M.beklenen(m, 'gol'); if (b) V.w[m.i] = kazanan(oynat(b.ev, b.dep, S.kat.gol)).map(x => Math.round(x * 1000) / 1000); }
}
// İddaa oranları. Bülten okunamazsa ya da maç başlayınca bültenden düşerse son bilinen oran kalır.
async function iddaaIsle(V) {
  const simdi = Date.now(), acik = V.m.filter(m => m.gh == null && !m.x && Date.parse(m.t) > simdi - 3 * 36e5 && Date.parse(m.t) < simdi + ONUMUZDEKI_GUN * 864e5);
  const y = await iddaaCek(acik.filter(m => Date.parse(m.t) > simdi), t => V.tk[t]), once = JSON.stringify(V.io || {});
  V.io = Object.fromEntries(acik.map(m => [m.i, y?.[m.i] || V.io?.[m.i]]).filter(x => x[1])); V.mh ??= {};
  for (const [i, o] of Object.entries(y || {})) if (o.ms) hareketEkle(V.mh, i, 'i', o.ms);
  V.mh = Object.fromEntries(Object.entries(V.mh).filter(([i]) => V.m.some(m => m.i === +i && Date.parse(m.t) > simdi - 2 * 864e5))); // karne, biten maçın son oranını da alsın
  if (y) V.iz = new Date().toISOString();
  return JSON.stringify(V.io) !== once;
}

if (process.argv[2] === 'hafif') {
  const V = yalnizIddaa(oku('site/veri.json')); if (!V) throw new Error('site/veri.json yok');
  V.k ??= {};
  let yeni = await kadroCek(V.m, V.k);
  if (!(Date.now() - Date.parse(V.iz) < 50 * 6e4) && await iddaaIsle(V)) yeni++;
  if (yeni) { V.kz = new Date().toISOString(); yaz('site/veri.json', V); }
  console.log(`hafif: ${yeni} yenilik, ${sayac.sorgu} sorgu`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `yeni=${yeni ? 1 : 0}\n`);
  process.exit(0);
}

// Maçın devre devre istatistiği: önce maçın tamamı, sonra ilk yarı; her biri TURLER sırasıyla 10 sayı.
const ist = oku('veri/istatistik.json', {});
const UZUN = TURLER.length * 2;
async function istatistik(id, evId) {
  if (id in ist && (ist[id] === 0 || ist[id][0].length === UZUN)) return ist[id];
  const s = await q(`/fixtures/statistics?fixture=${id}&half=true`);
  if (s === null) return undefined;                // sorgu başarısız: sonra yeniden denenir
  return (ist[id] = satirlar(s, evId, ['statistics', 'statistics_1h']));
}

// Olaylar ve oyuncular aynı sorguda gelir (20 maç tek sorgu). Oyuncular ay ay ayrı dosyada durur: eski aylar bir daha yazılmaz.
const olay = oku('veri/olay.json', {}), adlar = oku('veri/oyuncu-ad.json', {}), aylar = {};
const ayOku = t => aylar[t.slice(0, 7)] ??= { d: oku(`veri/oyuncu/${t.slice(0, 7)}.json`, {}), yeni: false };
async function ayrinti(maclar) {
  const eksik = maclar.filter(m => !(m.i in olay) || (olay[m.i] && !olay[m.i].q) || !(m.i in ayOku(m.t).d));
  for (const p of parcala(eksik, 20)) for (const f of await q(`/fixtures?ids=${p.map(m => m.i).join('-')}`) || []) {
    olay[f.fixture.id] = olayCikar(f);
    const ay = ayOku(f.fixture.date); ay.d[f.fixture.id] = oyuncuCikar(f, adlar); ay.yeni = true;
  }
}
function kaydet() {
  yaz('veri/istatistik.json', ist); yaz('veri/olay.json', olay); yaz('veri/oyuncu-ad.json', adlar);
  for (const [a, x] of Object.entries(aylar)) if (x.yeni) { yaz(`veri/oyuncu/${a}.json`, x.d); x.yeni = false; }
}

// Oyuncuların sezon toplamı: no → [ad, takım, mevki, maç, ilk 11, dakika, şut, isabetli, ofsayt, faul, aldığı faul, sarı, kırmızı, gol, kurtarış, son 6 maç [dakika, şut, isabetli, ofsayt, faul, kart]]
function oyuncuToplam(maclar) {
  const O = {};
  for (const m of maclar) { const x = ayOku(m.t).d[m.i]; if (!x) continue;
    x.forEach((l, y) => { for (const p of l) {
      const o = (O[p[0]] ??= [adlar[p[0]], 0, {}, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, []]);
      o[1] = y ? m.a : m.h; o[2][p[1]] = (o[2][p[1]] || 0) + 1; o[3]++; o[4] += p[3]; o[5] += p[2];
      for (let i = 4; i < 13; i++) o[i + 2] += p[i];
      o[15].push([p[2], p[4], p[5], p[6], p[7], p[9] + p[10]]); if (o[15].length > 6) o[15].shift();
    } }); }
  for (const o of Object.values(O)) o[2] = Object.entries(o[2]).sort((x, y) => y[1] - x[1])[0][0];
  return O;
}

try {
  await kotaOku();
  const eskiV = oku('site/veri.json', {}), takim = {}, maclar = [], simdi = Date.now(), pencere = simdi + ONUMUZDEKI_GUN * 864e5;
  for (const lig of Object.keys(LIGLER)) {
    const fx = await q(`/fixtures?league=${lig}&season=${SEZON}`) || [];
    if (!fx.length) throw new Error(`${LIGLER[lig]} maçları gelmedi`); // eksik veriyle site yayınlanmaz
    let yeni = 0;
    for (const f of fx) {
      const du = f.fixture.status.short; if (YOK.has(du) || elemeMi(f)) continue;
      takim[f.teams.home.id] = f.teams.home.name; takim[f.teams.away.id] = f.teams.away.name;
      const m = { ...ozet(f), l: +lig, w: f.league.round, s: null };
      if (BITTI.has(du)) {
        if (!(m.i in ist) || ist[m.i]?.[0]?.length < UZUN) yeni++;
        m.s = await istatistik(m.i, m.h) || null;
        if (sayac.sorgu % 100 === 0) kaydet();
      } else { m.gh = m.ga = null; if (ERTELENDI.has(du)) m.x = 1; }
      maclar.push(m);
    }
    const ligMac = maclar.filter(m => m.l === +lig && m.s);
    await ayrinti(ligMac);
    for (const m of ligMac) if (olay[m.i]) m.e = olay[m.i];
    kaydet();
    console.log(`${LIGLER[lig]}: ${fx.length} maç, ${yeni} yeni istatistik (sorgu ${sayac.sorgu})`);
  }
  maclar.sort((x, y) => x.t < y.t ? -1 : 1);
  const yaklasan = maclar.filter(m => m.gh == null && !m.x && Date.parse(m.t) > simdi - 2 * 36e5 && Date.parse(m.t) < pencere);

  // Lig dışı maçlar (Avrupa ve ülke kupaları): takım → [[gün, kupa]]
  const kupa = {};
  for (const [no, ad] of Object.entries(KUPALAR)) for (const f of await q(`/fixtures?league=${no}&season=${SEZON}`) || []) {
    if (YOK.has(f.fixture.status.short) || ERTELENDI.has(f.fixture.status.short) || f.fixture.status.short === 'TBD') continue;
    for (const t of [f.teams.home.id, f.teams.away.id]) if (takim[t]) (kupa[t] ??= []).push([f.fixture.date.slice(0, 16), ad]);
  }

  // Aralarındaki eski maçlar. Bu sezon oynanmış ama kayıtta olmayan bir maç varsa kayıt eskimiştir, yeniden çekilir.
  const sezonMac = {};
  for (const m of maclar) if (m.s) (sezonMac[ciftAd(m.h, m.a)] ??= []).push(m.i);
  async function eskiMaclar(kayit, cift, kac, tazele) {
    if (tazele || !kayit[cift] || (sezonMac[cift] || []).some(i => !kayit[cift].some(e => e.i === i))) {
      const r = await q(`/fixtures/headtohead?h2h=${cift}&last=${kac}&status=FT`);
      if (r) kayit[cift] = r.map(f => ({ ...ozet(f), lg: f.league.name }));
    }
    const l = [];
    for (const e of kayit[cift] || []) { const s = await istatistik(e.i, e.h); l.push({ ...e, s: s ? s.map(x => x.slice(0, 7)) : null }); }
    return l;
  }

  // Derbiler: listedeki her çift için son 10 maç (maç yakın olsun olmasın)
  const derbiOn = oku('veri/derbi.json', {}), derbi = {}, liste = oku('derbiler.json', { ciftler: [], dis: [] });
  for (const [x, y] of liste.ciftler) if (takim[x] && takim[y]) derbi[ciftAd(x, y)] = await eskiMaclar(derbiOn, ciftAd(x, y), 10);
  // Sitede ligi olmayan ülkelerin derbileri: üç günde bir tazelenir
  const dis = [], disOn = oku('veri/derbi-dis.json', {});
  for (const [ulke, [x, xa], [y, ya]] of liste.dis) {
    const c = ciftAd(x, y), k = (disOn[c] ??= { z: 0 }), bayat = simdi - k.z > 3 * 864e5;
    if (bayat) { const s = await q(`/fixtures/headtohead?h2h=${c}&next=1`); if (s) { k.s = s[0]?.fixture.date || null; k.z = simdi; } }
    dis.push({ u: ulke, h: x, a: y, ad: [xa, ya], s: k.s, m: await eskiMaclar(k, c, 10, bayat) });
  }
  yaz('veri/derbi.json', derbiOn); yaz('veri/derbi-dis.json', disOn); kaydet();
  console.log(`Derbiler: ${Object.keys(derbi).length} çift, lig dışı ${dis.length} (sorgu ${sayac.sorgu})`);

  // Yaklaşan maçlar: aralarındaki son 6 maç, eksik oyuncular. Yurt dışı bahis sitelerinin oranları alınmaz (Türkiye'de yasa dışı); oran yalnız İddaa'dan.
  const h2hOn = oku('veri/h2h.json', {}), h2h = {}, mh = yalnizIddaa(eskiV).mh || {};
  for (const m of yaklasan) { const cift = ciftAd(m.h, m.a); if (!derbi[cift]) h2h[cift] = await eskiMaclar(h2hOn, cift, 6); }
  yaz('veri/h2h.json', h2hOn); kaydet();
  const eksik = {};
  for (const p of parcala(yaklasan, 20)) for (const x of await q(`/injuries?ids=${p.map(m => m.i).join('-')}`) || []) {
    const l = (eksik[x.fixture.id] ??= []); if (!l.some(y => y[1] === x.player.id)) l.push([x.team.id, x.player.id, x.player.name, x.player.type === 'Questionable' ? 1 : 0, x.player.reason || '']);
  }
  const kadro = Object.fromEntries(Object.entries(eskiV.k || {}).filter(([i]) => maclar.some(m => m.i === +i && m.gh == null)));
  await kadroCek(maclar, kadro);

  const V = { g: new Date().toISOString(), lig: LIGLER, tk: takim, m: maclar, h2h, d: derbi, dis, mh, io: eskiV.io, y: kupa, sk: eksik, k: kadro, hg: oku('veri/hakem-gecen.json', []), gt: gecenGuc(maclar) };
  await iddaaIsle(V); kazananYaz(V);
  yaz('site/veri.json', V);
  yaz('site/oyuncu.json', oyuncuToplam(maclar.filter(m => m.s)));
  karneIsle(V);
  console.log(`BİTTİ: ${maclar.filter(m => m.s).length} oynanmış maç, ${yaklasan.length} yakın maç, ${Object.keys(V.io || {}).length} maçta İddaa oranı, ${Object.keys(eksik).length} maçta eksik listesi, ${sayac.sorgu} sorgu`);
} catch (e) {
  kaydet();
  // Günlük sınır dolduysa site durmaz: son yayınlanan maç verisi, yeni sayfa ve yeni hesapla yeniden yayınlanır.
  const V = e.message === 'GUN_SINIRI' && oku('site/veri.json');
  if (V && oku('site/oyuncu.json')) {
    yalnizIddaa(V); V.gt = gecenGuc(V.m); await iddaaIsle(V); kazananYaz(V); yaz('site/veri.json', V);
    karneIsle(V);
    console.log(`Günlük sınır doldu (${sayac.sorgu} sorgu): ${V.g} tarihli veriyle yayınlanıyor.`);
    process.exit(0);
  }
  console.log(e.message === 'GUN_SINIRI' ? `DURDU: günlük sınıra gelindi (${sayac.sorgu} sorgu). Yarın yeniden çalıştırınca kaldığı yerden sürer.` : 'HATA: ' + e.stack);
  process.exit(1);
}
