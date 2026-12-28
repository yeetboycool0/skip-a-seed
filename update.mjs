// Runs every hour on GitHub: asks Roblox for the newest numbers and writes data.json. The key comes from the secret ROBLOX_KEY and is never written anywhere.
import { readFileSync, writeFileSync } from 'node:fs';
const UNI = 10794486795, KEY = process.env.ROBLOX_KEY, API = 'https://apis.roblox.com/analytics-query-api/';
// Roblox name -> [our name, times]: Roblox gives percentages as 0.5 for 50%
const MET = { UniqueUsersWithImpressions: ['seen', 1], ImpressionCVR: ['icvr', 100], ClickCVR: ['ccvr', 100], RFYPlayThroughRate: ['ptr', 100], RFYDuration0To60: ['b60', 100], RFYDuration61To180: ['b180', 100], AverageSessionLengthMinutes: ['session', 1], ForwardD1Retention: ['d1', 100], ForwardD7Retention: ['d7', 100], DailyActiveUsers: ['dau', 1], PayingUsersCVR: ['payers', 100], AverageRevenuePerPayingUser: ['arppu', 1], DailyRevenue: ['robux', 1], SponsoredAdsImpressions: ['adi', 1], SponsoredAdsClicks: ['adc', 1], SponsoredAdsSpendUsd: ['ads', 1] };
const FIRST = '2026-12-25', data = JSON.parse(readFileSync('data.json', 'utf8')), wait = ms => new Promise(r => setTimeout(r, ms));
async function metric(name) {
  const now = Date.now(), from = new Date(Math.max(Date.parse(FIRST), now - 35 * 864e5)).toISOString().slice(0, 10), h = { 'x-api-key': KEY, 'Content-Type': 'application/json' };
  let r = await fetch(`${API}v1/universes/${UNI}/metrics`, { method: 'POST', headers: h, body: JSON.stringify({ metric: name, granularity: 'OneDay', startTime: from + 'T00:00:00Z', endTime: new Date(now + 864e5).toISOString().slice(0, 10) + 'T00:00:00Z' }) });
  if (r.status == 401 || r.status == 403) throw Error('Roblox does not accept the key (' + r.status + ')');
  let j = await r.json(); for (let i = 0; i < 10 && !j.done && j.path; i++) { await wait(2000); j = await (await fetch(API + j.path, { headers: h })).json() }
  if (!j.done || j.error) throw Error(j.error?.message || 'no answer'); return j.response.values[0]?.dataPoints || [];
}
let good = 0;
if (KEY) for (const [name, [k, x]] of Object.entries(MET)) {
  try { for (const p of await metric(name)) { if (typeof p.value != 'number') continue; const d = p.time.slice(0, 10); if (d < FIRST) continue; (data.days[d] ||= {})[k] = Math.round(p.value * x * 1000) / 1000 } good++ }
  catch (e) { console.log(name + ': ' + e.message); if (/key/.test(e.message)) break }
} else console.log('No key yet: only the live numbers are saved.');
if (good) data.at = new Date().toISOString();
try { const g = (await (await fetch('https://games.roblox.com/v1/games?universeIds=' + UNI)).json()).data[0]; if (typeof g.visits == 'number') data.live = [...(data.live || []), { t: new Date().toISOString().slice(0, 16) + 'Z', p: g.playing, v: g.visits, f: g.favoritedCount }].slice(-24 * 45) } catch (e) { console.log('live: ' + e.message) }
writeFileSync('data.json', JSON.stringify(data)); console.log(`${good} of ${Object.keys(MET).length} numbers read`);
if (KEY && !good) process.exitCode = 1;
