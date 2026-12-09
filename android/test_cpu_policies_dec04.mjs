// CPU tactics adapted from fourlastor/ygo-policies (Apache-2.0, generic stall.rs and staples.rs), user 2026-12-04:
// "yes, add them". CPU = player 1 in every case.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L} from './web/duel.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=(body,lp)=>{let s=`Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,${lp[0]},0,0)\nDebug.SetPlayerInfo(1,${lp[1]},0,0)\n`;for(const p of [0,1])for(let i=0;i<10;i++)s+=add('Kuriboh',p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='',lp=[8000,8000])=>{duel.start([],[],lp[0],lp[1],0,7,[],[],field(body,lp)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=400)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m))}return duel.pending};
const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:duel.auto(m);
// The CPU plays its own prompts; the player passes and ends each of its turns.
const cpuPlays=m=>m.player===1?duel.auto(m):m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:passAll(m);
const names=(p,loc)=>duel.query(p,loc).filter(Boolean).map(c=>duel.name(c.code));
const idleAct=(m,n)=>m.activates.findIndex(c=>duel.name(c.code)===n);
const endTurn=()=>{const m=runTo(m=>m.type===M.SELECT_IDLECMD&&m.player===0,passAll);duel.respond({type:1,action:7,index:null})};
const relics=(mine,theirs=[])=>`-- SHADOW_RUN_AI ${JSON.stringify({activeRelics:[mine,theirs]})}\n`;
const fieldShield='do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_INDESTRUCTABLE_EFFECT) e:SetTargetRange(LOCATION_SZONE,0) e:SetTarget(function(e,c) return c:IsFaceup() and c:IsType(TYPE_FIELD) end) e:SetValue(1) Duel.RegisterEffect(e,0) end\n';
const countLogs=text=>duel.logs.filter(l=>l===text).length;

// The first player to act (start: turn 1, player 0) Summons; the CPU answers with the card named, or not.
const chainPick=(card,drive=passAll,limit=60)=>{const m=runTo(m=>m.player===1&&m.type===M.SELECT_CHAIN&&m.selects.some(c=>duel.name(c.code)===card),drive,limit);if(m?.type!==M.SELECT_CHAIN)return undefined;const r=duel.auto(m);return r.index!=null&&duel.name(m.selects[r.index].code)===card};
const pickCard=n=>m=>m.type===M.SELECT_CARD&&m.player===0?{type:5,indicies:[Math.max(0,m.selects.findIndex(c=>duel.name(c.code)===n))]}:passAll(m);
const idle0=()=>runTo(m=>m.type===M.SELECT_IDLECMD&&m.player===0,passAll);
const summon0=n=>{const m=idle0();const i=m.summons.findIndex(c=>duel.name(c.code)===n);assert(i>=0,'summon '+n);duel.respond({type:1,action:0,index:i})};
const activate0=n=>{const m=idle0();const i=idleAct(m,n);assert(i>=0,'activate '+n);duel.respond({type:1,action:5,index:i})};
// Player 0's third turn, Battle Phase: declare an attack with the named monster (directly when the CPU has none).
const toBattle=()=>{endTurn();runTo(m=>m.player===0&&m.type===M.SELECT_IDLECMD&&duel.turn===3,m=>m.player===1?duel.auto(m):passAll(m));return runTo(m=>m.player===0&&m.type===M.SELECT_BATTLECMD,m=>m.type===M.SELECT_IDLECMD&&m.player===0?{type:1,action:6,index:null}:m.player===1&&m.type!==M.SELECT_CHAIN?duel.auto(m):passAll(m))};
const attack0=(bc,n)=>{const i=bc.attacks.findIndex(c=>duel.name(c.code)===n);assert(i>=0,'attack with '+n);duel.respond({type:0,action:1,index:i})};
try{
 // 1. Torrential Tribute waits while their Normal Summon is still to come: Monster Reborn makes two monsters, a card in
 //    hand could make a third. With nothing left in their hand it takes the two now.
 {
  const torrential=spare=>{start(add('Blue-Eyes White Dragon',0,'MZONE','FACEUP_ATTACK',2)+add('Summoned Skull',0,'GRAVE','FACEUP')+add('Monster Reborn',0,'HAND','FACEDOWN')+(spare?add('Vorse Raider',0,'HAND','FACEDOWN'):'')+add('Torrential Tribute',1,'SZONE','FACEDOWN',2));
   activate0('Monster Reborn');return chainPick('Torrential Tribute',pickCard('Summoned Skull'))};
  ok(torrential(true)===false,'Torrential Tribute waits after Monster Reborn while their Normal Summon is still to come');
  ok(torrential(false)===true,'with no card left in their hand, Torrential Tribute takes both monsters now');
 }
 // 2. Sakuretsu Armor lets a smaller attack through while a stronger attacker can still attack.
 {
  const sak=bewd=>{start(add('Vorse Raider',0,'MZONE','FACEUP_ATTACK',1)+(bewd?add('Blue-Eyes White Dragon',0,'MZONE','FACEUP_ATTACK',2):'')+add('Sakuretsu Armor',1,'SZONE','FACEDOWN',2));const bc=toBattle();attack0(bc,'Vorse Raider');return chainPick('Sakuretsu Armor',passAll,30)};
  ok(sak(true)===false,'Sakuretsu Armor waits for Blue-Eyes White Dragon');
  ok(sak(false)===true,'alone, Vorse Raider is answered');
 }
 // 3. Solemn Judgment lets a Normal Monster's Summon through to a Set Bottomless Trap Hole.
 {
  const solemn=(monster,bottomless)=>{start(add(monster,0,'HAND','FACEDOWN')+add('Solemn Judgment',1,'SZONE','FACEDOWN',2)+(bottomless?add('Bottomless Trap Hole',1,'SZONE','FACEDOWN',3):''));summon0(monster);return chainPick('Solemn Judgment',passAll,30)};
  ok(solemn('Vorse Raider',true)===false,'Vorse Raider: Bottomless Trap Hole answers it for free, no Solemn Judgment');
  ok(solemn('Vorse Raider',false)===true,'Vorse Raider without Bottomless: Solemn Judgment negates it');
  ok(solemn('Breaker the Magical Warrior',true)===true,'an Effect Monster: Solemn Judgment still negates its Summon');
 }
 // 4a. With no attacker of ours, Waboku stops an 800 direct attack.
 {
  const wab=attacker=>{start(add('Dark Gray',0,'MZONE','FACEUP_ATTACK',2)+add('Waboku',1,'SZONE','FACEDOWN',2)+(attacker?add('Vorse Raider',1,'HAND','FACEDOWN'):''));
   const bc=toBattle();if(attacker&&duel.query(1,L.MZONE).filter(Boolean).length)return 'summoned';attack0(bc,'Dark Gray');return chainPick('Waboku',passAll,30)};
  ok(wab(false)===true,'no attacker of ours: Waboku stops 800 damage');
 }
 console.log(`PASS cpu ygo-policies tactics dec04: ${checks} checks (Torrential waits for the Normal Summon, single-attack answers wait, Solemn vs free answer, no-attacker Waboku)`);
}finally{try{duel.destroy()}catch{}}
