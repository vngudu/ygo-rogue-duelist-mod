// Human priors (human-priors.js, 2026-12-02): the CPU reads what logged human duels did with each card, only where its
// own rules have no opinion. Without priors it plays exactly as before; with strong ones its play changes; priors that
// say "humans never use this" cannot switch off an activation the rules would make.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M}=await import('./web/duel.js');
const {humanActivation,humanNudge,humanPosition}=await import('./web/human-priors.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),g=json('data/gauntlet.json');
const cards=[...meta.cards,...meta.tokenCards,...meta.gauntletCards];
let checks=0;
// ---- The rules of the helpers ----
// Priors are per situation (2026-12-04): [n, yes] given for every threat/turn bucket, so any situation finds it.
const everywhere=row=>Object.fromEntries(Object.entries(row).map(([k,b])=>[k,Object.fromEntries(['c:Tm','c:To','c:Sm','c:So'].map(s=>[s,b]))]));
const conv=cards=>Object.fromEntries(Object.entries(cards).map(([c,row])=>[c,everywhere(row)]));
const E=cards=>({humanPriors:{v:2,cards:conv(cards)},lp:[8000,8000],player:0,phase:0,query:()=>[]});
assert.equal(humanActivation(E({}),{code:1},true),null,'no data: no opinion');checks++;
assert.equal(humanActivation(E({1:{chain:[3,3]}}),{code:1},true),null,'too few observations: no opinion');checks++;
assert(humanActivation(E({1:{chain:[10,5]}}),{code:1},true)>=0,'humans chain it often: activate');checks++;
assert.equal(humanActivation(E({1:{chain:[30,0]}}),{code:1},true),null,'humans never chain it: still only the rules decide');checks++;
assert(humanActivation(E({1:{act:[10,8]}}),{code:1},false)>=0&&humanActivation(E({1:{act:[10,2]}}),{code:1},false)===null);checks++;
assert.equal(humanNudge(E({1:{chain:[40,40]}}),{code:1},true,-1),-1,'a "no" stays a "no"');checks++;
assert.equal(humanNudge(E({1:{chain:[40,0]}}),{code:1},true,5),3,'humans who never chain it lower a yes a little');assert.equal(humanNudge(E({1:{chain:[400,0]}}),{code:1},true,1),0,'but never below 0');checks++;
assert(humanNudge(E({1:{chain:[400,400]}}),{code:1},true,50)<=58,'at most 8 points');checks++;
assert.equal(humanPosition(E({1:{pos:[10,10]}}),1),true);assert.equal(humanPosition(E({1:{pos:[10,0]}}),1),false);assert.equal(humanPosition(E({1:{pos:[10,5]}}),1),null);checks++;
// Only the matching situation counts: data from threatened turns says nothing about a quiet board.
const S={humanPriors:{v:2,cards:{1:{chain:{'c:To':[10,10]}}}},lp:[8000,8000],player:0,phase:0,startLPs:[8000,8000]};
S.query=(p,l)=>l===4?(p===0?[{position:1,attack:2500}]:[]):[];
assert(humanActivation(S,{code:1,controller:1},true)>=0,'threatened on their turn: humans chained it');checks++;
S.query=()=>[];assert.equal(humanActivation(S,{code:1,controller:1},true),null,'no threat: no opinion');checks++;
assert.equal(humanActivation({...S,humanPriors:{v:1,cards:{1:{chain:[10,10]}}}},{code:1,controller:1},true),null,'old per-card priors steer nothing');checks++;
// ---- Real duels: CPU against CPU ----
// A later-era table (41): its cards are newer than most of the hand-written rules, so the priors get asked; for early
// tables the rules already have an opinion on nearly every card and the priors only nudge.
const a=g.starters[1],b=g.decks[g.tables[40].opponents[0]];
async function play(priors,seed=100){
 MobileDuel.prototype.humanPriors=priors;
 const e=await new MobileDuel(cards).init([data,scripts]);
 let s=e.start([...a.main],[...b.main],8000,8000,5,seed,[...a.extra],[...b.extra],'',5,null,null);
 const moves=[],positions=[];
 for(let n=0;n<8000&&!s.finished&&e.turn<=12;n++){if(!e.pending)break;const m=e.pending,r=e.auto();moves.push(JSON.stringify(r));if(m.type===M.SELECT_POSITION)positions.push(r.position);s=e.respond(r)}
 const out={moves,positions,errors:[...e.errors],turn:e.turn};e.destroy();return out;
}
const plain=await play(undefined),again=await play(null);
assert.deepEqual(again.moves,plain.moves,'no priors: the CPU plays exactly as before');checks++;
const all=[...a.main,...a.extra,...b.main,...b.extra];
const table=fn=>({v:2,cards:conv(Object.fromEntries(all.map(c=>[c,fn(c)])))});
const keen=await play(table(()=>({chain:[40,40],act:[40,40],pos:[40,0]})));
assert.equal(keen.errors.length,0,keen.errors.slice(0,2).join(' | '));checks++;
assert.notDeepEqual(keen.moves,plain.moves,'strong priors change the CPU\'s play');checks++;
const never=await play(table(()=>({chain:[40,0],act:[40,0]})));
assert.deepEqual(never.moves,plain.moves,'"humans never use these" switches nothing off here');checks++;
assert.equal(never.errors.length,0);checks++;
console.log(`PASS human priors: plain ${plain.moves.length} moves, keen ${keen.moves.length} (positions ${keen.positions.join(',')||'-'}), never ${never.moves.length} (${checks} checks)`);
MobileDuel.prototype.humanPriors=undefined;
