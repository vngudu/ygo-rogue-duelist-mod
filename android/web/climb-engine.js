// Labyrinth Run battle engine (user, 2026-12-08: a deckbuilder climb on the duel screen; "give me a full editor ...
// that is capable of creating every effect"). Everything a card, power, relic, enemy move or event does is data in one
// effect language (ops), interpreted here, so climb-editor.js can build any of it. Content comes from climb-content.js
// with the player's custom pack laid over it (setContent).
//
// Rules: LP is health. Damage is a share of the actor's ATK (pct) plus flat; block a share of DEF plus flat. Each turn:
// energy, draw, play cards, end the turn; the hand is discarded (Kept cards stay, Fleeting ones are banished), the draw
// pile reshuffles from the Graveyard, block wears off at the start of its owner's turn, enemies show their next move.
// Traps are Set face-down and trigger on their event (an enemy attack by default). Player choices (discard, discover,
// scry...) pause the op queue until choose() is called; triggers resolve them at random. State is plain JSON for saves.
import {DEFAULT_CONTENT} from './climb-content.js';

const SECTIONS=['powers','cards','relics','enemies','encounters','heroes','events','items'];
let C=DEFAULT_CONTENT,version=0;
// custom: {cards:{id:def}, ..., removed:{cards:[ids]}}: custom entries replace or add to the built-ins.
export function setContent(custom={}){
 const out={};
 for(const s of SECTIONS){const gone=new Set(custom?.removed?.[s]||[]);out[s]={};for(const [k,v] of Object.entries({...(DEFAULT_CONTENT[s]||{}),...(custom?.[s]||{})}))if(!gone.has(k))out[s][k]=v}
 C=out;version++;defs.clear();
}
export const content=()=>C;
export const round50=n=>n<=0?0:n<100?Math.round(n):Math.round(n/50)*50;
const rnd=(r,a)=>a[Math.floor(r()*a.length)];
export function rng(seed=Date.now()){let s=(seed>>>0)||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ---- Card keys: "id" or "id+" (upgraded). def() merges the upgrade over the base card. ----
export const parseKey=k=>typeof k==='object'&&k?parseKey(k.key??k.id):{id:String(k).replace(/\+$/,''),up:String(k).endsWith('+')};
export const keyOf=x=>typeof x==='object'?String(x.key):String(x);
const defs=new Map();
export function def(k){
 const {id,up}=parseKey(k),key=id+(up?'+':'');let d=defs.get(key);if(d)return d;
 const base=C.cards[id];if(!base)return null;
 const u=up&&base.up?base.up:null;
 d={keywords:{},ops:[],...base,...(u||{}),keywords:{...(base.keywords||{}),...(u?.keywords||{})},id,up:!!u,name:(base.name||id)+(u?'+':''),art:base.art??(/^\d+$/.test(id)?Number(id):null)};
 defs.set(key,d);return d;
}
export const canUpgrade=k=>{const {id,up}=parseKey(k);return !up&&!!C.cards[id]?.up};
export const artOf=(section,id)=>{const x=C[section]?.[id];return x?.art??(/^\d+$/.test(String(id))?Number(id):null)};
export const nameOf=(section,id,fallback='')=>C[section]?.[id]?.name||fallback;
const CHOICE_OPS=new Set(['discover','discard','exhaust','upgrade','fetch','scry']);
export const power=id=>C.powers[id]||{name:id};
const isPlayable=d=>d&&!d.keywords?.unplayable&&!['status','curse'].includes(d.type)||d&&d.keywords?.unplayable===false;

// ---- Values: a number, 'stacks', 'X', 'X+1', or {per, n, base}: base + n for each <per>. ----
// Progression (climb-ui.js): ids of cards, relics and consumables not unlocked yet; they are never offered.
let LOCKED=new Set();
export function setLocked(ids){LOCKED=new Set([...(ids||[])].map(String))}
export const isLocked=id=>LOCKED.has(String(id));
export const PER={stacks:'stack',X:'energy spent (X)',hand:'card in hand',discard:'card in the Graveyard',draw:'card in the deck',exhaust:'banished card',spellsThisTurn:'Spell played this turn',cardsThisTurn:'card played this turn',hitsThisTurn:'hit you made this turn',milled:'card milled this duel',theirs:'stack of a power on the enemy',block:'block you have',energy:'energy left',enemies:'enemy',traps:'Set trap',powers:'power stack on the target',debuffs:'debuff on the target',lpLostPct:'% of LP missing',tagged:'card in hand with a tag',own:'stack of a power on you',plays:'time this card was played this duel'};

export class Battle{
 // hero: {id,name,art,lp,maxLp,atk,def,energy,draw}; deck: card keys; enemies: [{id,name,art,atk,def}] (stats from the
 // card database, the enemy entry can override them); relics: relic ids.
 constructor({hero,deck,enemies,relics=[],items=[],itemSlots=3,random=Math.random,enemyInfo=null}){
  this.enemyInfo=enemyInfo;  // id -> {name,art,atk,def} from the card database, for summoned monsters (2026-12-09: a summoned Sangan showed as "Monster")
  this.r=random;
  const p={side:'p',id:String(hero.id),name:hero.name,art:hero.art??Number(hero.id),lp:hero.lp,maxLp:hero.maxLp,atk:hero.atk,def:hero.def,block:0,powers:{},energy:0,
   maxEnergy:(hero.energy??3)+this.relicMod(relics,'energy'),drawN:(hero.draw??5)+this.relicMod(relics,'draw'),hand:[],draw:[],discard:[],exhaust:[],traps:[],relics:[...relics],items:[...items],itemSlots};
  p.atk0=p.atk;p.def0=p.def;
  this.state={turn:0,uid:0,player:p,enemies:[],over:null,queue:[],pending:null,myTurn:false,negateTurn:false,counters:{},cardsThisTurn:0,spellsThisTurn:0,playing:null};
  p.draw=shuffle(deck.map(k=>this.inst(k)),this.r);
  for(const m of enemies)this.addEnemy(m);
  this.events=[];
 }
 static restore(state,random=Math.random){const b=Object.create(Battle.prototype);b.r=random;b.state=state;b.events=[];return b}
 snapshot(){return this.state}
 relicMod(relics,k){return relics.reduce((s,id)=>s+(Number(C.relics[id]?.mods?.[k])||0),0)}
 inst(k){return {uid:++this.state.uid,key:keyOf(k)}}
 addEnemy(m){
  const s=this.state,d=C.enemies[m.id]||{},lp=Math.round((Array.isArray(d.lp)?(d.lp[0]+this.r()*(d.lp[1]-d.lp[0])):(d.lp||3000))*(m.lpMult||1)/50)*50;
  const e={side:'e',slot:s.enemies.length,id:String(m.id),name:d.name||m.name||'Monster',art:d.art??m.art??Number(m.id),lp,maxLp:lp,atk:Math.round((d.atk??m.atk??1000)*(m.atkMult||1)),def:d.def??m.def??1000,block:0,powers:{...(d.powers||{})},boss:!!d.boss,history:[],step:null,intent:null,fled:false};
  e.lpMult=m.lpMult||1;e.atkMult=m.atkMult||1;e.atk0=e.atk;e.def0=e.def;s.enemies.push(e);return e;
 }
 // ---- Lookups ----
 get P(){return this.state.player}
 alive(){return this.state.enemies.filter(e=>e.lp>0&&!e.fled)}
 fighter(ref){return ref==='p'?this.P:this.state.enemies[ref]}
 ref(f){return f.side==='p'?'p':f.slot}
 foesOf(f){return f.side==='p'?this.alive():this.P.lp>0?[this.P]:[]}
 alliesOf(f){return f.side==='p'?[this.P]:this.alive()}
 modPower(f,k){return Object.keys(f.powers).find(id=>f.powers[id]>0&&power(id).mods?.[k])||k}
 mod(f,k){let v=null;for(const [id,n] of Object.entries(f.powers)){const m=power(id).mods;if(!m||m[k]==null||n<=0)continue;if(typeof m[k]==='number'&&k.endsWith('PerStack'))v=(v||0)+m[k]*n;else if(typeof m[k]==='number')v=(v??1)*m[k];else v=v||m[k]}return v}
 atkOf(f){return Math.max(0,f.atk+(this.mod(f,'atkPerStack')||0))}
 defOf(f){return Math.max(0,f.def+(this.mod(f,'defPerStack')||0))}
 emit(ev){const s=this.state;ev.snap={player:[s.player.lp,s.player.block],enemies:s.enemies.map(e=>[e.lp,e.block])};this.events.push(ev)}
 flush(){const e=this.events;this.events=[];return e}
 val(v,ctx){
  if(v==null)return 0;if(typeof v==='number')return v;
  if(v==='stacks')return ctx.stacks||0;if(v==='X')return ctx.x||0;if(typeof v==='string'&&/^X[+-]\d+$/.test(v))return Math.max(0,(ctx.x||0)+Number(v.slice(1)));
  if(typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v))return Number(v);
  if(typeof v==='object')return (Number(v.base)||0)+(Number(v.n)||0)*this.count(v.per,ctx,v);
  return 0;
 }
 count(per,ctx,v={}){
  const s=this.state,p=this.P,actor=this.fighter(ctx.actor??'p'),tgt=ctx.target!=null?this.fighter(ctx.target):null;
  switch(per){case 'stacks':return ctx.stacks||0;case 'X':return ctx.x||0;case 'hand':return p.hand.length;case 'discard':return p.discard.length;case 'draw':return p.draw.length;case 'exhaust':return p.exhaust.length;
   case 'spellsThisTurn':return s.spellsThisTurn;case 'cardsThisTurn':return s.cardsThisTurn;case 'block':return actor?.block||0;case 'energy':return p.energy;case 'enemies':return this.alive().length;case 'traps':return p.traps.length;
   case 'powers':return tgt?Object.values(tgt.powers).reduce((a,n)=>a+Math.max(0,n),0):0;case 'debuffs':return tgt?Object.keys(tgt.powers).filter(k=>power(k).debuff).length:0;
   case 'lpLostPct':return actor?Math.floor(100*(actor.maxLp-actor.lp)/actor.maxLp):0;case 'tagged':return this.holding(v.tag,v.distinct);case 'own':return Math.max(0,actor?.powers?.[v.power]||0);case 'theirs':return Math.max(0,tgt?.powers?.[v.power]||0);case 'hitsThisTurn':return s.hitsThisTurn||0;case 'milled':return s.milled||0;case 'grown':return s.playing?.grow||0;case 'graveTag':return p.discard.filter(c=>(def(c)?.tags||[]).includes(v.tag)).length;case 'die':return s.die||0;case 'forms':return (s.forms||[]).length;case 'seen':return (s['seen_'+v.group]||[]).length;case 'overheat':return p.powers.overheat||0;case 'streak':return (s.run||{})[v.tag]||0;case 'group':return actor?Object.keys(actor.powers).filter(k=>actor.powers[k]>0&&power(k).group===v.group).length:0;case 'plays':return s.playing?.plays||0;default:return 0}
 }
 // Cards in hand with a tag (distinct: different cards only, e.g. the four Forbidden One limbs).
 holding(tag,distinct){const list=this.P.hand.filter(c=>!tag||(def(c)?.tags||[]).includes(tag));return distinct?new Set(list.map(c=>parseKey(c.key).id)).size:list.length}
 // Attack damage before block: (pct of ATK + flat + per) x the actor's dealt mods x the target's taken mods.
 dmgOf(op,actor,target,ctx={}){
  let n=(Number(op.pct)||0)*this.atkOf(actor)+this.val(op.flat,ctx);
  if(op.noAttack)return round50(n);
  n+=this.mod(actor,'dealtFlatPerStack')||0;n*=this.mod(actor,'dealt')??1;const pp=this.mod(actor,'dealtPctPerStack');if(pp)n*=Math.max(.4,1+pp);if(target)n*=this.mod(target,'taken')??1;
  return round50(n);
 }
 blockOf(op,actor,ctx={}){return round50(((Number(op.pct)||0)*this.defOf(actor)+this.val(op.flat,ctx))*(this.mod(actor,'blockMult')??1))}
 targets(spec,actor,ctx){
  const t=spec||'self',foes=this.foesOf(actor);
  if(t==='self')return [actor];if(t==='allies')return this.alliesOf(actor);if(t==='foes')return foes;
  if(t==='randomFoe')return foes.length?[rnd(this.r,foes)]:[];
  if(t==='attacker'){const a=ctx.attacker!=null?this.fighter(ctx.attacker):null;return a&&a.lp>0?[a]:[]}
  if(t==='target'){if(actor.side==='e')return foes;const e=ctx.target!=null?this.fighter(ctx.target):null;return e&&e.lp>0&&!e.fled?[e]:foes.length===1?foes:[]}
  return [actor];
 }
 // Does a card need you to pick an enemy?
 needsTarget(k){const walk=ops=>(ops||[]).some(o=>o.target==='target'&&['damage','apply','removePower','multiplyPower','loseLp'].includes(o.op)||walk(o.ops)||walk(o.else));const d=def(k);return d&&walk(d.ops)}

 // ---- Turn flow ----
 start(){
  const p=this.P,innate=p.draw.filter(c=>def(c)?.keywords?.innate);p.draw=[...p.draw.filter(c=>!innate.includes(c)),...innate];
  this.fire('combatStart',p,{});for(const e of this.alive())this.fire('combatStart',e,{});
  this.planIntents();this.startTurn();return this.flush();
 }
 startTurn(){
  const s=this.state,p=this.P;s.turn++;s.myTurn=true;s.cardsThisTurn=0;s.spellsThisTurn=0;s.hitsThisTurn=0;s.run={};s.negateTurn=false;
  for(const k of Object.keys(s.counters))if(k.endsWith(':turn'))delete s.counters[k];
  if(!this.mod(p,'keepBlock'))p.block=0;
  p.energy=Math.max(0,p.maxEnergy+(this.mod(p,'energyPerStack')||0));
  const extra=this.mod(p,'drawPerStack')||0;
  this.fire('turnStart',p,{});this.decay(p,'turnStart');
  if(!this.mod(p,'noDraw'))this.drawCards(p.drawN+extra);
  {const back=p.exhaust.filter(c=>c.ddBack&&c.ddBack<=s.turn);for(const c of back){p.exhaust.splice(p.exhaust.indexOf(c),1);delete c.ddBack;if(p.hand.length<10){p.hand.push(c);this.emit({kind:'draw',key:c.key})}else p.discard.push(c)}}
  {const flips=p.traps.filter(c=>def(c)?.trap?.on==='turnStart').length;for(let k=0;k<flips&&!s.over;k++)this.trapEvent('turnStart',{})}
  this.emit({kind:'turn',turn:s.turn});
  this.drain();
 }
 drawCards(n){
  const p=this.P;let got=0;if(this.mod(p,'noDraw'))return;
  for(let i=0;i<n;i++){
   if(!p.draw.length){if(!p.discard.length)break;p.draw=shuffle(p.discard,this.r);p.discard=[];this.emit({kind:'shuffle'});this.fire('shuffled',p,{})}
   // A reshuffle can trigger draws of its own (Morphing Jar), so the deck may be empty again here.
   const c=p.draw.pop();if(!c)continue;if(p.hand.length>=10){p.discard.push(c);continue}
   p.hand.push(c);got++;const d=def(c);if(d?.onDraw?.length)this.runOps(d.onDraw,{actor:'p'});this.fire('drawn',p,{card:c.key});
  }
  if(got)this.emit({kind:'draw',n:got});
 }
 costOf(c){const d=def(c);if(!d)return 0;if(this.mod(this.P,'freeCards'))return 0;if(d.cost==='X')return 'X';const t=c.costTurn??c.costCombat;return t??d.cost}
 canPlay(uid){
  const s=this.state,p=this.P,c=p.hand.find(h=>h.uid===uid);if(!c||s.over||s.pending||!s.myTurn)return false;
  const d=def(c);if(!d||!isPlayable(d))return false;const cost=this.costOf(c);if(cost!=='X'&&cost>p.energy+(d.keywords?.overheat?Math.max(0,2-(p.powers.overheat||0)):0))return false;
  if(d.type==='trap'&&p.traps.length>=5)return false;return true;
 }
 revive(){const p=this.P,i=(p.items||[]).findIndex(id=>C.items?.[id]?.revive);if(i<0)return false;const id=p.items.splice(i,1)[0];p.lp=Math.max(1,round50(p.maxLp*(Number(C.items[id].revive)||.3)));this.emit({kind:'item',id});this.emit({kind:'heal',who:'p',n:p.lp});return true}
 // ---- Consumables: used from the player's item slots on your turn; some need a target. ----
 canUseItem(i){const s=this.state,id=this.P.items?.[i],d=C.items?.[id];return !!d&&!s.over&&s.myTurn&&!s.pending&&!s.playing&&!d.reviveOnly}
 itemNeedsTarget(id){const walk=ops=>(ops||[]).some(o=>o.target==='target'&&['damage','apply','removePower','multiplyPower','loseLp','atk','def'].includes(o.op)||walk(o.ops)||walk(o.else));return walk(C.items?.[id]?.ops)}
 useItem(i,target=null){
  const s=this.state,p=this.P;if(!this.canUseItem(i))return this.flush();
  const id=p.items[i],d=C.items[id];
  if(this.itemNeedsTarget(id)&&!this.targets('target',p,{target}).length)return this.flush();
  p.items.splice(i,1);this.emit({kind:'item',id,target});this.fire('itemUsed',p,{item:id});
  s.queue=[...(d.ops||[]).map(op=>({op,ctx:{actor:'p',target,interactive:true}})),...s.queue];
  this.drain();this.check();return this.after();
 }
 play(uid,target=null){
  const s=this.state,p=this.P,i=p.hand.findIndex(h=>h.uid===uid);if(i<0||!this.canPlay(uid))return this.flush();
  const c=p.hand[i],d=def(c);
  if(this.needsTarget(c)&&!this.targets('target',p,{target}).length)return this.flush();
  const cost=this.costOf(c),x=cost==='X'?p.energy:0;
  if(this.mod(p,'freeCards')&&d.cost!==0)this.addPower(p,'freeCard',-1,true);
  p.energy-=cost==='X'?p.energy:cost;if(p.energy<0){this.addPower(p,'overheat',-p.energy);p.energy=0}p.hand.splice(i,1);s.cardsThisTurn++;if(d.type==='spell')s.spellsThisTurn++;
  this.emit({kind:'play',key:c.key,type:d.type,target});
  if(d.type==='trap'){p.traps.push(c);this.emit({kind:'set',key:c.key});this.fire('trapSet',p,{card:c.key});this.check();return this.flush()}
  s.playing=c;
  const ctx={actor:'p',target,x,card:c.key,interactive:true};
  s.queue=[...(d.ops||[]).map(op=>({op,ctx})),{op:{op:'_cardDone'},ctx},...s.queue];
  this.drain();return this.after();
 }
 // An 'endTurn' op ends the turn once the card has resolved.
 after(){const s=this.state;if(s.endTurnNow&&!s.pending&&!s.queue.length){s.endTurnNow=false;return this.endTurn()}return this.flush()}
 drain(){
  const s=this.state;
  while(s.queue.length&&!s.pending&&!s.over){const it=s.queue.shift();this.exec(it.op,it.ctx,true)}
  if(s.over){s.queue=[];s.pending=null}
 }
 // A player choice: pick indices from pending.options (cards); [] skips when allowed.
 choose(picks=[]){
  const s=this.state,pd=s.pending;if(!pd)return this.flush();
  const sel=[...new Set(picks.map(Number))].filter(i=>i>=0&&i<pd.options.length).slice(0,pd.max);
  if(sel.length<pd.min&&pd.options.length>=pd.min)return this.flush();
  s.pending=null;this.resolveChoice(pd,sel);this.drain();this.check();return this.after();
 }
 endTurn(){
  const s=this.state,p=this.P;if(s.over||s.pending||!s.myTurn)return this.flush();
  s.myTurn=false;
  const keep=[];
  for(const c of p.hand){const d=def(c);
   if(d?.inHandEnd?.length)this.runOps(d.inHandEnd,{actor:'p',card:c.key});
   if(d?.keywords?.ethereal){p.exhaust.push(c);this.emit({kind:'exhaust',key:c.key});this.fire('exhausted',p,{card:c.key});if(d.onExhaust?.length)this.runOps(d.onExhaust,{actor:'p'})}
   else if(d?.keywords?.grows){c.grow=(c.grow||0)+1;keep.push(c)}else if(d?.keywords?.retain||c.retain)keep.push(c);else p.discard.push(c);
  }
  p.hand=keep;for(const c of keep)delete c.retain;
  for(const c of [...p.hand,...p.draw,...p.discard])delete c.costTurn;
  this.fire('turnEnd',p,{});this.decay(p,'turnEnd');this.decay(p,'all');
  if(this.check())return this.flush();
  this.emit({kind:'enemy-turn'});
  this.trapEvent('enemyTurnStart',{});
  for(const e of [...this.alive()]){
   if(e.lp<=0||e.fled)continue;
   if(!this.mod(e,'keepBlock'))e.block=0;
   this.fire('turnStart',e,{});this.decay(e,'turnStart');if(e.lp<=0||this.check())continue;
   const mv=e.intent&&C.enemies[e.id]?.moves?.[e.intent];
   if(mv){this.emit({kind:'move',who:e.slot,name:mv.name||''});this.runOps(mv.ops||[],{actor:e.slot,target:'p'});e.history.push(e.intent)}
   if(this.check())return this.flush();
   this.fire('turnEnd',e,{});this.decay(e,'turnEnd');this.decay(e,'all');
   if(this.check())return this.flush();
  }
  this.planIntents();this.startTurn();return this.flush();
 }
 decay(f,when){for(const k of Object.keys(f.powers)){const pw=power(k);if(pw.decay===when){if(when==='all')delete f.powers[k];else if((f.powers[k]-=(Number(pw.decayBy)||1))<=0)delete f.powers[k]}}}
 check(){const s=this.state;if(s.over)return true;if(this.P.lp<=0&&this.revive())return false;if(this.P.lp<=0){s.over='lost';this.emit({kind:'over',result:'lost'});return true}if(!this.alive().length){s.over='won';this.emit({kind:'over',result:'won'});this.fire('victory',this.P,{afterOver:true});return true}return false}

 // ---- Enemy AI ----
 planIntents(){for(const e of this.alive())e.intent=this.pickMove(e)}
 pickMove(e){
  const d=C.enemies[e.id]||{},moves=d.moves||{},keys=Object.keys(moves);if(!keys.length)return null;
  const ai=d.ai||{},h=e.history;
  if(ai.lowLp&&moves[ai.lowLp.move]&&e.lp<=e.maxLp*(ai.lowLp.pct??.5)&&!(ai.lowLp.once!==false&&h.includes(ai.lowLp.move)))return ai.lowLp.move;
  if(!h.length&&ai.first&&moves[ai.first])return ai.first;
  if(ai.mode==='random'){
   const w=ai.weights||{},max=ai.maxRepeat||0;
   let pool=keys.filter(k=>!(max&&h.length>=max&&h.slice(-max).every(x=>x===k)));if(!pool.length)pool=keys;
   const tot=pool.reduce((a,k)=>a+(w[k]??1),0);let x=this.r()*tot;for(const k of pool){x-=(w[k]??1);if(x<=0)return k}return pool[pool.length-1];
  }
  const order=(ai.order||keys).filter(k=>moves[k]);
  if(e.step==null)e.step=ai.first&&order.includes(ai.first)?order.indexOf(ai.first)+1:ai.mode==='sequence'?0:Math.floor(this.r()*order.length);else e.step++;
  return order[e.step%order.length];
 }
 // What an enemy shows above its card: the move's kinds, the damage per hit and hits.
 intentOf(e){
  const mv=e.intent&&C.enemies[e.id]?.moves?.[e.intent];if(!mv)return null;
  const kinds=new Set(),out={name:mv.name||'',kinds:[],dmg:0,times:0,powers:[]};
  const walk=(ops,mult=1)=>{for(const o of ops||[]){
   if(o.op==='damage'&&o.target!=='self'&&o.target!=='allies'){kinds.add('attack');out.dmg=this.dmgOf(o,e,this.P,{});out.base=round50((Number(o.pct)||0)*(e.atk0??e.atk)+(Number(this.val(o.flat,{}))||0));out.times+=(Number(this.val(o.times,{}))||1)*mult}
   else if(o.op==='block')kinds.add('defend');
   else if(o.op==='apply'){const debuff=power(o.power).debuff;kinds.add(debuff?'debuff':'buff');out.powers.push(power(o.power).name)}
   else if(o.op==='addCard')kinds.add('debuff');
   else if(['atk','def','heal','maxLp','removePower'].includes(o.op))kinds.add('buff');
   else if(o.op==='summon')kinds.add('summon');else if(o.op==='escape')kinds.add('escape');
   if(o.op==='repeat')walk(o.ops,mult*(Number(o.times)||1));else if(o.ops)walk(o.ops,mult);
  }};
  walk(mv.ops);if(this.mod(e,'noAttack')&&kinds.has('attack')){kinds.delete('attack');kinds.add('bound')}
  out.kinds=[...kinds];if(!out.kinds.length)out.kinds=['unknown'];return out;
 }

 // ---- Triggers: powers, relics (with every/reset counters), traps ----
 fire(on,f,ctx){
  if(!f)return;
  for(const [id,n] of Object.entries({...f.powers})){
   for(const t of power(id).triggers||[])if(t.on===on&&(f.powers[id]||0)>0&&this.condOk(t.cond,{...ctx,actor:this.ref(f),stacks:f.powers[id]}))this.runTrigger(on,f,t.ops,{...ctx,actor:this.ref(f),stacks:f.powers[id]});
  }
  if(f.side==='p')for(const id of f.relics){const r=C.relics[id];(r?.triggers||[]).forEach((t,i)=>{
   if(t.on!==on)return;if(t.filter&&!(ctx?.card&&this.matches(def(ctx.card),t.filter)))return;const c={...ctx,actor:'p'};if(!this.condOk(t.cond,c))return;
   if(t.every>1){const key=`${id}:${i}:${t.reset==='turn'?'turn':'combat'}`;const n=(this.state.counters[key]||0)+1;this.state.counters[key]=n%t.every;if(n<t.every)return}
   this.emit({kind:'relic',id});this.runTrigger(on,f,t.ops,c);
  })}
  if(f.side==='p'&&on==='spellPlayed')for(const e of this.alive())this.fire('foeSpell',e,{attacker:'p'});
  if(f.side==='p'&&on==='cardPlayed')for(const e of this.alive())this.fire('foeCard',e,{attacker:'p'});
 }
 // Set traps whose event this is: the first one fires and goes to the Graveyard (or banished). Returns true if negated.
 trapEvent(on,ctx){
  const p=this.P,i=p.traps.findIndex(c=>(def(c)?.trap?.on||'attacked')===on);if(i<0)return false;
  const c=p.traps.splice(i,1)[0],d=def(c);this.emit({kind:'trap',key:c.key,who:ctx.attacker});
  this.runOps(d.ops||[],{...ctx,actor:'p',card:c.key});
  // Trap Monsters stay set for several triggers.
  c.uses=(c.uses||0)+1;if(d.trap?.stay&&c.uses<d.trap.stay&&!this.state.over)p.traps.push(c);else{c.uses=0;(d.keywords?.exhaust?p.exhaust:p.discard).push(c)}
  this.fire('trapTriggered',p,{card:c.key});
  return !!d.trap?.negate;
 }
 condOk(cond,ctx){
  if(!cond)return true;const s=this.state,actor=this.fighter(ctx.actor??'p'),tgt=ctx.target!=null?this.fighter(ctx.target):null,who=cond.who==='target'?tgt:actor;
  switch(cond.is){
   case 'killed':return !!ctx.killed;case 'myTurn':return s.myTurn;case 'turn':return cond.n!=null?s.turn===Number(cond.n):cond.every?s.turn%cond.every===0:true;
   case 'chance':return this.r()<(Number(cond.p)||.5);
   case 'has':return !!who&&(who.powers[cond.power]||0)>=(cond.min||1);
   case 'lpBelow':return !!who&&who.lp<=who.maxLp*(Number(cond.pct)||.5);
   case 'handSize':return (cond.min==null||this.P.hand.length>=cond.min)&&(cond.max==null||this.P.hand.length<=cond.max);
   case 'energy':return this.P.energy>=(cond.min||1);
   case 'cardsThisTurn':return s.cardsThisTurn>=(cond.min||1);case 'hitsThisTurn':return (s.hitsThisTurn||0)>=(cond.min||1);case 'streak':return ((s.run||{})[cond.tag]||0)>=(cond.min||1);case 'traps':return this.P.traps.length>=(cond.min||1);case 'die':return (s.die||0)>=(cond.min||1);case 'group':return !!actor&&Object.keys(actor.powers).filter(k=>actor.powers[k]>0&&power(k).group===cond.group).length>=(cond.min||1);case 'spellsThisTurn':return s.spellsThisTurn>=(cond.min||1);
   case 'targetAttacking':return !!tgt&&tgt.side==='e'&&!!this.intentOf(tgt)?.kinds.includes('attack');
   case 'relic':return this.P.relics.includes(cond.relic);case 'noBlock':return !!who&&!who.block;
   case 'not':return !this.condOk(cond.cond,ctx);
   case 'holding':return this.holding(cond.tag,cond.distinct)>=(Number(cond.min)||1);
   default:return true;
  }
 }

 // ---- Op execution ----
 // Your own start-of-duel and start-of-turn triggers queue their choices (discover, fetch, scry, discard...) so you
 // pick after the draw, instead of the engine picking at random (2026-12-09: Pantheism of the Monarchs added a
 // random card on turn 1 without showing the 3).
 runTrigger(on,f,ops,ctx){
  if(f?.side!=='p'||!['turnStart','combatStart'].includes(on))return this.runOps(ops,ctx);
  const c={...ctx,interactive:false};
  for(const op of ops||[]){if(this.state.over)return;if(CHOICE_OPS.has(op.op))this.state.queue.push({op,ctx:c});else this.exec(op,c,false)}
 }
 runOps(ops,ctx){const c={...ctx,interactive:false};for(const op of ops||[]){if(this.state.over&&!ctx.afterOver)return;this.exec(op,c,false)}return c}
 exec(o,ctx,queued){
  const s=this.state,actor=this.fighter(ctx.actor??'p');if(!o||!actor)return;
  const sub=(ops,c=ctx)=>{if(queued)s.queue.unshift(...(ops||[]).map(op=>({op,ctx:c})));else this.runOps(ops,c)};
  switch(o.op){
   case '_cardDone':{const c=s.playing,d=def(c);s.playing=null;if(!c)return;{const run={};for(const t of d?.tags||[])run[t]=((s.run||{})[t]||0)+1;s.run=run}
    // Tag-out (Gladiator Beasts): the card returns to your hand and remembers how often it was played this duel.
    if(d.keywords?.roid){c.plays=(c.plays||0)+1;if(typeof d.cost==='number'&&d.cost>1)c.costCombat=d.cost-1}
    if(d.keywords?.dd&&d.keywords?.exhaust)c.ddBack=s.turn+3;
    if(d.keywords?.tagOut&&!d.keywords?.exhaust){c.plays=(c.plays||0)+1;(this.P.hand.length<10?this.P.hand:this.P.discard).push(c)}
    else if(d.type!=='power')(d.keywords?.exhaust?this.P.exhaust:this.P.discard).push(c);
    if(d.keywords?.exhaust&&d.type!=='power'){this.fire('exhausted',this.P,{card:c.key});if(d.onExhaust?.length)this.runOps(d.onExhaust,{actor:'p'})}
    this.fire('cardPlayed',this.P,{card:c.key});if(d.type==='spell')this.fire('spellPlayed',this.P,{card:c.key});if(d.type==='power')this.fire('powerPlayed',this.P,{card:c.key});
    this.check();return}
   case 'damage':{
    const times=Math.max(0,Number(this.val(o.times??1,ctx))||0);let killed=false;
    for(let k=0;k<times;k++){const ts=this.targets(o.target||'target',actor,ctx);if(!ts.length||actor.lp<=0)break;
     for(const t of ts){if(this.attack(actor,t,o,ctx))killed=true}if(s.over)break}
    if(killed)ctx.killed=true;return}
   case 'block':for(const t of this.targets(o.target||'self',actor,ctx)){const n=this.blockOf(o,actor,ctx);t.block+=n;this.emit({kind:'block',who:this.ref(t),n})}return;
   case 'draw':if(actor.side==='p')this.drawCards(this.val(o.n,ctx));return;
   case 'energy':if(actor.side==='p'){const n=this.val(o.n,ctx);this.P.energy=Math.max(0,this.P.energy+n);this.emit({kind:'energy',n})}return;
   case 'heal':for(const t of this.targets(o.target||'self',actor,ctx))this.heal(t,o.pct?round50(t.maxLp*o.pct):this.val(o.n,ctx));return;
   case 'loseLp':for(const t of this.targets(o.target||'self',actor,ctx))this.loseLp(t,this.val(o.n,ctx),actor);return;
   case 'maxLp':for(const t of this.targets(o.target||'self',actor,ctx)){const n=this.val(o.n,ctx);t.maxLp=Math.max(1,t.maxLp+n);if(n>0)t.lp+=n;t.lp=Math.min(t.lp,t.maxLp);this.emit({kind:'stat',who:this.ref(t),text:`Max LP ${n>0?'+':''}${n}`})}return;
   case 'atk':case 'def':for(const t of this.targets(o.target||'self',actor,ctx)){const n=this.val(o.n,ctx);if(o.temp)this.addPower(t,o.op==='atk'?'tempAtk':'tempDef',n,true);else t[o.op]=Math.max(0,t[o.op]+n);this.emit({kind:'stat',who:this.ref(t),text:`${o.op.toUpperCase()} ${n>=0?'+':''}${n}${o.temp?' this turn':''}`})}return;
   case 'apply':for(const t of this.targets(o.target||'target',actor,ctx))this.addPower(t,o.power,this.val(o.n??1,ctx));return;
   case 'removePower':for(const t of this.targets(o.target||'self',actor,ctx)){for(const k of Object.keys(t.powers))if(o.power==='debuffs'?power(k).debuff:o.power==='buffs'?!power(k).debuff:k===o.power)delete t.powers[k];this.emit({kind:'stat',who:this.ref(t),text:o.power==='debuffs'?'Cleansed':'Removed'})}return;
   case 'multiplyPower':for(const t of this.targets(o.target||'self',actor,ctx))if(t.powers[o.power])t.powers[o.power]=Math.round(t.powers[o.power]*(o.x==null?2:Number(o.x)));return;
   case 'multiplyBlock':for(const t of this.targets(o.target||'self',actor,ctx)){t.block=Math.max(0,Math.round(t.block*(o.x==null?2:Number(o.x))));this.emit({kind:'block',who:this.ref(t),n:0})}return;
   case 'addCard':{
    const p=this.P,n=this.val(o.n??1,ctx),to=o.to||'hand';if(!C.cards[o.card])return;
    for(let k=0;k<n;k++){const c=this.inst(o.card+(o.up?'+':''));if(o.costZero)c.costTurn=0;
     if(to==='hand'&&p.hand.length<10)p.hand.push(c);else if(to==='draw')p.draw.splice(o.top?p.draw.length:Math.floor(this.r()*(p.draw.length+1)),0,c);else p.discard.push(c)}
    this.emit({kind:'addCard',key:o.card,n,to,who:'p'});return}
   case 'randomCard':{const pool=this.pool(o.filter);for(let k=0;k<this.val(o.n??1,ctx)&&pool.length;k++)this.exec({op:'addCard',card:rnd(this.r,pool),to:o.to||'hand',costZero:o.costZero,up:o.up},ctx,false);return}
   case 'discover':{const pool=shuffle(this.pool(o.filter),this.r).slice(0,o.n||3);if(!pool.length)return;
    if(!queued||actor.side!=='p')return this.exec({op:'addCard',card:rnd(this.r,pool),costZero:o.costZero,up:o.up},ctx,false);
    s.pending={kind:'discover',prompt:'Choose a card to add to your hand.',options:pool.map(id=>({key:id+(o.up?'+':'')})),min:1,max:1,op:o,ctx};return}
   case 'discard':case 'exhaust':case 'upgrade':{
    const p=this.P,from=o.op==='upgrade'?(o.from==='deck'?[...p.draw,...p.discard,...p.hand]:p.hand):p.hand;
    let list=o.op==='upgrade'?from.filter(c=>canUpgrade(c.key)):from.filter(c=>c!==s.playing);if(o.filter)list=list.filter(c=>this.matches(def(c),o.filter));
    const n=o.all?list.length:Math.min(this.val(o.n??1,ctx),list.length);if(!n)return;
    if(o.choose&&queued&&!o.all&&list.length>n){s.pending={kind:o.op,prompt:`Choose ${n} card${n>1?'s':''} to ${o.op==='exhaust'?'banish':o.op}.`,options:list.map(c=>({key:c.key,uid:c.uid})),min:o.upTo?0:n,max:n,op:o,ctx};return}
    const picked=o.all?list:o.choose?list.slice(0,n):shuffle([...list],this.r).slice(0,n);this.applyCardOp(o.op,picked,ctx);return}
   case 'eachFoe':{for(const e of this.alive())this.runOps(o.ops||[],{...ctx,target:this.ref(e)});return}
   case 'roll':{const lo=Math.min(6,Math.max(1,this.mod(this.P,'diceMin')||1));let v=lo+Math.floor(this.r()*(7-lo));if(v<6&&this.mod(this.P,'diceReroll')){const w=lo+Math.floor(this.r()*(7-lo));v=Math.max(v,w)}s.die=v;this.emit({kind:'dice',n:v});this.fire('rolled',this.P,{n:v});return}
   case 'flip':{if(actor.side!=='p')return;const k=this.P.traps.filter(c=>def(c)?.trap?.on==='turnStart').length;for(let i=0;i<k&&!s.over;i++)this.trapEvent('turnStart',{});return}
   case 'grow':{if(actor.side!=='p')return;const n=this.val(o.n??1,ctx);for(const c of this.P.hand)if(def(c)?.keywords?.grows)c.grow=(c.grow||0)+n;this.emit({kind:'grow',n});return}
   case 'mill':{if(actor.side!=='p')return;const p=this.P,n=Math.min(this.val(o.n??1,ctx),p.draw.length);if(n<=0)return;p.discard.push(...p.draw.splice(p.draw.length-n,n));this.state.milled=(this.state.milled||0)+n;this.emit({kind:'discard',n});this.fire('milled',p,{n});return}
   case 'discardHand':this.applyCardOp('discard',this.P.hand.filter(c=>c!==s.playing),ctx);return;
   case 'exhaustHand':this.applyCardOp('exhaust',this.P.hand.filter(c=>c!==s.playing&&(!o.filter||this.matches(def(c),o.filter))),ctx);return;
   case 'fetch':{const p=this.P,src=p[o.from||'discard']||[];let list=o.filter?src.filter(c=>this.matches(def(c),o.filter)):[...src];const n=Math.min(this.val(o.n??1,ctx),list.length,10-p.hand.length);if(n<=0)return;
    if(o.choose&&queued&&list.length>n){s.pending={kind:'fetch',prompt:`Choose ${n} card${n>1?'s':''} to put in your hand.`,options:list.map(c=>({key:c.key,uid:c.uid})),min:n,max:n,op:o,ctx};return}
    this.applyCardOp('fetch',o.choose?list.slice(-n):shuffle(list,this.r).slice(0,n),ctx,o.from||'discard');return}
   case 'scry':{const p=this.P,n=Math.min(this.val(o.n??3,ctx),p.draw.length+p.discard.length);if(!n)return;
    if(p.draw.length<n&&p.discard.length){p.draw=[...shuffle(p.discard,this.r),...p.draw];p.discard=[];this.emit({kind:'shuffle'})}
    const top=p.draw.slice(-n).reverse();
    if(queued&&actor.side==='p'){s.pending={kind:'scry',prompt:`Top ${top.length} cards of your deck: choose any to send to the Graveyard.`,options:top.map(c=>({key:c.key,uid:c.uid})),min:0,max:top.length,op:o,ctx};return}
    return}
   case 'playTop':{const p=this.P;for(let k=0;k<this.val(o.n??1,ctx);k++){if(!p.draw.length){if(!p.discard.length)break;p.draw=shuffle(p.discard,this.r);p.discard=[]}
    const c=p.draw.pop(),d=def(c);this.emit({kind:'play',key:c.key,type:d.type,auto:true});
    if(d.type==='trap'&&p.traps.length<5){p.traps.push(c);continue}
    if(isPlayable(d))this.runOps(d.ops,{actor:'p',target:rnd(this.r,this.alive())?.slot??null,x:p.energy});
    (o.exhaust||d.keywords?.exhaust?p.exhaust:p.discard).push(c);if(d.type==='spell')this.fire('spellPlayed',p,{card:c.key})}return}
   case 'setCost':{const p=this.P,list=o.which==='random'?(p.hand.length?[rnd(this.r,p.hand)]:[]):p.hand;for(const c of list)c[o.duration==='combat'?'costCombat':'costTurn']=this.val(o.cost??0,ctx);this.emit({kind:'stat',who:'p',text:'Costs changed'});return}
   case 'retainHand':for(const c of this.P.hand)c.retain=true;return;
   case 'repeat':{const n=Math.max(0,this.val(o.times??2,ctx));if(queued){const items=[];for(let k=0;k<n;k++)items.push(...(o.ops||[]).map(op=>({op,ctx})));s.queue.unshift(...items)}else for(let k=0;k<n;k++)this.runOps(o.ops,ctx);return}
   case 'if':sub(this.condOk(o.cond,ctx)?o.ops:o.else);return;
   case 'coins':this.emit({kind:'coins',n:this.val(o.n,ctx)});s.coins=(s.coins||0)+this.val(o.n,ctx);return;
   case 'summon':{for(let k=0;k<this.val(o.n??1,ctx);k++){if(this.alive().length>=5||!C.enemies[o.enemy])break;let info={};try{info=this.enemyInfo?.(o.enemy)||{}}catch{}const e=this.addEnemy({...info,id:o.enemy,lpMult:actor.side==='e'?actor.lpMult:1,atkMult:actor.side==='e'?actor.atkMult:1});e.intent=this.pickMove(e);this.fire('combatStart',e,{});this.emit({kind:'summon',who:e.slot})}return}
   case 'escape':if(actor.side==='e'){actor.fled=true;actor.intent=null;this.emit({kind:'escape',who:actor.slot});this.check()}return;
   case 'endTurn':if(actor.side==='p')s.queue=s.queue.filter(it=>it.op.op==='_cardDone'),s.endTurnNow=true;return;
   case 'reflect':{const a=ctx.attacker!=null?this.fighter(ctx.attacker):null;if(a&&ctx.incoming)this.hit(this.P,a,ctx.incoming,false);return}
   case 'negateTurn':s.negateTurn=true;return;
   case 'item':{const p=this.P;for(let k=0;k<this.val(o.n??1,ctx);k++){if(p.items.length>=p.itemSlots)break;const id=o.item&&C.items?.[o.item]?String(o.item):itemChoice(this.r,p.id);if(!id)break;p.items.push(id);this.emit({kind:'gainItem',id})}return}
   case 'win':for(const e of this.alive()){const n=e.lp;e.lp=0;this.emit({kind:'damage',who:this.ref(e),n,blocked:0,loss:true});this.emit({kind:'destroyed',who:this.ref(e)});e.intent=null}this.check();return;
  }
 }
 matches(d,f){if(!d||!f)return !!d;if(f.type&&d.type!==f.type)return false;if(f.rarity&&d.rarity!==f.rarity)return false;if(f.cost!=null&&d.cost!==f.cost)return false;if(f.keyword&&!d.keywords?.[f.keyword])return false;if(f.tag&&!(d.tags||[]).includes(f.tag))return false;return true}
 pool(f){return Object.keys(C.cards).filter(id=>{const d=def(id);return d&&!LOCKED.has(id)&&(['common','uncommon','rare'].includes(d.rarity)||f?.tag&&d.rarity==='special')&&(!d.pool?.length||d.pool.includes(this.P.id))&&this.matches(d,f)})}
 resolveChoice(pd,sel){
  const p=this.P,o=pd.op;
  if(pd.kind==='discover'){const k=pd.options[sel[0]]?.key;if(k)this.exec({op:'addCard',card:parseKey(k).id,up:parseKey(k).up,costZero:o.costZero},pd.ctx,false);return}
  const byUid=uids=>[...p.hand,...p.draw,...p.discard,...p.exhaust].filter(c=>uids.includes(c.uid));
  const chosen=byUid(sel.map(i=>pd.options[i].uid));
  if(pd.kind==='scry'){p.draw=p.draw.filter(c=>!chosen.includes(c));p.discard.push(...chosen);if(chosen.length)this.emit({kind:'discard',n:chosen.length});return}
  this.applyCardOp(pd.kind,chosen,pd.ctx,o.from||'discard');
 }
 applyCardOp(kind,cards,ctx,from='discard'){
  const p=this.P;
  for(const c of cards){const d=def(c);
   if(kind==='upgrade'){c.key=parseKey(c.key).id+'+';continue}
   if(kind==='fetch'){p[from]=p[from].filter(x=>x!==c);if(p.hand.length<10)p.hand.push(c);continue}
   p.hand=p.hand.filter(x=>x!==c);
   if(kind==='discard'){p.discard.push(c);if(d?.onDiscard?.length)this.runOps(d.onDiscard,{actor:'p'});this.fire('discarded',p,{card:c.key})}
   else{p.exhaust.push(c);if(d?.onExhaust?.length)this.runOps(d.onExhaust,{actor:'p'});this.fire('exhausted',p,{card:c.key})}
  }
  if(cards.length)this.emit({kind:kind==='upgrade'?'stat':kind,who:'p',n:cards.length,text:kind==='upgrade'?'Upgraded':''});
 }
 // One attack: traps, negation, damage. Returns true if it destroyed the target.
 attack(a,t,o,ctx){
  const s=this.state;
  if(!o.noAttack&&this.mod(a,'noAttack')){this.emit({kind:'negated',who:this.ref(a)});return false}
  const n=this.dmgOf(o,a,t,ctx);
  if(!o.noAttack){this.emit({kind:'attack',who:this.ref(a)});
   if(t.side==='p'&&a.side==='e'){
    if(s.negateTurn){this.emit({kind:'negated',who:a.slot});return false}
    if(this.trapEvent('attacked',{attacker:a.slot,incoming:n})){this.emit({kind:'negated',who:a.slot});return false}
    if(a.lp<=0||s.negateTurn&&false)return false;
   }
   this.fire('attacked',t,{attacker:this.ref(a)});if(a.lp<=0||t.lp<=0)return false;
  }
  if(a.side==='p'&&!o.noAttack)s.hitsThisTurn=(s.hitsThisTurn||0)+1;
  const died=this.hit(a,t,n,!o.noAttack,o.pierce===true||typeof o.pierce==='string'&&(a.powers[o.pierce]||0)>0);
  if(o.lifesteal&&n>0)this.heal(a,Math.min(n,t.lastLoss||0));
  return died;
 }
 hit(a,t,n,isAttack,pierce=false){
  if(t.lp<=0)return false;
  if(isAttack&&this.mod(t,'shield')){this.addPower(t,this.modPower(t,'shield'),-1,true);this.emit({kind:'negated',who:this.ref(t)});return false}
  const cap=this.mod(t,'cap');if(cap!=null)n=Math.min(n,cap);
  const absorbed=pierce?0:Math.min(t.block,n);t.block-=absorbed;let rest=n-absorbed;
  if(rest>0&&this.mod(t,'buffer')){this.addPower(t,this.modPower(t,'buffer'),-1,true);rest=0}
  t.lp=Math.max(0,t.lp-rest);t.lastLoss=rest;
  this.emit({kind:'damage',who:this.ref(t),n:rest,blocked:absorbed});
  if(rest>0){this.fire('damaged',t,{attacker:a?this.ref(a):null,amount:rest});if(t.side==='p'&&a?.side==='e')this.trapEvent('damaged',{attacker:a.slot,incoming:rest});if(a)this.fire('hit',a,{target:this.ref(t),amount:rest})}
  if(t.lp<=0&&t.side==='p'&&!this.state.over&&this.revive())return false;
  if(t.lp<=0){this.emit({kind:'destroyed',who:this.ref(t)});this.fire('death',t,{attacker:a?this.ref(a):null});if(a&&a!==t)this.fire('kill',a,{target:this.ref(t)});if(t.side==='e')t.intent=null;this.check();return true}
  return false;
 }
 loseLp(t,n,a){
  if(n<=0||t.lp<=0)return;const cap=this.mod(t,'cap');if(cap!=null)n=Math.min(n,cap);
  if(this.mod(t,'buffer')){this.addPower(t,this.modPower(t,'buffer'),-1,true);return}
  t.lp=Math.max(0,t.lp-n);this.emit({kind:'damage',who:this.ref(t),n,blocked:0,loss:true});
  if(t.lp<=0&&t.side==='p'&&!this.state.over&&this.revive())return;
  if(t.lp<=0){this.emit({kind:'destroyed',who:this.ref(t)});this.fire('death',t,{});if(a&&a!==t&&a.lp>0)this.fire('kill',a,{target:this.ref(t)});if(t.side==='e')t.intent=null;this.check()}
 }
 heal(t,n){if(t.lp<=0||n<=0)return;const before=t.lp;t.lp=Math.min(t.maxLp,t.lp+n);if(t.lp>before){this.emit({kind:'heal',who:this.ref(t),n:t.lp-before});if(!this._healing){this._healing=true;try{this.fire('healed',t,{healed:t.lp-before})}finally{this._healing=false}}}}
 addPower(f,id,n,silent=false){
  if(!n)return;const pw=power(id);
  if(n>0&&pw.debuff&&f.powers.artifact>0){if(--f.powers.artifact<=0)delete f.powers.artifact;this.emit({kind:'negated',who:this.ref(f)});return}
  if(n>0&&pw.exclusive&&pw.group){for(const k of Object.keys(f.powers))if(k!==id&&power(k).group===pw.group)delete f.powers[k];n=f.powers[id]?0:1;if(f.side==='p'&&this.state){const g='seen_'+pw.group;this.state[g]=[...new Set([...(this.state[g]||[]),id])]}if(pw.group==='form'&&f.side==='p'&&this.state)this.state.forms=[...new Set([...(this.state.forms||[]),id])]}
  f.powers[id]=(f.powers[id]||0)+n;if(f.powers[id]<=0)delete f.powers[id];
  if(!silent)this.emit({kind:'power',who:this.ref(f),power:id,n});
 }

 // ---- Text: what a card does with today's numbers ("650 damage (25% of ATK)"). ----
 // Numbers in a duel (user, 2026-12-09: "show the resulting damage (buffs, debuffs, Dark Magic) ... both numbers"): the
 // result with every power on you and on the target (the only enemy, or the one given), and the normal number from
 // your ATK/DEF at the start of the duel. When they differ the text carries ⟦result|normal⟧, which climb-ui.js shows
 // as the result in colour beside the struck-through normal number (numText strips it for plain text).
 describe(k,targetRef=null){const d=def(k);if(!d)return '';const actor=this.P,al=this.alive(),tgt=targetRef!=null?this.fighter(targetRef):al.length===1?al[0]:null;
  const both=(n,base)=>n===base?n:`⟦${n}|${base}⟧`,flat=o=>typeof o.flat==='number'?o.flat:Number(o.flat)||0;
  return describeCard(d,{dmg:o=>both(this.dmgOf(o,actor,tgt,{}),round50((Number(o.pct)||0)*(actor.atk0??actor.atk)+flat(o))),block:o=>both(this.blockOf(o,actor,{}),round50((Number(o.pct)||0)*(actor.def0??actor.def)+flat(o))),atk:this.atkOf(actor),def:this.defOf(actor)})}
}

