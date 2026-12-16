// İddaa bülteni: herkese açık, anahtarsız tek istek. Adresi ve alanları açık kaynak iddaa-mcp (MIT, borakilicoglu) ve alibingul-dev/iddaa-scanner gösterdi; kod buradadır.
// Bülten maça bir iki gün kala açılır. Okunamazsa site İddaa oranı olmadan yayınlanır.
const ADRES = 'https://sportsbookv2.iddaa.com/sportsbook/events?st=1&type=0&version=0';
// Seçenek kodu → [istatistik, kapsam]
const AU = { '2_101': ['gol', 'top'], '2_603': ['gol', 'ev'], '2_604': ['gol', 'dep'], '2_48': ['ko', 'top'], '2_822': ['ko', 'ev'], '2_823': ['ko', 'dep'], '2_658': ['kart', 'top'] };

// İddaa'nın Türkçe ya da kısa yazdığı adlar → servisin adı
const ES = { munih: 'munchen', lizbon: 'lisbon', kopenhag: 'copenhagen', marsilya: 'marseille', 'man utd': 'manchester united', 'man city': 'manchester city', 'm gladbach': 'monchengladbach', 'b monchengladbach': 'borussia monchengladbach', psg: 'paris saint germain', 'paris sg': 'paris saint germain', qpr: 'queens park rangers', wba: 'west bromwich albion', 'west brom': 'west bromwich albion', wolves: 'wolverhampton', 'nott m forest': 'nottingham forest', amedspor: 'amed', 'n madeira': 'nacional', 'e cottbus': 'energie cottbus', 'ein frankfurt': 'eintracht frankfurt', psv: 'psv eindhoven', az: 'az alkmaar', 'st gilloise': 'union st gilloise', 'ath bilbao': 'athletic club', 'athletic bilbao': 'athletic club', 'sheff utd': 'sheffield utd', 'sheffield united': 'sheffield utd', 'sheff wed': 'sheffield wednesday' };
const BOS = new Set(['fc', 'sc', 'ac', 'cf', 'afc', 'sk', 'fk', 'as', 'ss', 'us', 'cd', 'ud', 'sd', 'rc', 'vfb', 'vfl', 'tsg', 'sv', 'fsv', 'jk', 'bk', 'if', 'ssc', 'ogc', 'losc', 'kv', 'krc', 'kaa', 'rcd', 'ca', 'cp', 'sl', 'gd', 'the', 'de', 'club', 'calcio', '1', '04', '05', '07', '96', '98', '1899', '1907', '1909']);
export function sade(ad) {
  let s = (ad || '').replace(/ı/g, 'i').replace(/ø/gi, 'o').replace(/æ/gi, 'ae').replace(/ß/g, 'ss').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [a, b] of Object.entries(ES)) s = (' ' + s + ' ').replace(` ${a} `, ` ${b} `).trim().replace(/\b(\w+) \1\b/g, '$1');
  return s.split(' ').filter(x => !BOS.has(x)).join(' ') || s;
}
const ikili = s => { const x = s.replace(/ /g, ''), l = []; for (let i = 0; i < x.length - 1; i++) l.push(x.slice(i, i + 2)); return l; };
export function benzer(a, b) {
  a = sade(a); b = sade(b); if (a === b) return 1;
  const p = ikili(a), q = ikili(b); let n = 0; const r = [...q]; for (const x of p) { const i = r.indexOf(x); if (i >= 0) { n++; r.splice(i, 1); } }
  const A = a.split(' '), B = b.split(' '), [k, u] = A.length <= B.length ? [A, B] : [B, A];
  return Math.max(2 * n / (p.length + q.length || 1), k.every(x => u.includes(x)) && Math.max(...k.map(x => x.length)) > 3 ? .85 : 0);
}
const ALT_TAKIM = /\(K\)|\(W\)|\bU ?\d\d\b|\bII\b|\bB\s*$|Jong/;
// Bizim maç ↔ bülten: başlama saati aynı, iki takımın adı da benzer. Emin olunamayan maç boş kalır.
export function esle(maclar, olaylar, ad) {
  const cift = [];
  for (const m of maclar) for (const e of olaylar) {
    if (Math.abs(e.d * 1000 - Date.parse(m.t)) > 20 * 6e4 || [[e.hn, ad(m.h)], [e.an, ad(m.a)]].some(([x, y]) => ALT_TAKIM.test(x) !== ALT_TAKIM.test(y))) continue;
    const h = benzer(e.hn, ad(m.h)), a = benzer(e.an, ad(m.a)); if (Math.min(h, a) >= .5 || Math.max(h, a) >= .8 && Math.min(h, a) >= .25) cift.push([h + a, m, e]);
  }
  const son = new Map(), dolu = new Set();
  for (const [, m, e] of cift.sort((x, y) => y[0] - x[0])) if (!son.has(m.i) && !dolu.has(e)) { son.set(m.i, e); dolu.add(e); }
  return son;
}
// Bülten satırı → {mb: en az maç sayısı, ms:[1,0,2], kg:[var,yok], cs:[1-0,1-2,0-2], g:[[istatistik, kapsam, çizgi, üst, alt]]}
export function sadelestir(e) {
  const y = { mb: e.mbc, g: [] };
  for (const p of e.m || []) { const o = n => { const v = p.o?.find(x => x.n === n)?.odd; return v > 1 ? v : 0; }, k = `${p.t}_${p.st}`;
    if (k === '1_1') { const l = ['1', '0', '2'].map(o); if (l.every(Boolean)) y.ms = l; }
    else if (k === '2_89') { const l = [o('Var'), o('Yok')]; if (l.every(Boolean)) y.kg = l; }
    else if (k === '2_92') { const l = ['1 ve 0', '1 ve 2', '0 ve 2'].map(o); if (l.every(Boolean)) y.cs = l; }
    else if (AU[k] && +p.sov > 0) { const u = o('Üst'), a = o('Alt'); if (u && a) y.g.push([...AU[k], +p.sov, u, a]); } }
  y.g.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : a[2] - b[2]);
  return y.ms || y.g.length ? y : null;
}
export async function iddaaCek(maclar, ad) {
  try {
    const r = await fetch(ADRES, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('yanıt ' + r.status);
    const ol = ((await r.json()).data?.events || []).filter(e => e.sid === 1), son = {};
    for (const [i, e] of esle(maclar, ol, ad)) { const y = sadelestir(e); if (y) son[i] = y; }
    console.log(`İddaa: bültende ${ol.length} futbol maçı, ${Object.keys(son).length} tanesi bizim maçlarla eşleşti`);
    return son;
  } catch (e) { console.log('İddaa okunamadı:', e.message); return null; }
}
