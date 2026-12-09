// Xyz Summons for Locals Gauntlet levels 39-50 (user, 2026-11-29: "Yes, start Xyz") on the Gauntlet's 2002-era rule set
// (MODE_MR1/GOAT, engine.js). The player Normal Summons two Gene-Warped Warwolf (Level 4) on two turns, Xyz Summons
// Number 39: Utopia (2 Level 4 monsters), and negates an attack by detaching a material (the cost prompt picks one
// of the attached cards). The CPU side is checked too: with the same deck it reaches Utopia on its own.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L,B}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const WARWOLF=69247929,UTOPIA=84013237,OX=meta.cards.find(c=>c.name==='Battle Ox').id;
const extraCards=[WARWOLF,UTOPIA].map(id=>meta.gauntletCards?.find(c=>c.id===id)||{id,name:String(id),data:data[id],strings:[]});
let checks=0;
assert(data[UTOPIA]&&scripts[`c${UTOPIA}.lua`],'Utopia has engine data and a script');checks++;

async function run(cpuSide){
 const e=await new MobileDuel([...meta.cards,...meta.tokenCards,...extraCards]).init([data,scripts]);
 const deck=Array(40).fill(WARWOLF),other=Array(40).fill(OX);
 const [main0,main1,extra0,extra1]=cpuSide?[other,deck,[],[UTOPIA]]:[deck,other,[UTOPIA],[]];
 const me=cpuSide?1:0;
 let s=e.start(main0,main1,8000,8000,5,11,extra0,extra1,''),offered=false,xyz=false,materials=0,detachPrompt=null,negated=false,ended=false;
 for(let i=0;i<8000&&!s.finished&&e.turn<=14&&!ended;i++){const m=e.pending;if(!m)break;
  if(!cpuSide&&m.player===0){
   if(m.type===M.SELECT_IDLECMD){
    const sp=(m.special_summons||[]).findIndex(c=>c.code===UTOPIA);
    if(sp>=0){offered=true;s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:sp});continue}
    const ns=(m.summons||[]).findIndex(c=>c.code===WARWOLF);
    if(ns>=0&&!xyz){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index:ns});continue}
    s=e.respond(xyz&&m.to_bp?{type:R.SELECT_IDLECMD,action:I.TO_BP,index:null}:{type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
   // Utopia negates any attack, its own too: attack with it to get the detach prompt.
   if(m.type===M.SELECT_BATTLECMD){const at=(m.attacks||[]).findIndex(c=>c.code===UTOPIA);s=e.respond(at>=0&&!negated?{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index:at}:{type:R.SELECT_BATTLECMD,action:m.to_m2?B.TO_M2:B.TO_EP,index:null});continue}
   // Utopia's attack negation: activate it when offered, then pick the material to detach.
   if(m.type===M.SELECT_CHAIN){const at=(m.selects||[]).findIndex(c=>c.code===UTOPIA);if(at>=0){s=e.respond({type:R.SELECT_CHAIN,index:at});continue}}
   if(m.type===M.SELECT_EFFECTYN&&m.code===UTOPIA&&!negated){s=e.respond({type:R.SELECT_EFFECTYN,yes:true});continue}
   if((m.type===M.SELECT_CARD||m.type===M.SELECT_UNSELECT_CARD)&&(m.selects||m.select_cards||[]).some(c=>c.overlay_sequence!==undefined)){
    const list=m.selects||m.select_cards;detachPrompt={type:m.type,attached:list.every(c=>c.overlay_sequence!==undefined),codes:list.map(c=>c.code)};
    s=e.respond(m.type===M.SELECT_CARD?{type:R.SELECT_CARD,indicies:[0]}:{type:R.SELECT_UNSELECT_CARD,index:0});negated=true;continue}
  }
  s=e.respond(e.auto());
  const mon=e.query(me,L.MZONE).find(c=>c&&c.code===UTOPIA);
  if(mon){xyz=true;materials=Math.max(materials,(mon.overlayCards||[]).length||0)}
  if(cpuSide&&xyz)ended=true;
  if(!cpuSide&&negated&&e.pending?.type===M.SELECT_IDLECMD)ended=true}
 const field=e.query(me,L.MZONE).find(c=>c&&c.code===UTOPIA),after=field?(field.overlayCards||[]).length:null;
 e.destroy();return {offered,xyz,materials,detachPrompt,after};
}
const player=await run(false);
console.log('player',JSON.stringify(player));
assert(player.offered,'Utopia is offered as a Special Summon from the Extra Deck');checks++;
assert(player.xyz,'the player Xyz Summons Utopia');checks++;
assert.equal(player.materials,2,'Utopia holds its two Xyz Materials');checks++;
assert(player.detachPrompt?.attached,'detaching asks for one of the attached materials');checks++;
assert.equal(player.after,1,'one material is left after detaching');checks++;
const cpu=await run(true);
console.log('cpu',JSON.stringify(cpu));
assert(cpu.xyz,'the CPU Xyz Summons Utopia');checks++;
console.log(`PASS Xyz Summons and detaching on the Gauntlet's rule set (${checks} checks)`);