// ---- Card and op text, with or without a battle (rewards, shop, editor use the hero's stats). ----
const pctText=(o,stat)=>{const p=Math.round((Number(o.pct)||0)*100),f=o.flat;return p&&f?`${p}% of ${stat} + ${valText(f)}`:p?`${p}% of ${stat}`:''};
const perLabel=v=>v.per==='tagged'?`${v.distinct?'different ':''}${v.tag||''} card in hand`:v.per==='own'?`${power(v.power).name} you have`:v.per==='theirs'?`${power(v.power).name} on the enemy`:v.per==='hitsThisTurn'?'hit you made this turn':v.per==='graveTag'?`${v.tag} card in your Graveyard`:v.per==='die'?'pip on your last die roll':v.per==='seen'?`different ${v.label||v.group} this duel`:v.per==='forms'?'different form you took this duel':v.per==='grown'?'turn you kept it in hand':v.per==='overheat'?'Overheat you have':v.per==='streak'?`${v.tag} played before it in a row`:v.per==='group'?`different ${v.group} at your side`:PER[v.per]||v.per;
// An amount with its unit: "500 LP" or "250 LP per Overlay Unit you have".
const amt=(v,unit)=>v&&typeof v==='object'?`${v.base?`${v.base} + `:''}${v.n} ${unit} per ${perLabel(v)}`:`${valText(v)} ${unit}`;
export function valText(v){if(v==null)return '0';if(typeof v==='number'||typeof v==='string')return v==='stacks'?'its stacks':String(v);if(typeof v==='object')return `${v.base?`${v.base} + `:''}${v.n} per ${perLabel(v)}`;return ''}
const who=t=>({self:'',target:'',foes:' to all enemies',randomFoe:' to a random enemy',allies:' to your side',attacker:' to the attacker'}[t||'']??'');
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
export function opText(o,env){
 const n=x=>valText(x);
 switch(o.op){
  case 'damage':{const amt=o.pct||typeof o.flat==='number'?env.dmg(o):null,note=pctText(o,'ATK'),times=o.times??1;
   const extra=typeof o.flat==='object'||typeof o.flat==='string'?o.flat:null,p=Math.round((Number(o.pct)||0)*100);
   const head=extra==null?`Deal ${amt} damage${note?` (${note})`:''}`:extra?.per==='block'&&extra.n===1&&!p&&!extra.base?'Deal damage equal to your block':
    typeof extra==='object'?`Deal ${p?`${env.dmg({...o,flat:0})} damage (${p}% of ATK), plus ${extra.base?`${extra.base} + `:''}${extra.n}`:`${extra.base?`${extra.base} + `:''}${extra.n} damage`} per ${perLabel(extra)}`:`Deal ${valText(extra)} damage`;
   return `${head}${who(o.target)}${times!==1?` ${times==='X'?'X':valText(times)} times`:''}.${o.lifesteal?' Heal the unblocked damage.':''}${o.pierce===true?' It ignores block.':typeof o.pierce==='string'?` With ${power(o.pierce).name} it ignores block.`:''}`}
  case 'block':{const note=pctText(o,'DEF'),side=o.target==='allies'?' for your side':'',x=o.flat&&typeof o.flat==='object'?o.flat:null;
   if(x)return `Gain ${o.pct?`${env.block({...o,flat:0})} block (${note}), plus ${x.base?`${x.base} + `:''}${x.n}`:`${x.base?`${x.base} + `:''}${x.n} block`} per ${perLabel(x)}${side}.`;
   return `Gain ${o.pct||typeof o.flat==='number'?env.block(o):valText(o.flat)} block${note?` (${note})`:''}${side}.`}
  case 'draw':return typeof o.n==='object'&&o.n?.per?`Draw ${o.n.base?`${o.n.base} card${o.n.base>1?'s':''}, plus `:''}${o.n.n} per ${perLabel(o.n)}.`:`Draw ${n(o.n)} card${o.n===1?'':'s'}.`;
  case 'energy':return Number(o.n)<0?`Lose ${-o.n} energy.`:`Gain ${n(o.n)} energy.`;
  case 'heal':return o.target==='foes'?`All enemies heal ${amt(o.n,'LP')}.`:o.target==='target'?`The enemy heals ${amt(o.n,'LP')}.`:`Heal ${o.pct?`${Math.round(o.pct*100)}% of max LP`:amt(o.n,'LP')}${who(o.target)}.`;
  case 'loseLp':return o.target==='self'||!o.target?`Pay ${amt(o.n,'LP')}.`:`${o.target==='foes'?'All enemies lose':o.target==='target'?'The enemy loses':o.target==='randomFoe'?'A random enemy loses':o.target==='attacker'?'The attacker loses':'Lose'} ${amt(o.n,'LP')}.`;
  case 'maxLp':return `Max LP ${Number(o.n)>=0?'+':''}${n(o.n)}.`;
  case 'atk':case 'def':return `${o.target==='foes'?'Enemies\' ':o.target==='target'?'The enemy\'s ':''}${o.op.toUpperCase()} ${typeof o.n==='object'||Number(o.n)>=0?'+':''}${n(o.n)}${o.temp?' this turn':' for this duel'}.`;
  case 'apply':{const p=power(o.power);if(typeof o.n==='number'&&o.n<0)return `Remove ${-o.n} ${p.name}${o.target==='self'?'':who(o.target)}.`;if(p.hint&&o.target==='self')return p.hint.replace('{n}',n(o.n??1));return `${o.target==='self'||o.target==='allies'?'Gain':'Apply'} ${n(o.n??1)} ${p.name}${who(o.target==='self'?'':o.target)}.`}
  case 'removePower':return o.power==='debuffs'?'Remove your debuffs.':o.power==='buffs'?`Remove ${o.target==='foes'?"all enemies'":o.target==='attacker'?"the attacker's":o.target==='randomFoe'?"a random enemy's":o.target==='self'?'your':"the enemy's"} buffs.`:!o.target||o.target==='self'?`Lose all your ${power(o.power).name}.`:`Remove ${o.target==='foes'?"all enemies'":o.target==='target'?"the enemy's":o.target==='attacker'?"the attacker's":"a random enemy's"} ${power(o.power).name}.`;
  case 'multiplyPower':return `Multiply ${o.target==='target'?"the enemy's ":''}${power(o.power).name} by ${o.x??2}.`;
  case 'multiplyBlock':{const x=o.x??2;if(x===0)return o.target==='foes'?'All enemies lose their block.':o.target==='target'?'The enemy loses all block.':'Lose all your block.';return `Multiply ${o.target==='target'?"the enemy's":o.target==='foes'?"all enemies'":'your'} block by ${x}.`}
  case 'addCard':{const d=def(o.card);return `Add ${n(o.n??1)} ${d?d.name+(o.up?'+':''):'?'} to ${o.to==='draw'?'the deck':o.to==='discard'?(o.target==='target'?'your opponent\'s Graveyard':'your Graveyard'):'your hand'}${o.costZero?' (costs 0 this turn)':''}.`}
  case 'randomCard':return `Add ${n(o.n??1)} random ${o.filter?.tag?`${o.filter.tag} card`:o.filter?.type||'card'}${o.n>1?'s':''} to your hand${o.costZero?' (cost 0 this turn)':''}.`;
  case 'discover':return `Choose 1 of ${o.n||3} random ${o.filter?.type||'card'}s to add to your hand${o.costZero?'; it costs 0 this turn':''}.`;
  case 'discard':return `Discard ${o.all?'all':n(o.n??1)} card${o.n>1||o.all?'s':''}${o.choose?'':' at random'}.`;
  case 'exhaust':return `Banish ${o.all?'all':n(o.n??1)} card${o.n>1||o.all?'s':''} from your hand${o.choose?'':' at random'}.`;
  case 'upgrade':return `Upgrade ${o.all?'all cards':o.choose?plural(o.n||1,'card'):plural(o.n||1,'random card')} in your ${o.from==='deck'?'deck':'hand'} for this duel.`;
  case 'discardHand':return 'Discard your hand.';case 'exhaustHand':return `Banish your hand${o.filter?.type?` (${o.filter.type}s)`:''}.`;
  case 'fetch':return `Put ${plural(o.n||1,o.filter?.tag?`${o.filter.tag} card`:o.filter?.type||'card')} from your ${o.from==='draw'?'deck':o.from==='exhaust'?'banished cards':'Graveyard'} into your hand${o.choose?'':' at random'}.`;
  case 'flip':return 'Flip all your set Flip cards now.';
  case 'roll':return 'Roll a die (1-6).';
  case 'eachFoe':return `For each enemy: ${opsText(o.ops,env).replace(/\.$/,'')}.`;
  case 'grow':return `Your Fortune cards in hand grow by ${n(o.n??1)} turn${o.n>1?'s':''}.`;
  case 'mill':return `Send the top ${n(o.n??1)} card${(o.n??1)===1?'':'s'} of your deck to the Graveyard.`;
  case 'scry':return `Look at the top ${n(o.n??3)} cards of your deck; send any to the Graveyard.`;
  case 'playTop':return `Play the top ${o.n>1?`${o.n} cards`:'card'} of your deck${o.exhaust?' and banish it':''}.`;
  case 'setCost':return `${o.which==='random'?'A random card in your hand costs':'Cards in your hand cost'} ${n(o.cost??0)} ${o.duration==='combat'?'for this duel':'this turn'}.`;
  case 'retainHand':return 'Keep your hand this turn.';
  case 'repeat':return `${valText(o.times??2)} times: ${opsText(o.ops,env)}`;
  case 'if':return `If ${condText(o.cond)}: ${opsText(o.ops,env)}${o.else?.length?` Otherwise: ${opsText(o.else,env)}`:''}`;
  case 'coins':return `Gain ${n(o.n)} coins.`;
  case 'summon':return `Summon ${nameOf('enemies',o.enemy,'a monster')}${o.n>1?` × ${o.n}`:''}.`;
  case 'escape':return 'Flee.';case 'endTurn':return 'End your turn.';
  case 'reflect':return 'Negate that attack and deal its damage to the attacker.';
  case 'negateTurn':return 'Negate every attack this enemy turn.';
  case 'win':return 'You win the duel.';
  case 'item':return o.item&&C.items?.[o.item]?`Gain ${C.items[o.item].name}${o.n>1?` ×${o.n}`:''} (if you have room).`:`Gain ${n(o.n??1)} random consumable${o.n>1?'s':''} (if you have room).`;
 }
 return '';
}
export function condText(c){
 if(!c)return 'always';
 switch(c.is){case 'killed':return 'this destroys it';case 'myTurn':return 'it is your turn';case 'turn':return c.n?`it is turn ${c.n}`:`it is every ${c.every}th turn`;
  case 'chance':return `${Math.round((c.p||.5)*100)}% chance`;case 'has':return `${c.who==='target'?'the target has':'you have'} ${c.min>1?`${c.min}+ `:''}${power(c.power).name}`;
  case 'lpBelow':return `${c.who==='target'?'the target is':'you are'} at or below ${Math.round((c.pct||.5)*100)}% LP`;
  case 'handSize':return `your hand has ${c.min!=null?`at least ${c.min}`:''}${c.min!=null&&c.max!=null?' and ':''}${c.max!=null?`at most ${c.max}`:''} cards`;
  case 'energy':return `you have ${c.min||1}+ energy`;case 'cardsThisTurn':return `you played ${c.min||1}+ cards this turn`;case 'hitsThisTurn':return `you hit ${c.min||1}+ times this turn`;case 'traps':return `you have ${c.min||1}+ cards set`;case 'die':return `the die shows ${c.min}${c.min<6?'+':''}`;case 'streak':return c.min>1?`you played ${c.min}+ ${c.tag}s in a row before this`:`the card before this was a ${c.tag}`;case 'group':return `you have ${c.min||1}+ different ${c.group}`;case 'spellsThisTurn':return `you played ${c.min||1}+ Spells this turn`;
  case 'targetAttacking':return 'the enemy intends to attack';case 'relic':return `you have ${nameOf('relics',c.relic,'that relic')}`;case 'noBlock':return c.who==='target'?'the enemy has no block':'you have no block';
  case 'not':return `not (${condText(c.cond)})`;
  case 'holding':return `you hold ${c.min||1}${c.distinct?' different':''} ${c.tag?`${c.tag} `:''}card${(c.min||1)>1?'s':''}`;}
 return c.is||'always';
}
export const opsText=(ops,env)=>(ops||[]).map(o=>opText(o,env)).filter(Boolean).join(' ');
export const KEYWORD_TEXT={exhaust:'Banish.',ethereal:'Fleeting: banished if still in hand at the end of your turn.',innate:'Opening: starts in your hand.',retain:'Kept: stays in your hand at the end of your turn.',overheat:'Overheat: can be played without enough energy while you have under 2 Overheat; each missing energy becomes 1 Overheat (next turn starts with that much less).',grows:'Fortune: kept in your hand, and grows each turn you keep it there.',roid:'Transform: after you play it once, it costs 1 less for the rest of the duel (never below 1).',dd:'D.D.: comes back to your hand 3 turns after it is banished.',tagOut:'Tag-out: returns to your hand after you play it.',unplayable:"Can't be played."};
export function describeCard(d,env){
 if(d.text)return d.text;
 const t=[];
 if(d.keywords?.unplayable)t.push(KEYWORD_TEXT.unplayable);
 if(d.type==='trap')t.push(`Set. ${{attacked:'When an enemy attacks you',damaged:'When an enemy damages you',enemyTurnStart:'At the start of the enemy turn',turnStart:'Flip at the start of your next turn'}[d.trap?.on||'attacked']}:`);
 if(d.type==='trap'&&d.trap?.negate&&!(d.ops||[]).some(o=>['reflect','negateTurn'].includes(o.op)))t.push('Negate that attack.');
 t.push(opsText(d.ops,env));
 if(d.type==='trap'&&d.trap?.stay>1)t.push(`Trap Monster: stays set until it has triggered ${d.trap.stay} times.`);
 // Power cards also explain the power they give you.
 if(d.type==='power')for(const o of d.ops||[])if(o.op==='apply'&&(o.target==='self'||o.target==='allies')){const p=power(o.power);if(p.text)t.push(`(${p.name}: ${p.text})`)}
 if(d.inHandEnd?.length)t.push(`At the end of your turn in hand: ${opsText(d.inHandEnd,env)}`);
 if(d.onDraw?.length)t.push(`When drawn: ${opsText(d.onDraw,env)}`);
 if(d.onDiscard?.length)t.push(`When discarded: ${opsText(d.onDiscard,env)}`);
 if(d.onExhaust?.length)t.push(`When banished: ${opsText(d.onExhaust,env)}`);
 for(const k of ['innate','retain','grows','overheat','roid','tagOut','ethereal','exhaust','dd'])if(d.keywords?.[k])t.push(KEYWORD_TEXT[k]);
 return t.filter(Boolean).join(' ');
}
// Text outside a battle: numbers from the hero's ATK/DEF.
export function describeFor(k,hero){const d=def(k);if(!d)return '';return describeCard(d,{dmg:o=>round50((Number(o.pct)||0)*hero.atk+(typeof o.flat==='number'?o.flat:0)),block:o=>round50((Number(o.pct)||0)*hero.def+(typeof o.flat==='number'?o.flat:0))})}
export function relicText(id){const r=C.relics[id];if(!r)return '';if(r.text)return r.text;
 const on={combatStart:'At the start of each duel',turnStart:'At the start of your turn',turnEnd:'At the end of your turn',victory:'After each duel you win',pickup:'On pickup',spellPlayed:'Whenever you play a Spell',cardPlayed:'Whenever you play a card',trapSet:'Whenever you Set a trap',trapTriggered:'Whenever a trap activates',kill:'Whenever you destroy an enemy',damaged:'Whenever you lose LP',attacked:'Whenever you are attacked',exhausted:'Whenever a card is banished',discarded:'Whenever you discard',drawn:'Whenever you draw a card',itemUsed:'Whenever you use a consumable',shuffled:'Whenever your deck is shuffled',rest:'When you rest',shop:'When you enter a shop'};
 const env={dmg:o=>round50(typeof o.flat==='number'?o.flat:0),block:o=>round50(typeof o.flat==='number'?o.flat:0)};
 const parts=(r.triggers||[]).map(t=>`${t.every>1?`Every ${t.every}th time${t.reset==='turn'?' in a turn':''}: `:''}${on[t.on]||t.on}${t.cond?` (if ${condText(t.cond)})`:''}: ${opsText(t.ops,env)}`);
 const m=r.mods||{};if(m.energy)parts.push(`+${m.energy} energy each turn.`);if(m.draw)parts.push(`Draw ${m.draw} more card${m.draw>1?'s':''} each turn.`);if(m.coinMult)parts.push(`Duels pay ${Math.round((m.coinMult-1)*100)}% more coins.`);if(m.restHealMult)parts.push(`Resting heals ${Math.round((m.restHealMult-1)*100)}% more.`);if(m.shopDiscount)parts.push(`Shop prices -${Math.round(m.shopDiscount*100)}%.`);if(m.cardChoices)parts.push(`Card rewards offer ${m.cardChoices} more card${m.cardChoices>1?'s':''}.`);
 return parts.join(' ');
}
export const powerText=id=>{const p=power(id);return p.text||''};

