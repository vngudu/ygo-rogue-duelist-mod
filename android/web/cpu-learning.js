// The CPU's own experience (user, 2026-12-06: "can we extend our AI learning?" -> "go in with steps 1-4").
//
// Step 1, learning from its own duels: installCpuLearning() wraps DuelEngine once. In every duel, each decision a CPU
// seat makes about a card is recorded with the situation (human-priors.js situation()) and judged afterwards:
//   chain  a chain response or an optional effect: taken (yes) or passed (no), per prompt
//   act    activated on its own turn when it could (yes) or not (no), once per turn and card
//   pos    a summon in Attack Position (yes) or Defense Position (no)
// The reward of a decision mixes what happened up to the CPU's next turn (the change in board value: LP difference,
// monsters on the field and cards in hand, squashed to -1..1) with the duel's result (+1 won, -1 lost, 0 unknown),
// 0.6 and 0.4. At the end of a duel the records go to cpu_learning.py (the sink mobile.js sets), which keeps, per card,
// kind and situation level, the count and reward sum of each arm: [yes n, yes sum, no n, no sum].
//
// The CPU reads the table (e.cpuLearned, or per seat e.cpuLearnedFor for the strength test) through cpuActivation,
// cpuNudge and cpuPosition, asked by smart_policy.js and duel.js only after their own rules and the human priors:
//  - where the rules have no opinion, a card whose "yes" clearly paid off better than "no" is used, and one whose "yes"
//    clearly did worse is held back (more evidence needed for that);
//  - a positive rule score moves by at most 8 points; a rule's "no" (-1) is never changed.
// Exploration (e.cpuExplore, off unless switched on in Settings or by the trainer): where the rules have no opinion and
// the "yes" arm has too few tries, the CPU tries the card now and then, at most 3 times a duel per seat, decided by a
// hash of the duel seed so that it does not depend on Math.random.
//
// Step 2, combos learned from human duels: learning_log.py routes() lists the turn routes (2-6 summons, Special Summons
// and activations in a row) human players made in duels they won, with how often. learnedRoute() lets duel.js follow
// one when its first step is open now and a later step's card is already in hand or on the field; each next step must
// be open and pass the CPU's own checks, else the route is dropped for the turn.
import {situation,levels} from './human-priors.js';
const KINDS=['chain','act','pos'],MZONE=4,HAND=2,GRAVE=16;
const ARM=6,ARM_NO=10,EXPLORE_MAX=3;
let sink=null;
export function setCpuLearningSink(fn){sink=fn}
const num=v=>typeof v==='bigint'?Number(v):Number(v);
// The board value for player p: LP difference in units of 2000, monsters on the field, cards in hand.
function boardValue(e,p){
 try{
  const lp=q=>Number(e.lp?.[q]??8000),count=(q,l)=>(e.query(q,l)||[]).filter(Boolean).length;
  return (lp(p)-lp(1-p))/2000+.4*(count(p,MZONE)-count(1-p,MZONE))+.15*(count(p,HAND)-count(1-p,HAND));
 }catch{return 0}
}
const round=x=>Math.round(x*100)/100;
// Adds one duel's records ([code, kind index, situation, yes 0/1, reward]) to a table's cards (also used by the trainer).
export function addRecords(cards,recs){
 for(const [code,k,sit,yes,reward] of recs||[]){
  const kind=KINDS[k];if(!kind||!(code>0))continue;
  const row=(cards[code]??={})[kind]??={};
  for(const lvl of levels(sit)){const a=row[lvl]??=[0,0,0,0];if(yes){a[0]++;a[1]=round(a[1]+reward)}else{a[2]++;a[3]=round(a[3]+reward)}}
 }
 return cards;
}
function tableFor(e,p){const t=e?.cpuLearnedFor?e.cpuLearnedFor[p]:e?.cpuLearned;return t?.v===1?t:null}
// The arms for this card, kind and situation: the most detailed level where both arms have `min` tries.
function arms(e,code,kind,p,min=ARM){
 const r=tableFor(e,p)?.cards?.[code]?.[kind];if(!r)return null;
 for(const k of levels(situation(e,p)))if(r[k]&&r[k][0]>=min&&r[k][2]>=min)return r[k];
 return null;
}
// How much better "yes" paid off than "no" (each mean pulled towards 0 by 3 tries), and how sure that is.
const advantage=a=>a[1]/(a[0]+3)-a[3]/(a[2]+3),sureness=a=>Math.min(a[0],a[2])/(Math.min(a[0],a[2])+10);
const seat=(e,c)=>num(c?.controller??e.player);
function explore(e,c,chain,p){
 if(!e.cpuExplore)return null;
 const r=tableFor(e,p)?.cards?.[c.code]?.[chain?'chain':'act'],a=r&&levels(situation(e,p)).map(k=>r[k]).find(Boolean);
 if(a&&a[0]>=ARM)return null;
 const key=`${p}:${e.turn}:${c.code}:${chain?1:0}`,done=e.cpuExplored??=new Set();
 if(!done.has(key)){
  if([...done].filter(k=>k.startsWith(p+':')).length>=EXPLORE_MAX)return null;
  const h=(Math.imul(num(e.cpuSeed||1)^Math.imul(e.turn+1,2654435761),40503)+num(c.code))>>>0;if(h%3)return null;
  done.add(key);
 }
 return 35;
}
// Where the rules have no opinion: a score, -1, or null (no change).
export function cpuActivation(e,c,chain){
 const p=seat(e,c),kind=chain?'chain':'act';
 const a=arms(e,num(c?.code),kind,p);
 if(a){
  const adv=advantage(a);
  if(adv>=.12)return Math.min(75,Math.round(30+100*adv));
  if(adv<=-.25&&a[0]>=ARM_NO&&a[2]>=ARM_NO)return -1;
  return null;
 }
 return explore(e,c,chain,p);
}
// Where the rules gave a positive score: at most 8 points either way, never below 0.
export function cpuNudge(e,c,chain,value){
 if(!(value>=0))return value;
 const a=arms(e,num(c?.code),chain?'chain':'act',seat(e,c));if(!a)return value;
 return Math.max(0,value+Math.max(-8,Math.min(8,Math.round(24*advantage(a)*sureness(a)))));
}
// Attack (true) or Defense (false) Position from the CPU's own summons of this card here, or null.
export function cpuPosition(e,code,p){
 const a=arms(e,num(code),'pos',p);if(!a)return null;
 const adv=advantage(a);return adv>=.15?true:adv<=-.15?false:null;
}
// What the CPU learned about one card, in words (Settings > AI learning).
const LEVEL_TEXT=k=>{const [lvl,key]=k.split(':');const lp={H:'high LP',M:'mid LP',L:'low LP'}[key[0]];
 return lvl==='c'?`${key[0]==='T'?'facing a stronger attacker':'no stronger attacker'}, ${key[1]==='m'?'own turn':"opponent's turn"}`
  :`${lp}, ${key[1]==='T'?'facing a stronger attacker':'no stronger attacker'}, ${key[2]==='m'?'own turn':"opponent's turn"}${key[3]==='B'?', Battle Phase':''}`};
