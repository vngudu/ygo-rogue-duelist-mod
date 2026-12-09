// Red-Eyes Darkness Metal Dragon (runtime/script/modes/c88264978.lua, 2026-11-29): the bundled script set has none, so
// the card failed to load in Locals Gauntlet, Table One and Draft Night duels. Its two effects:
// 1. Special Summon it from the hand by banishing 1 face-up Dragon you control (once per turn this way);
// 2. once per turn: Special Summon 1 Dragon, except itself, from the hand or GY.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const REDMD=88264978,cards=[...meta.cards,...meta.tokenCards,...meta.gauntletCards],by=n=>cards.find(c=>c.name===n).id;
const LUSTER=by('Luster Dragon'),OX=by('Battle Ox');
assert(scripts['c88264978.lua'],'the build bundles the script');
const e=await new MobileDuel(cards).init([data,scripts]);
// Our deck: Metal Dragon and Luster Dragon (Level 4 Dragon) in turn, so both are in the opening hand.
let s=e.start(Array.from({length:40},(_,i)=>i%2?LUSTER:REDMD),Array(40).fill(OX),8000,8000,5,3,[],[],'',5);
const out={proc:false,banished:false,onField:false,effect:false,two:false};
for(let n=0;n<3000&&!s.finished&&e.turn<=3;n++){const m=e.pending;if(!m)break;
 if(m.player===0&&m.type===M.SELECT_IDLECMD){
  const field=e.query(0,L.MZONE).filter(Boolean);
  const proc=m.special_summons.findIndex(c=>c.code===REDMD&&c.location===L.HAND);
  const eff=m.activates.findIndex(c=>c.code===REDMD&&c.location===L.MZONE);
  if(!field.length){const ns=m.summons.findIndex(c=>c.code===LUSTER);if(ns>=0){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index:ns});continue}}
  if(out.proc&&!out.measured){out.measured=true;out.banished=e.query(0,L.REMOVED).some(c=>c?.code===LUSTER);out.onField=e.query(0,L.MZONE).some(c=>c?.code===REDMD)}
  if(proc>=0&&!out.proc){out.proc=true;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:proc});continue}
  if(eff>=0&&!out.effect){out.effect=true;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:eff});continue}
  // Back at the idle prompt once the effect resolved (its card choice goes through e.auto()).
  if(out.effect){out.two=e.query(0,L.MZONE).some(c=>c?.code===LUSTER)&&e.query(0,L.MZONE).some(c=>c?.code===REDMD);out.again=eff>=0;s=e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});break}}
 s=e.respond(e.auto())}
console.log(JSON.stringify(out),'errors',e.errors);
assert(out.proc,'Metal Dragon is offered from the hand with a face-up Dragon on the field');
assert(out.banished&&out.onField,'the Summon banishes the Dragon and puts Metal Dragon on the field');
assert(out.effect&&out.two,'its effect Special Summons a Dragon from the hand');
assert(!out.again,'its effect is once per turn');
assert.deepEqual(e.errors,[],'no script errors');
e.destroy();
console.log('PASS Red-Eyes Darkness Metal Dragon: banish procedure and Dragon Special Summon (5 checks)');