// ---- Run helpers ----
export const RARITY_WEIGHT={common:6,uncommon:3,rare:1};
// Cards offered as rewards: the hero's pool (cards with no pool or that hero's id in it), upgraded sometimes.
export function rewardPool(heroId){return Object.keys(C.cards).filter(id=>{const d=C.cards[id];return RARITY_WEIGHT[d.rarity]&&!LOCKED.has(id)&&(!d.pool||!d.pool.length||d.pool.includes(heroId))})}
// Staples (cards with no hero pool) are offered at a quarter of the usual chance, so each hero keeps its own style.
export const NEUTRAL_WEIGHT=.25;
// The hero's own cards and the shared ones (no pool). Like Slay the Spire (user, 2026-12-09), duel rewards offer only the
// hero's own cards; shared cards come from the shop's shared slots, events and discover effects. A hero without own
// cards (a custom one) is offered the shared cards.
export function ownPool(heroId){const all=rewardPool(heroId),own=all.filter(id=>C.cards[id].pool?.length);return own.length?own:all}
export function sharedPool(heroId){return rewardPool(heroId).filter(id=>!C.cards[id].pool?.length)}
export function rewardChoices(heroId,random=Math.random,n=3,upChance=0){
 const all=ownPool(heroId),out=[];
 while(out.length<n&&out.length<all.length){
  const pool=all.filter(id=>!out.includes(id)),w=id=>RARITY_WEIGHT[C.cards[id].rarity]*(C.cards[id].pool?.length?1:NEUTRAL_WEIGHT),total=pool.reduce((s,id)=>s+w(id),0);
  let x=random()*total,pick=pool[pool.length-1];for(const id of pool){x-=w(id);if(x<=0){pick=id;break}}out.push(pick);
 }
 return out.map(id=>upChance&&C.cards[id].up&&random()<upChance?`${id}+`:id);
}
// A random consumable for this hero (no pool or the hero's id in it), weighted by rarity.
export function itemChoice(random=Math.random,heroId=null){
 const pool=Object.keys(C.items||{}).filter(id=>{const d=C.items[id];return RARITY_WEIGHT[d.rarity]&&!LOCKED.has(id)&&(!d.pool?.length||d.pool.includes(heroId))});if(!pool.length)return null;
 const total=pool.reduce((s,id)=>s+RARITY_WEIGHT[C.items[id].rarity],0);let x=random()*total;
 for(const id of pool){x-=RARITY_WEIGHT[C.items[id].rarity];if(x<=0)return id}return pool[pool.length-1];
}
// A consumable's text, numbers from the hero's ATK/DEF (most use flat numbers).
export function itemText(id,hero={atk:2000,def:2000}){const d=C.items?.[id];if(!d)return '';if(d.text)return d.text;
 const env={dmg:o=>round50((Number(o.pct)||0)*hero.atk+(typeof o.flat==='number'?o.flat:0)),block:o=>round50((Number(o.pct)||0)*hero.def+(typeof o.flat==='number'?o.flat:0))};
 const t=[];if(d.revive)t.push(`When your LP would drop to 0, heal to ${Math.round((Number(d.revive)||.3)*100)}% of max LP instead (used up).`);
 if(d.ops?.length)t.push(opsText(d.ops,env));if(d.anywhere)t.push('Can also be used outside a duel.');return t.join(' ')}
