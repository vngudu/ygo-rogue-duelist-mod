// Synchro Summons for Locals Gauntlet levels 27-38 (user, 2026-11-29: "Yes, start Synchro"). The duel runs on the
// 2002-era rule set (MODE_MR1/GOAT, engine.js); this checks a Synchro Summon still works there: Normal Summon
// Krebons (Level 2 Tuner) and Gene-Warped Warwolf (Level 4), then Synchro Summon Gaia Knight, the Force of Earth (Level 6, any Tuner) from the
// Extra Deck. The CPU side is checked too: with the same deck it reaches Gaia Knight on its own.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const KREBONS=59575539,WARWOLF=69247929,GAIA=97204936,OX=meta.cards.find(c=>c.name==='Battle Ox').id;
const extraCards=[KREBONS,WARWOLF,GAIA].map(id=>meta.gauntletCards?.find(c=>c.id===id)||{id,name:String(id),data:data[id],strings:[]});
let checks=0;
for(const id of [KREBONS,WARWOLF,GAIA]){assert(data[id],`${id} has engine data`);checks++}
assert(scripts[`c${GAIA}.lua`]&&scripts[`c${KREBONS}.lua`],'Gaia Knight and Krebons have scripts');checks++;

async function run(cpuSide){
 const e=await new MobileDuel([...meta.cards,...meta.tokenCards,...extraCards]).init([data,scripts]);
 const deck=Array.from({length:40},(_,n)=>[KREBONS,WARWOLF][n%2]),other=Array(40).fill(OX);
 const [main0,main1,extra0,extra1]=cpuSide?[other,deck,[],[GAIA]]:[deck,other,[GAIA],[]];
 let s=e.start(main0,main1,8000,8000,5,7,extra0,extra1,''),offered=false,synchro=false;
 const me=cpuSide?1:0;
 for(let i=0;i<6000&&!s.finished&&e.turn<=10&&!synchro;i++){const m=e.pending;if(!m)break;
  if(!cpuSide&&m.player===0&&m.type===M.SELECT_IDLECMD){
   const sp=(m.special_summons||[]).findIndex(c=>c.code===GAIA);
   if(sp>=0){offered=true;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:sp});continue}
   const field=e.query(0,L.MZONE).filter(Boolean).map(c=>c.code);
   const want=field.includes(KREBONS)?WARWOLF:KREBONS,ns=(m.summons||[]).findIndex(c=>c.code===want);
   if(ns>=0){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index:ns});continue}
   s=e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
  s=e.respond(e.auto());
  if(e.query(me,L.MZONE).some(c=>c&&c.code===GAIA))synchro=true}
 const grave=e.query(me,L.GRAVE).filter(Boolean).map(c=>c.code);
 e.destroy();return {offered,synchro,materials:[KREBONS,WARWOLF].every(c=>grave.includes(c))};
}
const player=await run(false);
console.log('player',player);
assert(player.offered,'Gaia Knight is offered as a Special Summon from the Extra Deck');checks++;
assert(player.synchro,'the player Synchro Summons Gaia Knight');checks++;
assert(player.materials,'Krebons and Gene-Warped Warwolf went to the GY as Synchro Material');checks++;
const cpu=await run(true);
console.log('cpu',cpu);
assert(cpu.synchro,'the CPU Synchro Summons Gaia Knight');checks++;
console.log(`PASS Synchro Summons on the Gauntlet's rule set (${checks} checks)`);
