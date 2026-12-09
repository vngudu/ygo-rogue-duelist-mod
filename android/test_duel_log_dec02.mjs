// Duel logs (duel-log.js, user 2026-12-02: "duel behaviour (activations, chains and basically everything) in duel logs
// to continuously feed the AI"): a duel with a human seat records its events and every decision of that seat, with the
// cards it chose, and sends the log once at the end. A duel without a human seat logs nothing, and logging never
// changes the duel: the same seed plays the same duel with and without it.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I}=await import('./web/duel.js');
const {installDuelLog,setDuelLogSink}=await import('./web/duel-log.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),g=json('data/gauntlet.json');
const cards=[...meta.cards,...meta.tokenCards,...meta.gauntletCards];
const a=g.starters[0],b=g.decks[g.tables[0].opponents[0]];
let checks=0;
async function play(human,seed){
 const e=await new MobileDuel(cards).init([data,scripts]);
 if(human)e.humanSeats=[0];
 let s=e.start([...a.main],[...b.main],8000,8000,5,seed,[...a.extra],[...b.extra],'',5,null,null);
 const moves=[];
 for(let n=0;n<8000&&!s.finished&&e.turn<=14;n++){if(!e.pending)break;const r=e.auto();moves.push(JSON.stringify(r));s=e.respond(r)}
 const out={finished:!!s.finished,turn:e.turn,moves,lp:[...e.lp]};e.destroy();return out;
}
// Without the logger: the reference duel.
const plain=await play(true,4242);
installDuelLog(MobileDuel,{M,R,I});
const logs=[];setDuelLogSink(l=>logs.push(l));
const logged=await play(true,4242);
assert.deepEqual(logged.moves,plain.moves,'logging does not change the duel');checks++;
assert.deepEqual(logged.lp,plain.lp);checks++;
if(logged.finished){assert.equal(logs.length,1,'a finished duel sends its log once');checks++}
else{assert.equal(logs.length,0,'an unfinished duel has not sent yet');checks++}
// A second duel on a new engine: the first engine's log (if it had not ended) is sent when that engine starts again;
// here each engine is fresh, so read the log straight from a duel that ends.
let log=logs[0];
if(!log){const e=await new MobileDuel(cards).init([data,scripts]);e.humanSeats=[0];let s=e.start([...a.main],[...b.main],8000,8000,5,4242,[...a.extra],[...b.extra],'',5,null,null);
 for(let n=0;n<8000&&!s.finished&&e.turn<=14;n++){if(!e.pending)break;s=e.respond(e.auto())}
 e.finishDuelLog({ended:'test'});log=logs.at(-1);e.destroy()}
assert(log&&log.v===2,'a log was sent');checks++;
// Each decision carries its situation (2026-12-04, human-priors.js situation()).
assert(log.decisions.every(d=>/^[HML][TS][mo][B-][bea][012]$/.test(d.sit)),'each decision has its situation');checks++;
assert.deepEqual(log.human,[0]);checks++;
assert.equal(log.decks[0].length,a.main.length,'the decks are in the log');checks++;
assert(log.events.length>50,`events recorded (${log.events.length})`);checks++;
const kinds=new Set(log.events.map(e=>e.t));
for(const k of ['NEW_TURN','NEW_PHASE','DRAW','MOVE'])assert(kinds.has(k),`event ${k} logged`),checks++;
assert(![...kinds].some(k=>String(k).startsWith('SELECT_')),'prompts are decisions, not events');checks++;
assert(log.decisions.length>5,`decisions recorded (${log.decisions.length})`);checks++;
assert(log.decisions.every(d=>d.prompt?.t&&d.response&&typeof d.turn==='number'),'each decision has its prompt, response and turn');checks++;
const withCards=log.decisions.filter(d=>d.codes.length);
assert(withCards.length>0&&withCards.every(d=>d.codes.every(c=>typeof c==='number'&&c>0)),'decisions name the cards chosen');checks++;
assert(log.decisions.some(d=>['summons','special_summons','monster_sets','spell_sets','activates','attacks'].includes(d.action)),'idle commands name their action');checks++;
assert(JSON.stringify(log).length<2e6,'a duel log stays small');checks++;
// No human seat: nothing is logged.
const before=logs.length;await play(false,99);
assert.equal(logs.length,before,'CPU-only duels are not logged');checks++;
console.log(`PASS duel logs: ${log.events.length} events, ${log.decisions.length} decisions, ${(JSON.stringify(log).length/1024).toFixed(0)} KB (${checks} checks)`);