export const ITEM_PRICES={common:50,uncommon:75,rare:100};
export function relicChoice(owned,random=Math.random,heroId=null){
 const pool=Object.keys(C.relics).filter(id=>RARITY_WEIGHT[C.relics[id].rarity]&&!owned.includes(id)&&!LOCKED.has(id)&&(!C.relics[id].pool?.length||C.relics[id].pool.includes(heroId)));if(!pool.length)return null;
 const total=pool.reduce((s,id)=>s+RARITY_WEIGHT[C.relics[id].rarity],0);let x=random()*total;
 for(const id of pool){x-=RARITY_WEIGHT[C.relics[id].rarity];if(x<=0)return id}return pool[pool.length-1];
}
export const relicMod=(relics,k,base)=>relics.reduce((v,id)=>{const m=C.relics[id]?.mods?.[k];return m==null?v:k.endsWith('Mult')?v*m:v+m},base);
// Era acts (user, 2026-12-09: "keep acts era specific with their opponents"): an encounter's act is its era (1 Duel
// Monsters, 2 GX, 3 5D's, 4 ZEXAL). Asked for an act, the list has that act's encounters plus those with no act (made in
// the editor); if that leaves none, every act's encounters of the tier.
// Bosses scale less (bossLp/bossAtk): their LP is already large, and later-act bosses were far harder in the sims.
export const ERAS=[{name:'Duel Monsters',lpMult:1,atkMult:1,bossLp:1,bossAtk:1},{name:'GX',lpMult:1.45,atkMult:1.12,bossLp:1.15,bossAtk:1.05},{name:"5D's",lpMult:1.9,atkMult:1.24,bossLp:1.3,bossAtk:1.1},{name:'ZEXAL',lpMult:2.35,atkMult:1.36,bossLp:1.38,bossAtk:1.15},{name:'ARC-V',lpMult:2.6,atkMult:1.42,bossLp:1.62,bossAtk:1.2},{name:'VRAINS',lpMult:2.85,atkMult:1.48,bossLp:1.75,bossAtk:1.25}];
export const encountersOf=(tier,act=null)=>{const all=Object.keys(C.encounters).filter(k=>C.encounters[k].tier===tier&&C.encounters[k].enemies?.length);if(act==null)return all;const own=all.filter(k=>{const a=C.encounters[k].act;return a==null||a===''||Number(a)===act});return own.length?own:all};

