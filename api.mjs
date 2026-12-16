// Ortak: API-Football sorgusu, dosya okuma/yazma, maç yanıtını sıkı biçime çevirme. cek.mjs ve gecen.mjs kullanır.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KUPA_LIG } from './site/model.mjs';

export const KOK = path.dirname(fileURLToPath(import.meta.url));
export const LIGLER = {
  39: 'Premier Lig', 40: 'Championship', 78: 'Bundesliga', 79: '2. Bundesliga', 135: 'Serie A', 136: 'Serie B',
  61: 'Ligue 1', 140: 'La Liga', 141: 'İspanya 2. Lig', 203: 'Süper Lig', 88: 'Eredivisie', 94: 'Portekiz', 144: 'Belçika', 119: 'Danimarka', 179: 'İskoçya',
  2: 'Şampiyonlar Ligi', 3: 'Avrupa Ligi', 848: 'Konferans Ligi',
};
// Avrupa kupalarının eleme turları (temmuz-ağustos) alınmaz: lig aşaması ve sonrası
export const elemeMi = f => KUPA_LIG.has(f.league.id) && /Qualifying|Preliminary|^Play-?offs?( round)?$/i.test(f.league.round || '');
export const SEZON = 2026;
export const TURLER = ['Offsides', 'Total Shots', 'Shots on Goal', 'Yellow Cards', 'Red Cards', 'Corner Kicks', 'Fouls', 'expected_goals', 'Ball Possession', 'Goalkeeper Saves'];
export const BITTI = new Set(['FT', 'AET', 'PEN']);

