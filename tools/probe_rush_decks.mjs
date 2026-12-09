// Rush character decks in the bundled engine (2026-11-30): plays Table One Rush character decks against each other under
// Rush rules with the CPU policy on both seats and reports script errors, turns and how the duels end.
//   node tools/probe_rush_decks.mjs [duels=20]
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const {MobileDuel} = await import(new URL('../android/web/duel.js', import.meta.url));
const read = p => JSON.parse(fs.readFileSync(ROOT + p, 'utf8'));
const meta = read('android/web/content.json'), data = read('android/web/engine-data.json'), scripts = read('android/web/scripts.json');
const era = read('data/rush-era.json');
const cards = [...meta.cards, ...(meta.gauntletCards || [])];
const chars = era.format.characters, n = Number(process.argv[2]) || 20;
let errors = 0, done = 0, turns = 0, ended = 0;
for (let i = 0; i < n; i++) {
  const a = chars[(i * 7) % chars.length], b = chars[(i * 13 + 5) % chars.length];
  const duel = await new MobileDuel(cards).init([data, scripts]);
  try {
    duel.start(a.main, b.main, 8000, 8000, 5, i + 1, a.extra, b.extra, '', 5, null, {rush: true});
    let steps = 0;
    for (; steps < 3000 && duel.pending && !duel.finished; steps++) duel.respond(duel.auto());
    const s = duel.snapshot?.() || duel.state?.() || {};
    const turn = s.turn ?? duel.turn ?? '?';
    turns += Number(turn) || 0; if (duel.finished) ended++;
    console.log(`${a.name} vs ${b.name}: ${duel.finished ? 'winner ' + JSON.stringify(duel.finished) : 'unfinished'} turn ${turn} LP ${JSON.stringify(s.lp ?? duel.lp)} steps ${steps}`);
  } catch (e) { errors++; console.log('crash', a.id, b.id, e?.message || e); }
  for (const err of duel.errors) { errors++; console.log('script error', String(err).slice(0, 200)); }
  duel.destroy?.(); done++;
}
console.log(`done: ${done} duels, ${ended} finished, ${errors} errors, mean turn ${(turns / done).toFixed(1)}`);
