// Pendulum Summons for Locals Gauntlet levels 51-62 (user, 2026-11-29: "Yes, start Pendulum") on the Gauntlet's rule set
// with Master Rule 3 (engine.js rules 'pendulum' = 'mr3': two separate Pendulum Zones, SZONE 6 and 7).
// Player: Flash Knight (Scale 7) and Dragon Horn Hunter (Scale 3) go to the Pendulum Zones, a Pendulum Summon brings out
// two monsters, then a Tribute Summon sends a Pendulum Monster face-up to the Extra Deck, from where the next turn's
// Pendulum Summon offers it again. CPU: it sets two Scales that leave a range and Pendulum Summons, and it never sets
// two Scale 3s, which leave no Level between them.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const FLASH=17390179,HORN=21970285,MANDRAGON=19474136,OX=meta.cards.find(c=>c.name==='Battle Ox').id;
const extraCards=[FLASH,HORN,MANDRAGON].map(id=>meta.gauntletCards.find(c=>c.id===id));
let checks=0;
assert.deepEqual([FLASH,HORN,MANDRAGON].map(id=>data[id].lscale),[7,3,2],'Pendulum Scales come from cards.cdb');checks++;
assert(extraCards.every(c=>c.type.startsWith('Pendulum')),'Pendulum Monsters are labelled as such');checks++;
const pattern=n=>Array.from({length:40},(_,i)=>n[i%n.length]);
const engine=async()=>new MobileDuel([...meta.cards,...meta.tokenCards,...extraCards]).init([data,scripts]);

// Master Rule 3 has no first-turn draw (2026-12-07, rules by date), so the player is dealt 6 to keep the same opening.
async function player(){
 const e=await engine();let s=e.start(pattern([FLASH,HORN,MANDRAGON]),Array(40).fill(OX),8000,8000,6,11,[],[],'',5,null,'pendulum');
 const out={zones:e.query(0,L.SZONE).length,scales:[],first:0,tributed:false,faceUpExtra:0,fromExtra:false};let summons=0,picked=0;
 for(let i=0;i<4000&&!s.finished&&e.turn<=4;i++){const m=e.pending;if(!m)break;
  if(m.player===0&&m.type===M.SELECT_IDLECMD){
   if(summons===1&&!out.tributed){out.first=e.query(0,L.MZONE).filter(Boolean).length;out.frames=(e.effectTargets||[]).length}
   const scales=e.query(0,L.SZONE).slice(6,8);out.scales=scales.map(c=>c?.code??null);
   const scale=[FLASH,HORN].find(code=>!scales.some(c=>c?.code===code));
   const place=scale&&m.activates.findIndex(c=>c.code===scale&&c.location===L.HAND&&Number(c.description)===1160);
   if(place>=0){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:place});continue}
   const pendulum=m.special_summons.findIndex(c=>c.location===L.SZONE&&c.sequence>=6);
   if(pendulum>=0&&summons<2){summons++;picked=0;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:pendulum});continue}
   const tribute=m.summons.findIndex(c=>c.code===MANDRAGON);
   if(tribute>=0&&!out.tributed){out.tributed=true;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index:tribute});continue}
   s=e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
  // The Pendulum Summon picks: two monsters the first time (not Mandragon, kept for the Tribute Summon), the face-up
  // Flash Knight from the Extra Deck the second time.
  if(m.player===0&&m.type===M.SELECT_UNSELECT_CARD&&summons){
   if(summons===2&&m.select_cards.some(c=>c.location===L.EXTRA))out.fromExtra=true;
   const want=summons===1?m.select_cards.findIndex(c=>c.code!==MANDRAGON&&c.location===L.HAND):m.select_cards.findIndex(c=>c.location===L.EXTRA);
   if(picked<(summons===1?2:1)&&want>=0){picked++;s=e.respond({type:R.SELECT_UNSELECT_CARD,index:want});continue}
   if(m.can_finish){s=e.respond({type:R.SELECT_UNSELECT_CARD,index:null});continue}}
  // Tribute Flash Knight for Mandragon: a Pendulum Monster leaves the field face-up to the Extra Deck.
  if(m.player===0&&m.type===M.SELECT_TRIBUTE){const at=m.selects.findIndex(c=>c.code===FLASH);if(at>=0){s=e.respond({type:R.SELECT_TRIBUTE,indicies:[at]});out.faceUpExtra=e.query(0,L.EXTRA).filter(c=>c&&(c.position&5)).length;continue}}
  s=e.respond(e.auto())}
 out.monsters=e.query(0,L.MZONE).filter(Boolean).map(c=>c.code);out.errors=e.errors.length;e.destroy();return out;
}

async function cpu(deck){
 const e=await engine();let s=e.start(Array(40).fill(OX),deck,8000,8000,5,11,[],[],'',5,null,'pendulum');
 const out={scales:[],pendulum:0,errors:0};
 for(let i=0;i<4000&&!s.finished&&e.turn<=4;i++){const m=e.pending;if(!m)break;const r=e.auto();
  if(m.player===1&&m.type===M.SELECT_IDLECMD&&r.action===I.SELECT_SPECIAL_SUMMON&&m.special_summons[r.index].location===L.SZONE)out.pendulum++;
  s=e.respond(r);out.scales=e.query(1,L.SZONE).slice(6,8).map(c=>c?.code??null)}
 out.monsters=e.query(1,L.MZONE).filter(Boolean).length;out.errors=e.errors.length;e.destroy();return out;
}

const me=await player();
console.log('player',JSON.stringify(me));
assert.equal(me.zones,8,'the Pendulum rule set has Spell & Trap zones 6 and 7');checks++;
assert.equal(me.first,2,'one Pendulum Summon brings out two monsters at once');checks++;
assert.equal(me.frames,0,"the Scales lose their Selected frame once the Summon is done");checks++;
assert(me.tributed&&me.faceUpExtra>=1,'a Pendulum Monster leaving the field goes face-up to the Extra Deck');checks++;
assert(me.fromExtra,'the next Pendulum Summon offers the face-up Pendulum Monster from the Extra Deck');checks++;
assert.equal(me.errors,0,'no script errors');checks++;
const smart=await cpu(pattern([FLASH,HORN,MANDRAGON]));
console.log('cpu',JSON.stringify(smart));
assert(smart.pendulum>=1,'the CPU Pendulum Summons');checks++;
assert(smart.scales.every(Boolean)&&new Set(smart.scales.map(c=>data[c].lscale)).size===2,'the CPU sets two different Scales');checks++;
const same=await cpu(pattern([HORN,HORN,OX]));
console.log('cpu, Scale 3 only',JSON.stringify(same));
assert(same.scales.every(c=>c===null),'the CPU keeps Scale 3s in the hand when no Level fits between them');checks++;
console.log(`PASS Pendulum Zones and Pendulum Summons on the Gauntlet's rule set (${checks} checks)`);
