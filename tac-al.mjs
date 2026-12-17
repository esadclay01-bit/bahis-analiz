// Taç atışı ve kale vuruşu: API-Football bu iki sayıyı vermiyor, SofaScore'dan Apify (scrapesage/sofascore-scraper) ile alınır.
// Kullanım: node tac-al.mjs <Apify veri kümesi adresi ya da kimliği> [...]   → veri/tac-kale.json'a eklenir (aynı maç iki kez yazılmaz).
// Satır: [başlama (sn), SofaScore lig no, ev adı, deplasman adı, ev taç, dep taç, ev kale vuruşu, dep kale vuruşu]
import { oku, yaz } from './api.mjs';
const DOSYA = 'veri/tac-kale.json';
const D = oku(DOSYA, { maclar: {}, lig: {} });
const ALAN = 'matchId,startTimestamp,uniqueTournamentId,uniqueTournamentName,homeTeamName,awayTeamName,statistics';
let yeni = 0, bos = 0;
for (const a of process.argv.slice(2)) {
  const url = a.startsWith('http') ? a : `https://api.apify.com/v2/datasets/${a}/items`;
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'format=json&fields=' + ALAN);
  if (!r.ok) { console.log('açılamadı', a, r.status); continue; }
  for (const x of await r.json()) {
    const s = x.statistics || {}, v = k => [s[k]?.home, s[k]?.away];
    const [th, ta] = v('throwIns'), [gh, ga] = v('goalKicks');
    if ([th, ta, gh, ga].some(n => typeof n !== 'number')) { bos++; continue; }
    if (!(x.matchId in D.maclar)) yeni++;
    D.maclar[x.matchId] = [x.startTimestamp, x.uniqueTournamentId, x.homeTeamName, x.awayTeamName, th, ta, gh, ga];
    D.lig[x.uniqueTournamentId] = x.uniqueTournamentName;
  }
}
D.g = new Date().toISOString();
yaz(DOSYA, D);
console.log(`yeni ${yeni}, istatistiği olmayan ${bos}, toplam ${Object.keys(D.maclar).length}`);
