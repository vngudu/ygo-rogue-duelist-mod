// Link Summons for Locals Gauntlet levels 63-75 (user, 2026-11-29: "Yes, start Link") on the Gauntlet's rule set plus
// Pendulum Zones and the two Extra Monster Zones (engine.js rules 'link': MODE_MR1 | PZONE | EMZONE |
// FSX_MMZONE, the Master Rule 5 way of summoning from the Extra Deck; the Pendulum Scales use Spell & Trap Zones 1 and 5).
// Player: two Gene-Warped Warwolf become Gaia Saber, the Lightning Shadow (Link-3, "2+ monsters"), which must go to an
// Extra Monster Zone (MZONE 5 or 6, in the duel snapshot too); two more Warwolf then Xyz Summon Number 39: Utopia, which
// may use a Main Monster Zone. The opponent holds only Blue-Eyes White Dragon, which it cannot summon.
// CPU, against Battle Ox (on an empty field two direct attacks beat one Link Monster): it Link Summons Gaia Saber
// (2600 ATK), but not Proxy Dragon (1400 ATK) out of two 2000 ATK Warwolf.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const WOLF=69247929,PROXY=22862454,GAIA=67598234,UTOPIA=84013237,BLUE_EYES=meta.cards.find(c=>c.name==='Blue-Eyes White Dragon').id;
const OX=meta.cards.find(c=>c.name==='Battle Ox').id;
const extraCards=[WOLF,PROXY,GAIA,UTOPIA].map(id=>meta.gauntletCards.find(c=>c.id===id));
let checks=0;
const gaia=extraCards.find(c=>c.id===GAIA);
assert(gaia.type==='Link Monster'&&gaia.level===3&&gaia.data.link_marker===42&&gaia.data.defense===0,'Link Rating and Link Arrows come from cards.cdb');checks++;
const engine=async()=>new MobileDuel([...meta.cards,...meta.tokenCards,...extraCards]).init([data,scripts]);

async function player(){
 const e=await engine();let s=e.start(Array(40).fill(WOLF),Array(40).fill(BLUE_EYES),8000,8000,5,11,[GAIA,UTOPIA],[],'',5,null,'link');
 const out={linkOffered:false,places:null,link:null,snapshot:false,xyz:null};
 for(let i=0;i<6000&&!s.finished&&e.turn<=9;i++){const m=e.pending;if(!m)break;
  if(m.player===0&&m.type===M.SELECT_IDLECMD){
   const linkAt=m.special_summons.findIndex(c=>c.code===GAIA),xyzAt=m.special_summons.findIndex(c=>c.code===UTOPIA);
   if(linkAt>=0)out.linkOffered=true;
   if(linkAt>=0&&out.link===null){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:linkAt});continue}
   if(xyzAt>=0&&out.link!==null&&out.xyz===null){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SPECIAL_SUMMON,index:xyzAt});continue}
   const ns=m.summons.findIndex(c=>c.code===WOLF);
   if(ns>=0){s=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index:ns});continue}
   s=e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
  // The Link Summon's zone prompt offers only the Extra Monster Zones (MZONE 5 and 6).
  if(m.player===0&&m.type===M.SELECT_PLACE&&out.link===null&&out.linkOffered&&out.places===null)out.places=e.choices(m).map(c=>c.response.places[0]).filter(p=>p.player===0&&p.location===L.MZONE).map(p=>p.sequence);
  // Link Materials: the two Warwolf on the field.
  if(m.player===0&&m.type===M.SELECT_UNSELECT_CARD){const at=m.select_cards.findIndex(c=>c.location===L.MZONE);if(at>=0){s=e.respond({type:R.SELECT_UNSELECT_CARD,index:at});continue}if(m.can_finish){s=e.respond({type:R.SELECT_UNSELECT_CARD,index:null});continue}}
  s=e.respond(e.auto());
  const mz=e.query(0,L.MZONE);
  const g=mz.findIndex(c=>c?.code===GAIA);if(g>=0&&out.link===null){out.link=g;out.snapshot=e.snapshot().players[0].monsters[g]?.code===GAIA}
  const u=mz.findIndex(c=>c?.code===UTOPIA);if(u>=0&&out.xyz===null)out.xyz=u}
 out.errors=e.errors.length;e.destroy();return out;
}

async function cpu(extra){
 const e=await engine();let s=e.start(Array(40).fill(OX),Array(40).fill(WOLF),8000,8000,5,11,[],extra,'',5,null,'link');
 const out={summoned:[]};
 for(let i=0;i<6000&&!s.finished&&e.turn<=8;i++){const m=e.pending;if(!m)break;const r=e.auto();
  if(m.player===1&&m.type===M.SELECT_IDLECMD&&r.action===I.SELECT_SPECIAL_SUMMON)out.summoned.push(m.special_summons[r.index].code);
  s=e.respond(r)}
 out.errors=e.errors.length;e.destroy();return out;
}

const me=await player();
console.log('player',JSON.stringify(me));
assert(me.linkOffered,'Gaia Saber is offered from the Extra Deck once two monsters are on the field');checks++;
assert(me.places?.length&&me.places.every(q=>q===5||q===6),'a Link Summon goes to an Extra Monster Zone');checks++;
assert([5,6].includes(me.link),'Gaia Saber is in an Extra Monster Zone');checks++;
assert(me.snapshot,'the duel snapshot includes the Extra Monster Zones');checks++;
assert(me.xyz!==null&&me.xyz<5,'an Xyz Monster may still use a Main Monster Zone (Master Rule 5)');checks++;
assert.equal(me.errors,0,'no script errors');checks++;
const strong=await cpu([GAIA,PROXY]);
console.log('cpu',JSON.stringify(strong));
assert(strong.summoned.includes(GAIA),'the CPU Link Summons Gaia Saber');checks++;
const weak=await cpu([PROXY]);
console.log('cpu, Proxy Dragon only',JSON.stringify(weak));
assert(!weak.summoned.includes(PROXY),'the CPU does not trade two 2000 ATK monsters for a 1400 ATK Link Monster');checks++;
console.log(`PASS Extra Monster Zones and Link Summons on the Gauntlet's rule set (${checks} checks)`);