// ---- The map: 12 floors and the boss. Paths climb from the bottom row, moving at most one column per floor and
// never crossing. Floor 1 is all duels, floor 6 treasure, floor 12 rest; elites and rest sites from floor 5 on. ----
export const MAP_ROWS=12,MAP_COLS=6;
export const NODE={duel:'Duel',elite:'Strong duel',rest:'Rest',shop:'Shop',treasure:'Treasure',event:'Unknown',boss:'Boss'};
export function makeMap(random=Math.random){
 const rows=Array.from({length:MAP_ROWS},()=>new Map());
 const node=(r,c)=>{let n=rows[r].get(c);if(!n){n={row:r,col:c,type:null,next:new Set()};rows[r].set(c,n)}return n};
 const starts=[];
 for(let k=0;k<5;k++){
  let c=Math.floor(random()*MAP_COLS);if(k===1)while(starts.includes(c))c=Math.floor(random()*MAP_COLS);starts.push(c);
  for(let r=0;r<MAP_ROWS-1;r++){
   const cur=node(r,c);let nc=Math.max(0,Math.min(MAP_COLS-1,c+Math.floor(random()*3)-1));
   if(nc!==c&&rows[r].get(nc)?.next.has(c))nc=c;
   cur.next.add(nc);node(r+1,nc);c=nc;
  }
 }
 const pick=(r,parents)=>{
  if(r===0)return 'duel';if(r===5)return 'treasure';if(r===MAP_ROWS-1)return 'rest';
  const opts=[['duel',45],['event',22],['shop',r>=2?9:0],['elite',r>=4?12:0],['rest',r>=4&&r<MAP_ROWS-2?12:0]];
  for(let t=0;t<20;t++){let x=random()*100,ty='duel';for(const [k,w] of opts){x-=w;if(x<=0){ty=k;break}}
   if(['shop','rest','elite'].includes(ty)&&parents.some(p=>p.type===ty))continue;return ty}
  return 'duel';
 };
 for(let r=0;r<MAP_ROWS;r++)for(const n of rows[r].values()){const parents=r?[...rows[r-1].values()].filter(p=>p.next.has(n.col)):[];n.type=pick(r,parents)}
 return {rows:rows.map(m=>[...m.values()].sort((a,b)=>a.col-b.col).map(n=>({row:n.row,col:n.col,type:n.type,next:[...n.next].sort()})))};
}
export function reachable(map,pos){
 if(!pos)return map.rows[0].map(n=>[0,n.col]);
 if(pos.row>=MAP_ROWS-1)return [['boss']];
 const cur=map.rows[pos.row].find(n=>n.col===pos.col);return cur.next.map(c=>[pos.row+1,c]);
}
export const COINS={duel:[90,130],elite:[220,280]};
export const SHOP_PRICES={common:80,uncommon:130,rare:240,relic:{common:180,uncommon:250,rare:320},remove:100};
