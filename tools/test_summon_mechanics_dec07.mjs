// The newer summon mechanics end to end (2026-12-07): the Gauntlet reaches the Synchro, Xyz, Pendulum and Link eras,
// and a wrong OCG_CardData offset once kept every right Pendulum Scale at 0, so no Pendulum Summon was ever offered.
// Each case stages a board with the engine's Debug script, plays the summon through the same prompts a player gets,
// and checks where every card ends up. The Link-era rules (engine.js 'link', Master Rule 5 like Master Duel): Extra
// Monster Zones, Fusion/Synchro/Xyz may go to a Main Monster Zone, and the Pendulum Scales sit in Spell & Trap Zones 1
// and 5. The Pendulum era ('pendulum', Master Rule 3) keeps two separate Pendulum Zones (Spell & Trap sequences 6, 7).
import fs from 'node:fs';import assert from 'node:assert/strict';
import {MobileDuel,L,M} from '../android/web/duel.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../android/web/'+n+'.json',import.meta.url)));
const meta=read('content'),data=read('engine-data'),scripts=read('scripts');
const ID={stargazer:94415058,timegazer:20409757,oddEyes:16178681,darkMagician:46986414,celtic:91152256,proxy:22862454,decode:1861629,junk:63977008,blackRose:73580471,utopia:84013237,ox:5053103};
const e=await new MobileDuel([...meta.cards,...(meta.gauntletCards||[])]).init([data,scripts]);
const add=(code,loc,pos='POS_FACEDOWN',seq=0,seat=0)=>`Debug.AddCard(${code},${seat},${seat},${loc},${seq},${pos})\n`;
// A staged duel: the player's board, then ten Battle Ox in each Deck so nobody decks out. The player goes first.
// Debug.ReloadFieldBegin's second argument is the Master Rule: it adds that rule's flags (5 would add MR5's to any era).
const FLAGS={link:'DUEL_MODE_MR5',pendulum:'DUEL_MODE_MR3'},RULE={link:5,pendulum:3};
function stage(board,rules='link'){
 let s=`Debug.ReloadFieldBegin(${FLAGS[rules]},${RULE[rules]})\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n`+board;
 for(let i=0;i<10;i++)s+=add(ID.ox,'LOCATION_DECK')+add(ID.ox,'LOCATION_DECK','POS_FACEDOWN',0,1);
 e.start([],[],8000,8000,0,7,[],[],s+'Debug.ReloadFieldEnd()\n',0,null,rules);e.core.startDuel(e.h);e.advance();
 assert.equal(e.pending?.type,M.SELECT_IDLECMD,'the staged duel opens in the Main Phase');
}
const name=code=>e.name(code);
// One prompt: the choice whose label matches. Optional trigger prompts ("use the effect?") are declined.
function act(re){
 for(let k=0;k<10;k++){
  const list=e.choices(),c=list.find(c=>re.test(c.label));
  if(c){e.respond(c.response);return c.label}
  const no=[M.SELECT_EFFECTYN,M.SELECT_YESNO,M.SELECT_CHAIN].includes(e.pending?.type)&&list.find(c=>/^(No|Don't|Pass|Cancel)\b/i.test(c.label));
  if(!no)throw Error(`No choice ${re} in: ${list.map(c=>c.label).join(' | ')}`);
  e.respond(no.response);
 }
 throw Error('Too many skipped prompts before '+re);
}
// The prompts that may follow a summon: a zone (the first offered unless told), the position, declined triggers.
function settle(place=/zone/){
 for(let k=0;k<6&&e.pending&&e.pending.type!==M.SELECT_IDLECMD;k++){
  if(e.pending.type===M.SELECT_PLACE)act(place);else if(e.pending.type===M.SELECT_POSITION)act(/Face-up attack/);else act(/^(No|Don't|Pass|Cancel)\b/i);
 }
}
const places=()=>e.pending?.type===M.SELECT_PLACE?e.choices().map(c=>Number(c.label.match(/zone (\d)$/)?.[1])):[];
const fin=()=>{if(e.choices().some(c=>/^Finish/.test(c.label)))act(/^Finish/)};
const zone=(loc,p=0)=>e.query(p,loc);
const scales=()=>{const st=zone(L.SZONE);return e.pendulumSlots().map(i=>st[i]?.code??null)};
const at=code=>zone(L.MZONE).map((c,i)=>c?.code===code?i:-1).filter(i=>i>=0);
const where=code=>['MZONE','GRAVE','EXTRA','HAND','REMOVED'].filter(k=>zone(L[k]).some(c=>c?.code===code));
try{
 // Synchro: Junk Synchron (Tuner, Level 3) + Celtic Guardian (Level 4) = Black Rose Dragon (Level 7), to a Main Monster Zone.
 stage(add(ID.junk,'LOCATION_MZONE','POS_FACEUP_ATTACK',0)+add(ID.celtic,'LOCATION_MZONE','POS_FACEUP_ATTACK',1)+add(ID.blackRose,'LOCATION_EXTRA'));
 act(/^Special summon · Black Rose Dragon/);act(/^Select · Junk Synchron/);act(/^Select · Celtic Guardian/);
 const synchroPlaces=e.choices().map(c=>c.label);
 assert.equal(synchroPlaces.length,7,'a Synchro Monster may go to any of the 5 Main or 2 Extra Monster Zones: '+synchroPlaces);
 settle(/zone 3$/);
 assert.deepEqual(at(ID.blackRose),[2],'Black Rose Dragon in Main Monster Zone 3');
 assert.deepEqual([where(ID.junk),where(ID.celtic)].flat(),['GRAVE','GRAVE'],'both materials in the Graveyard');
 console.log('ok Synchro');

 // Xyz: two Level 4 monsters = Number 39: Utopia (Rank 4) with both as materials, to an Extra Monster Zone.
 stage(add(ID.celtic,'LOCATION_MZONE','POS_FACEUP_ATTACK',0)+add(ID.celtic,'LOCATION_MZONE','POS_FACEUP_ATTACK',1)+add(ID.utopia,'LOCATION_EXTRA'));
 act(/^Special summon · Number 39/);act(/^Select · Celtic/);act(/^Select · Celtic/);
 fin();
 settle(/zone 6$/);
 const utopia=zone(L.MZONE)[5];
 assert.equal(utopia?.code,ID.utopia,'Utopia in the left Extra Monster Zone');
 assert.equal((utopia.overlayCards||[]).length,2,'Utopia holds both Celtic Guardians as material');
 assert.equal(zone(L.GRAVE).length,0,'Xyz Materials stay under the Xyz Monster, not in the Graveyard');
 console.log('ok Xyz');

 // Pendulum from the hand, then Link: the scales 1 and 8 allow Levels 2-7.
 stage(add(ID.stargazer,'LOCATION_HAND')+add(ID.timegazer,'LOCATION_HAND')+add(ID.oddEyes,'LOCATION_HAND')+add(ID.darkMagician,'LOCATION_HAND')+add(ID.celtic,'LOCATION_HAND')+add(ID.proxy,'LOCATION_EXTRA')+add(ID.decode,'LOCATION_EXTRA'));
 act(/^Activate · Stargazer/);settle(/zone 1$/);act(/^Activate · Timegazer/);settle(/zone 5$/);
 assert.deepEqual(e.pendulumSlots(),[0,4],'Link-era Scales use Spell & Trap Zones 1 and 5');
 assert.deepEqual(scales(),[ID.stargazer,ID.timegazer],'Stargazer in Spell & Trap Zone 1, Timegazer in Zone 5');
 assert.equal(zone(L.SZONE).slice(5).filter(Boolean).length,0,'no separate Pendulum Zones in the Link era');
 for(const c of [ID.stargazer,ID.timegazer]){const d=data[c];assert.ok(d.lscale>0&&d.rscale>0,`${name(c)} has both scales in the card data`)}
 act(/^Pendulum Summon/);act(/^Select · Odd-Eyes/);act(/^Select · Dark Magician/);act(/^Select · Celtic/);fin();
 settle();
 for(const c of [ID.oddEyes,ID.darkMagician,ID.celtic])assert.ok(at(c).length===1&&at(c)[0]<5,`${name(c)} Pendulum Summoned to a Main Monster Zone`);
 // A Pendulum Summon from the hand never uses the Extra Monster Zones.
 act(/^Special summon · Proxy Dragon/);act(/^Select · Celtic/);act(/^Select · Dark Magician/);
 fin();
 assert.ok(places().includes(6),'a Link Monster may go to an Extra Monster Zone: '+places());settle(/zone 6$/);
 assert.deepEqual(at(ID.proxy),[5],'Proxy Dragon in the left Extra Monster Zone');
 act(/^Special summon · Decode Talker/);act(/^Select · Proxy/);act(/^Select · Odd-Eyes/);
 fin();
 settle(/zone 6$/);
 assert.deepEqual(at(ID.decode),[5],'Decode Talker in the Extra Monster Zone Proxy Dragon left');
 const extra=zone(L.EXTRA).filter(c=>c?.code===ID.oddEyes);
 assert.equal(extra.length,1,'a Pendulum Monster sent from the field goes to the Extra Deck, not the Graveyard');
 assert.ok(extra[0].position&0x1||extra[0].position&0x4,'face-up in the Extra Deck');
 assert.deepEqual(where(ID.proxy),['GRAVE'],'Proxy Dragon in the Graveyard');
 console.log('ok Pendulum from the hand, Link Summons, Extra Monster Zone, Pendulum Monsters to the Extra Deck');

 // Pendulum from the Extra Deck without a Link Monster: only into an Extra Monster Zone, so only one of the two.
 const scalesOnField=add(ID.stargazer,'LOCATION_PZONE','POS_FACEUP',0)+add(ID.timegazer,'LOCATION_PZONE','POS_FACEUP',1);
 // (LOCATION_PZONE 0 and 1 are Spell & Trap Zones 1 and 5 under the Link rules.)
 stage(scalesOnField+add(ID.oddEyes,'LOCATION_EXTRA','POS_FACEUP')+add(ID.oddEyes,'LOCATION_EXTRA','POS_FACEUP'));
 act(/^Pendulum Summon/);act(/^Select · Odd-Eyes/);
 assert.ok(!e.choices().some(c=>/^Select · Odd-Eyes/.test(c.label)),'a second face-up Pendulum Monster cannot come out without a Link arrow');
 fin();
 if(e.pending?.type===M.SELECT_PLACE)assert.ok(places().every(z=>z>=6),'only the Extra Monster Zones: '+places());settle();
 assert.equal(at(ID.oddEyes).length,1,'one Odd-Eyes on the field');assert.ok(at(ID.oddEyes)[0]>=5,'in an Extra Monster Zone');
 assert.equal(zone(L.EXTRA).filter(c=>c?.code===ID.oddEyes).length,1,'the other stays in the Extra Deck');
 console.log('ok Pendulum from the Extra Deck: Extra Monster Zone only');

 // With Decode Talker in the left Extra Monster Zone (arrows: top, bottom-left, bottom-right) both come out, into the
 // Main Monster Zones it points to: 1 and 3.
 stage(scalesOnField+add(ID.decode,'LOCATION_MZONE','POS_FACEUP_ATTACK',5)+add(ID.oddEyes,'LOCATION_EXTRA','POS_FACEUP')+add(ID.oddEyes,'LOCATION_EXTRA','POS_FACEUP'));
 assert.equal(zone(L.MZONE)[5]?.code,ID.decode,'Decode Talker staged in the left Extra Monster Zone');
 act(/^Pendulum Summon/);act(/^Select · Odd-Eyes/);act(/^Select · Odd-Eyes/);fin();
 const offered=new Set();
 for(let k=0;k<6&&e.pending?.type!==M.SELECT_IDLECMD;k++){places().forEach(z=>offered.add(z));settle()}
 assert.deepEqual(at(ID.oddEyes),[0,2],'both Odd-Eyes in the zones Decode Talker points to');
 if(offered.size)assert.deepEqual([...offered].sort(),[1,3],'only the linked zones were offered');
 assert.equal(zone(L.MZONE)[5].attack,2300+500*2,'Decode Talker gains 500 ATK per monster it points to');
 console.log('ok Pendulum from the Extra Deck into Link arrows, Link Monster ATK boost');
 // The Pendulum era (Master Rule 3): two separate Pendulum Zones, Spell & Trap Zones 1-5 stay free; no Extra Monster Zone.
 stage(add(ID.stargazer,'LOCATION_HAND')+add(ID.timegazer,'LOCATION_HAND')+add(ID.oddEyes,'LOCATION_HAND')+add(ID.darkMagician,'LOCATION_HAND'),'pendulum');
 assert.deepEqual(e.pendulumSlots(),[6,7],'Pendulum-era Scales use the separate zones');
 act(/^Activate · Stargazer/);settle();act(/^Activate · Timegazer/);settle();
 assert.deepEqual(scales(),[ID.stargazer,ID.timegazer],'both Scales in the separate Pendulum Zones');
 assert.equal(zone(L.SZONE).slice(0,5).filter(Boolean).length,0,'Spell & Trap Zones 1-5 stay free');
 act(/^Pendulum Summon/);act(/^Select · Odd-Eyes/);act(/^Select · Dark Magician/);fin();
 assert.ok(places().every(z=>z<=5),'no Extra Monster Zone in the Pendulum era: '+places());settle();
 assert.equal(at(ID.oddEyes).length+at(ID.darkMagician).length,2,'both Pendulum Summoned');
 console.log('ok Pendulum era: separate Pendulum Zones');
 console.log('PASS summon mechanics dec07: Synchro, Xyz, Pendulum (hand and Extra Deck), Link, Extra Monster Zones, Pendulum Monsters to the Extra Deck, Pendulum Zones by era');
}finally{e.destroy()}