export function describeCpuCard(r){
 const out=[],verb={chain:['chaining it pays off','passing pays off'],act:['using it pays off','holding it pays off'],pos:['Attack Position pays off','Defense Position pays off']};
 for(const kind of KINDS){
  const b=r?.[kind];if(!b)continue;
  const mids=Object.keys(b).filter(k=>k.startsWith('m:')&&b[k][0]>=ARM&&b[k][2]>=ARM);
  const keys=[...mids,...Object.keys(b).filter(k=>k.startsWith('c:')&&b[k][0]>=ARM&&b[k][2]>=ARM&&!mids.some(m=>m.slice(3,5)===k.slice(2,4)))];
  for(const k of keys){const a=b[k],adv=advantage(a);if(Math.abs(adv)<.12)continue;
   out.push({n:a[0]+a[2],text:`${LEVEL_TEXT(k)}: ${verb[kind][adv>0?0:1]} (${a[0]} yes, ${a[2]} no)`})}
 }
 return out.sort((x,y)=>y.n-x.n).map(x=>x.text);
}

export function installCpuLearning(DuelEngine,{M,R,I}){
 const proto=DuelEngine.prototype;if(proto.__cpuLearning)return;proto.__cpuLearning=true;
 const start=proto.start,respond=proto.respond;
 proto.start=function(deck,enemy,lp,enemyLP,draw,seed,...rest){
  if(this.cpuLearnData&&!this.cpuLearnData.sent)this.finishCpuLearning(null);
  // Human seats as duel-log.js sees them (the one-shot logSeats first); it reads them inside, so look before.
  const human=this.logSeats?.length?[...this.logSeats]:[...(this.humanSeats||[])];
  this.cpuSeed=num(seed)||1;this.cpuExplored=new Set();this.cpuRoute=null;
  const cpu=[0,1].filter(p=>!human.includes(p));
  this.cpuLearnData=this.cpuLearnRecord!==false&&cpu.length&&!this.replaying?{cpu,recs:[],open:[],act:new Map(),sent:false}:null;
  const s=start.call(this,deck,enemy,lp,enemyLP,draw,seed,...rest);
  this.afterCpuLearning(s);return s;
 };
 proto.respond=function(r){
  const d=this.cpuLearnData,m=this.pending;
  try{if(d&&m)this.recordCpuDecision(d,m,r)}catch{}
  try{if(m?.type===M.SELECT_IDLECMD)this.trackRoute(m,r)}catch{}
  const s=respond.call(this,r);
  this.afterCpuLearning(s);return s;
 };
 proto.afterCpuLearning=function(s){
  const d=this.cpuLearnData;if(!d||d.sent)return;
  try{
   // Short-term rewards once the decider's next turn has come.
   d.open=d.open.filter(x=>{if(this.turn<x.turn+2)return true;x.short=Math.tanh(boardValue(this,x.p)-x.v0);return false});
   if(s?.finished)this.finishCpuLearning(num(s.finished.player));
  }catch{}
 };
 proto.recordCpuDecision=function(d,m,r){
  const p=num(m.player??0);if(!d.cpu.includes(p))return;
  const note=(code,k,yes)=>{code=num(code);if(!(code>0))return;const x={code,k,yes:yes?1:0,p,turn:this.turn,sit:situation(this,p),v0:boardValue(this,p),short:null};d.recs.push(x);d.open.push(x)};
  if(m.type===M.SELECT_CHAIN){
   if(m.forced||!m.selects?.length)return;
   const took=r?.index!=null&&r.index>=0?num(m.selects[r.index]?.code):0;
   for(const code of new Set(m.selects.map(c=>num(c.code))))note(code,0,code===took);
  }else if(m.type===M.SELECT_EFFECTYN)note(m.code,0,!!r?.yes);
  else if(m.type===M.SELECT_POSITION){const pos=num(r?.position);if(pos)note(m.code,2,pos===1||pos===2)}
  else if(m.type===M.SELECT_IDLECMD){
   // Once per turn and card: the record made when it was first offered becomes a yes if it is used later that turn.
   const used=r?.action===I.SELECT_ACTIVATE?num(m.activates?.[r.index]?.code):0;
   // A Normal Summon is an Attack Position choice, a Set a Defense Position one (most summons never ask SELECT_POSITION).
   if(r?.action===I.SELECT_SUMMON)note(m.summons?.[r.index]?.code,2,true);
   else if(r?.action===I.SELECT_MONSTER_SET)note(m.monster_sets?.[r.index]?.code,2,false);
   for(const code of new Set((m.activates||[]).map(c=>num(c.code)))){
    const key=`${this.turn}:${p}:${code}`;let x=d.act.get(key);
    if(!x){note(code,1,false);x=d.recs[d.recs.length-1];d.act.set(key,x)}
    if(code===used&&!x.yes){x.yes=1;x.sit=situation(this,p);x.v0=boardValue(this,p)}
   }
  }
  if(d.recs.length>4000)d.recs.splice(0,d.recs.length-4000);
 };
 // winner: the player who won, -1 or null when unknown (duel left, turn cap).
 proto.finishCpuLearning=function(winner){
  const d=this.cpuLearnData;if(!d||d.sent)return null;d.sent=true;
  const recs=d.recs.map(x=>{
   const short=x.short??Math.tanh(boardValue(this,x.p)-x.v0),out=winner==null||winner<0?0:winner===x.p?1:-1;
   return [x.code,x.k,x.sit,x.yes,round(.6*short+.4*out)];
  }).filter(x=>x[2]);
  const data={v:1,winner:winner??null,turns:this.turn,recs};
  try{if(recs.length)sink?.(data)}catch(e){console.warn('CPU learning:',e)}
  return data;
 };
 // Step 2: the idle actions of this turn (for following a learned route).
 proto.trackRoute=function(m,r){
  const route=this.cpuRoute;if(!route||route.turn!==this.turn||route.player!==num(m.player))return;
  const kind={[I.SELECT_SUMMON]:'s',[I.SELECT_SPECIAL_SUMMON]:'p',[I.SELECT_ACTIVATE]:'a'}[r?.action];if(!kind)return;
  const list={s:m.summons,p:m.special_summons,a:m.activates}[kind],code=num(list?.[r.index]?.code);
  const want=route.steps[route.at];
  if(want&&want[0]===kind&&want[1]===code)route.at++;else route.done=true;
 };
}

