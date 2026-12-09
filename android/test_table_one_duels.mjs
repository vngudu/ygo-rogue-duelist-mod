// Table One (user, 2026-11-29: King of the Hill of the Master Duel mod): roster decks of every format load and duel.
// For each format, CPU against CPU with six of its 400 characters (every 67th, so all eras of the roster come up),
// on the rules mobile.js picks: Link Zones when a deck has a Link Monster, Pendulum Zones when one has a Pendulum
// Monster, else the Gauntlet's plain rule set. No card may be unknown to the engine and no script may fail.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),t1=json('data/table-one.json');
const cards=new Map([...meta.cards,...meta.tokenCards,...meta.gauntletCards].map(c=>[c.id,c]));
let checks=0;
for(const id of t1.cards.map(c=>c.id))assert(cards.has(id),`Table One-only card ${id} is in the build (content.gauntletCards)`);checks++;
const seen={};
for(const f of t1.formats){
 const ids=new Set([...Object.keys(f.pool).map(Number),...f.characters.flatMap(c=>[...c.main,...c.extra])]);
 const missing=[...ids].filter(id=>!data[id]||!cards.has(id));
 assert.deepEqual(missing,[],`${f.name}: every card has engine data and a card entry`);checks++;
 for(let i=0;i<f.characters.length;i+=67){
  const a=f.characters[i],b=f.characters[(i+200)%f.characters.length];
  const holds=bit=>[a,b].some(d=>[...d.main,...d.extra].some(id=>cards.get(id)?.data?.type&bit));
  const rules=holds(0x4000000)?'link':holds(0x1000000)?'pendulum':null;
  const e=await new MobileDuel([...cards.values()]).init([data,scripts]);
  let s=e.start([...a.main],[...b.main],8000,8000,5,i+11,[...a.extra],[...b.extra],'',5,null,rules);
  for(let n=0;n<6000&&!s.finished&&e.turn<=8;n++){if(!e.pending)break;s=e.respond(e.auto())}
  assert.equal(e.errors.length,0,`${f.name}: ${a.name} vs ${b.name}: ${e.errors.slice(0,2).join(' | ')}`);checks++;
  seen[f.id]=(seen[f.id]||[]).concat(`${a.name} vs ${b.name} (${rules||'plain'}, turn ${e.turn}${s.finished?', finished':''})`);
  e.destroy();
 }
}
for(const [f,list] of Object.entries(seen))console.log(f,list.join('; '));
assert(seen.toss.some(x=>x.includes('(link')),'TOSS duels get the Extra Monster Zones');checks++;
assert(seen.goat.every(x=>x.includes('(plain')),'GOAT duels keep the plain field');checks++;
console.log(`PASS Table One roster decks duel in every format (${checks} checks)`);
