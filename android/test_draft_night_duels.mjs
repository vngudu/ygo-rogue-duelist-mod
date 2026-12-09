// Draft Night (user, 2026-11-29: Quick Draft of the Master Duel mod): every cube's duelists load and duel.
// Every opponent deck of every cube plays a CPU duel against another duelist of its cube (up to turn 6), on the rules
// mobile.js picks (Link Zones when a deck has a Link Monster, Pendulum Zones for a Pendulum Monster). No card may be
// unknown to the engine and no script may fail. Also: a drafted deck of random cube cards duels too.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),dn=json('data/draft-night.json');
const cards=new Map([...meta.cards,...meta.tokenCards,...meta.gauntletCards].map(c=>[c.id,c]));
let checks=0,duels=0;const summary=[];
for(const id of dn.cards.map(c=>c.id))assert(cards.has(id),`Draft Night-only card ${id} is in the build`);checks++;
const engine=await new MobileDuel([...cards.values()]).init([data,scripts]);
const duel=(a,b,seed)=>{
 const holds=bit=>[a,b].some(d=>[...d.main,...d.extra].some(id=>cards.get(id)?.data?.type&bit));
 const rules=holds(0x4000000)?'link':holds(0x1000000)?'pendulum':null;
 let s=engine.start([...a.main],[...b.main],8000,8000,5,seed,[...a.extra],[...b.extra],'',5,null,rules);
 for(let n=0;n<5000&&!s.finished&&engine.turn<=6;n++){if(!engine.pending)break;s=engine.respond(engine.auto())}
 const errors=[...engine.errors];engine.destroy();return {rules,errors};
};
for(const cube of dn.cubes){
 const ids=new Set([...cube.cards.map(c=>c.id),...cube.opponents.flatMap(o=>[...o.main,...o.extra])]);
 assert.deepEqual([...ids].filter(id=>!data[id]||!cards.has(id)),[],`${cube.name}: every card has engine data and a card entry`);checks++;
 const rulesSeen=new Set();
 for(const [i,o] of cube.opponents.entries()){
  const r=duel(o,cube.opponents[(i+1)%cube.opponents.length],i+7);duels++;rulesSeen.add(r.rules||'plain');
  assert.equal(r.errors.length,0,`${cube.name}: ${o.name}: ${r.errors.slice(0,2).join(' | ')}`);
 }
 checks++;
 // A random draft: 45 Main and up to 15 Extra cube cards, copies respected.
 let x=cube.id.length*7919;const rnd=()=>(x=(Math.imul(x,1103515245)+12345)>>>0)/4294967296;
 const pool=c=>cube.cards.filter(k=>!!k.extra===c).flatMap(k=>Array(Math.min(3,k.copies)).fill(k.id)).sort(()=>rnd()-.5);
 const drafted={main:pool(false).slice(0,45),extra:pool(true).slice(0,cube.extraRounds*3)};
 const r=duel(drafted,cube.opponents[0],99);duels++;
 assert.equal(r.errors.length,0,`${cube.name}: a drafted deck: ${r.errors.slice(0,2).join(' | ')}`);checks++;
 summary.push(`${cube.name}: ${cube.opponents.length} duelists (${[...rulesSeen].join('/')})`);
}

console.log(summary.join('; '));
console.log(`PASS Draft Night cube duelists and drafted decks duel (${duels} duels, ${checks} checks)`);