// Step 2: the next step of a human route for player p at this idle prompt, as {action, index}, or null.
// ok(kind, card): the CPU's own checks for a step (activation not vetoed, Special Summon allowed).
export function learnedRoute(e,m,p,ok,I){
 const routes=e.humanPriors?.routes;if(!Array.isArray(routes)||!routes.length||e.cpuRoutesOff)return null;
 const lists={s:m.summons||[],p:m.special_summons||[],a:m.activates||[]},action={s:I.SELECT_SUMMON,p:I.SELECT_SPECIAL_SUMMON,a:I.SELECT_ACTIVATE};
 const find=([kind,code])=>{const i=lists[kind].findIndex(c=>num(c.code)===code&&ok(kind,c));return i<0?null:{action:action[kind],index:i}};
 let route=e.cpuRoute;
 if(route&&(route.turn!==e.turn||route.player!==p))route=e.cpuRoute=null;
 if(route&&!route.done){
  const step=route.steps[route.at];if(!step){route.done=true;return null}
  const hit=find(step);if(hit)return hit;
  route.done=true;return null;
 }
 // At most two routes a turn; never one tried and dropped this turn.
 const tried=e.cpuRoutesTried?.turn===e.turn&&e.cpuRoutesTried.player===p?e.cpuRoutesTried:(e.cpuRoutesTried={turn:e.turn,player:p,keys:new Set()});
 if(tried.keys.size>=2)return null;
 const mine=new Set([HAND,MZONE,GRAVE].flatMap(l=>(e.query(p,l)||[]).filter(Boolean).map(c=>num(c.code))));
 for(const r of routes){
  const steps=r.steps;if(!Array.isArray(steps)||steps.length<2||tried.keys.has(r.key))continue;
  if(!steps.slice(1).some(([,code])=>mine.has(code)))continue;
  const hit=find(steps[0]);if(!hit)continue;
  tried.keys.add(r.key);e.cpuRoute={turn:e.turn,player:p,steps,at:0,key:r.key,done:false};
  return hit;
 }
 return null;
}
