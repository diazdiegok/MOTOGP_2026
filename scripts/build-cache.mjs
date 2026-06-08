import { mkdirSync, writeFileSync } from 'fs';

const API = 'https://api.motogp.pulselive.com/motogp/v1';
const SEASON = 'e88b4e43-2209-47aa-8e83-0e0b1cedde6e';
const CAT = 'e8c110ad-64aa-4e8e-8a86-f2f152f6a942';
const j = (u) => fetch(u).then((r) => r.json());

const events = (await j(`${API}/results/events?seasonUuid=${SEASON}`)).filter((e) => !e.test);
const standings = await j(`${API}/results/standings?seasonUuid=${SEASON}&categoryUuid=${CAT}`);
const races = [];

for (const ev of events.filter((e) => e.status === 'FINISHED')) {
  const sessions = await j(`${API}/results/sessions?eventUuid=${ev.id}&categoryUuid=${CAT}`);
  const rac = sessions.find((s) => s.type === 'RAC' && s.status === 'FINISHED');
  const spr = sessions.find((s) => s.type === 'SPR' && s.status === 'FINISHED');
  const q2 = [...sessions].reverse().find((s) => s.type === 'Q' && s.status === 'FINISHED');
  const entry = { event: ev, rac: null, sprint: null, grid: null };
  if (rac) entry.rac = await j(`${API}/results/session/${rac.id}/classification?test=false&seasonYear=2026`);
  if (spr) entry.sprint = await j(`${API}/results/session/${spr.id}/classification?test=false&seasonYear=2026`);
  if (q2) entry.grid = await j(`${API}/results/session/${q2.id}/classification?test=false&seasonYear=2026`);
  races.push(entry);
  console.log('✓', ev.short_name);
}

mkdirSync('cache', { recursive: true });
writeFileSync('cache/season-2026.json', JSON.stringify({
  generatedAt: new Date().toISOString(),
  seasonId: SEASON,
  categoryId: CAT,
  events,
  standings,
  races,
}));
console.log('Guardado cache/season-2026.json');