const ENV = process.env.APIFOOTBALL_ENV || 'C:/Users/Esad C/Downloads/CLAY-FUTBOL-V10-WINDOWS-TAM/CLAY-FUTBOL-V10/.env';
// Anahtar: önce ortam değişkeni (GitHub'da gizli değer), yoksa bu bilgisayardaki V10 .env dosyası
const key = process.env.APIFOOTBALL_KEY || (fs.existsSync(ENV) && (fs.readFileSync(ENV, 'utf8').match(/^APIFOOTBALL_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1]);
if (!key) throw new Error('APIFOOTBALL_KEY bulunamadı');
const ARALIK_MS = 420;          // sorgular arası bekleme (dakikada ~140; paket sınırı 300)
const GUN_SINIRI = 6000;        // günlük kullanım buna ulaşınca durur (V10'a pay kalsın)

export const oku = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(KOK, f), 'utf8')); } catch { return d; } };
export const yaz = (f, v) => { const p = path.join(KOK, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', JSON.stringify(v)); fs.renameSync(p + '.tmp', p); };

export const sayac = { sorgu: 0, once: 0 };
let son = 0;
export async function q(yol) {
  if (sayac.once + sayac.sorgu >= GUN_SINIRI) throw new Error('GUN_SINIRI');
  const bekle = son + ARALIK_MS - Date.now();
  if (bekle > 0) await new Promise(r => setTimeout(r, bekle));
  son = Date.now(); sayac.sorgu++;
  for (let d = 0; d < 3; d++) {
    try {
      const r = await fetch('https://v3.football.api-sports.io' + yol, { headers: { 'x-apisports-key': key } });
      const j = await r.json();
      const hata = j.errors && (Array.isArray(j.errors) ? j.errors.length : Object.keys(j.errors).length);
      if (!hata) return j.response;
      console.log('HATA', yol.slice(0, 80), JSON.stringify(j.errors));
      if (j.errors.rateLimit) await new Promise(r => setTimeout(r, 20000)); else return null;
    } catch (e) { console.log('AĞ', yol.slice(0, 80), e.message); await new Promise(r => setTimeout(r, 5000)); }
  }
  return null;
}
export async function kotaOku() {
  const st = await q('/status'); sayac.once = st?.requests?.current || 0;
  console.log(`paket ${st?.subscription?.plan}, bugün ${sayac.once}/${st?.requests?.limit_day}`);
}
export const parcala = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

// İki takımın istatistik listesinden satırlar; alanlar: ['statistics'] ya da ['statistics','statistics_1h']. Her alan TURLER sırasıyla 10 sayı.
// Kaynağın vermediği sayı null kalır (0 sayılmaz). Maçta şut bilgisi hiç yoksa kaynak o maçı tutmamıştır: 0 döner.
export function satirlar(s, evId, alanlar) {
  const al = (l, ad) => { const v = l?.find(y => y.type === ad)?.value; return v == null ? null : parseFloat(v); };
  if (!s || s.length !== 2 || !s.every(t => al(t.statistics, 'Total Shots') != null)) return 0;
  // Kartı hiç çıkmayan takımda kaynak kart sayısını boş bırakır; ofsayt ise iki takımda da yoksa bilinmiyordur.
  const ikisi = (dv, ad) => s.some(t => al(t[dv], ad) != null);
  const satir = t => alanlar.flatMap(dv => TURLER.map(ad => {
    const v = al(t[dv], ad); if (v != null) return v;
    if (dv === 'statistics' && ad.endsWith('Cards')) return 0;
    return ad !== 'expected_goals' && ikisi(dv, ad) ? 0 : null;
  }));
  return [satir(s.find(t => t.team.id === evId)), satir(s.find(t => t.team.id !== evId))];
}
// Gol, kart, kırmızı kart dakikaları [dakika, yan], penaltı sayısı, dizilişler. Gollerin toplamı skorla tutmuyorsa 0.
export function olayCikar(f) {
  const yan = e => e.team.id === f.teams.home.id ? 0 : 1, dk = e => e.time.elapsed, ol = (f.events || []).filter(e => dk(e) != null && dk(e) <= 120);
  const gol = ol.filter(e => e.type === 'Goal' && e.detail !== 'Missed Penalty' && e.comments !== 'Penalty Shootout');
  const say = l => l.filter(x => x[1] === 0).length === f.goals.home && l.filter(x => x[1] === 1).length === f.goals.away;
  let g = gol.map(e => [dk(e), yan(e)]);
  if (!say(g)) g = gol.map(e => [dk(e), e.detail === 'Own Goal' ? 1 - yan(e) : yan(e)]);
  if (!say(g)) return 0;
  const kart = ol.filter(e => e.type === 'Card');
  return {
    g, k: kart.map(e => [dk(e), yan(e)]), q: kart.filter(e => /red|second yellow/i.test(e.detail)).map(e => [dk(e), yan(e)]),
    p: ol.filter(e => e.type === 'Goal' && /Penalty/.test(e.detail) && e.comments !== 'Penalty Shootout').length,
    d: [f.teams.home.id, f.teams.away.id].map(t => (f.lineups || []).find(x => x.team.id === t)?.formation || ''),
  };
}
// Oyuncular, [ev, deplasman]; her oyuncu: [no, mevki, dakika, ilk 11'de mi, şut, isabetli şut, ofsayt, faul, aldığı faul, sarı, kırmızı, gol, kurtarış]
export function oyuncuCikar(f, adlar) {
  const iki = [f.teams.home.id, f.teams.away.id].map(t => (f.players || []).find(x => x.team.id === t)?.players || []);
  if (iki.some(l => l.length < 11)) return 0;
  return iki.map(l => l.filter(p => p.statistics[0]?.games.minutes > 0).map(p => {
    const s = p.statistics[0]; adlar[p.player.id] = p.player.name;
    return [p.player.id, s.games.position, s.games.minutes, s.games.substitute ? 0 : 1, s.shots.total || 0, s.shots.on || 0, s.offsides || 0, s.fouls.committed || 0, s.fouls.drawn || 0, s.cards.yellow || 0, s.cards.red || 0, s.goals.total || 0, s.goals.saves || 0];
  }));
}
// Avrupa kupası maçında hakemin ülkesi de tutulur (rc): aynı hakem ülkesindeki maçlarıyla birleşsin
export const ozet = f => { const [r = '', rc] = (f.fixture.referee || '').split(',').map(x => x.trim());
  return { i: f.fixture.id, t: f.fixture.date, h: f.teams.home.id, a: f.teams.away.id, r, ...(rc && KUPA_LIG.has(f.league?.id) ? { rc } : {}), gh: f.goals.home, ga: f.goals.away }; };
