// Rush card probe (2026-11-30): plays Rush-rule duels in the bundled engine with every card of data/rush-cards.json
// (batches of 40 per deck, both seats, the CPU policy answering every prompt) and lists the cards whose scripts
// raise errors. tools/import_rush.py leaves out the cards listed under "broken".
//   node tools/probe_rush.mjs [--write]     --write records the failing cards in data/rush-cards.json "broken"
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const {MobileDuel} = await import(new URL('../android/web/duel.js', import.meta.url));
const read = p => JSON.parse(fs.readFileSync(ROOT + p, 'utf8'));
const meta = read('android/web/content.json'), data = read('android/web/engine-data.json'), scripts = read('android/web/scripts.json');
const rush = read('data/rush-cards.json');
for (const c of rush.cards) {
  data[String(c.id)] = c.data;
  if (c.script) scripts[`c${c.id}.lua`] = fs.readFileSync(ROOT + `runtime/script/rush/c${c.id}.lua`, 'utf8');
}
const cards = [...meta.cards, ...rush.cards];
const extra = c => c.data.type & 0x40;
const main = rush.cards.filter(c => !extra(c)), fus = rush.cards.filter(extra);
const bad = new Map(), seen = new Set();
const blame = (text, ids) => {
  const m = String(text).match(/c(\d{6,10})\.lua/);
  const id = m ? Number(m[1]) : null;
  if (id && ids.has(id)) { bad.set(id, bad.get(id) || text); return; }
  for (const i of ids) if (!bad.has(i)) seen.add(`unattributed: ${String(text).slice(0, 160)}`);
};
let duels = 0, steps = 0, crashes = 0;
const BATCH = 40;
for (let i = 0; i < main.length; i += BATCH) {
  const batch = main.slice(i, i + BATCH).map(c => c.id);
  while (batch.length < BATCH) batch.push(batch[batch.length % Math.max(1, batch.length)]);
  const ex = fus.slice((i / BATCH * 5) % Math.max(1, fus.length), (i / BATCH * 5) % Math.max(1, fus.length) + 5).map(c => c.id);
  const ids = new Set([...batch, ...ex]);
  for (const seed of [i + 1, i + 7]) {
    const duel = await new MobileDuel(cards).init([data, scripts]);
    try {
      duel.start(batch, [...batch].reverse(), 8000, 8000, 5, seed, ex, ex, '', 5, null, {rush: true});
      for (let n = 0; n < 500 && duel.pending && !duel.finished; n++, steps++) duel.respond(duel.auto());
    } catch (e) { crashes++; blame(e?.message || e, ids); }
    for (const err of duel.errors) blame(err, ids);
    duel.destroy?.(); duels++;
  }
  if (i % 400 === 0) console.log(`${i}/${main.length} cards, ${duels} duels, ${bad.size} failing`);
}
console.log(`done: ${duels} duels, ${steps} steps, ${crashes} crashes, ${bad.size} failing cards`);
for (const [id, text] of [...bad].slice(0, 25)) console.log(id, String(text).slice(0, 180));
for (const s of [...seen].slice(0, 10)) console.log(s);
if (process.argv.includes('--write')) {
  rush.broken = [...new Set([...(rush.broken || []), ...bad.keys()])].sort((a, b) => a - b);
  fs.writeFileSync(ROOT + 'data/rush-cards.json', JSON.stringify(rush, null, 0));
  console.log('recorded', rush.broken.length, 'broken cards');
}
