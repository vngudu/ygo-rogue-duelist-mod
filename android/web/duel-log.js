// Duel logs for the learning logs (user, 2026-12-02: "duel behaviour (activations, chains and basically everything) in
// duel logs to continuously feed the AI"). installDuelLog() wraps DuelEngine once: every duel a human plays (humanSeats)
// records its events (the core's messages, compacted: chains, activations, summons, attacks, damage, moves, phases) and
// each decision the human seat makes (the prompt with its options, and the response). When the duel ends, the log goes
// to learning_log.py (kind "duel") through the sink mobile.js sets. Presentation-free: it never changes the duel, and a
// failure only drops the log. CPU-only duels (Watch CPU duel, simulations, replays) have no human seat and are not logged.
import {situation} from './human-priors.js';
const MAX_EVENTS=6000,MAX_DECISIONS=1500;
let sink=null,names=null;
export function setDuelLogSink(fn){sink=fn}
// Prompts are messages too; they appear as decisions, not as events. Field refreshes carry no play.
const QUIET=['UPDATE_DATA','UPDATE_CARD','RELOAD_FIELD','WAITING','RETRY','HINT','CARD_HINT','PLAYER_HINT','SHOW_HINT','FIELD_DISABLED','MATCH_KILL','TAG_SWAP'];
function nameMaps(M,R,I){
 if(names)return names;
 const rev=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>typeof v==='number').map(([k,v])=>[v,k]));
 return names={msg:rev(M),res:rev(R),idle:rev(I),quiet:new Set(QUIET.map(k=>M?.[k]).filter(v=>v!=null))};
}
const num=v=>typeof v==='bigint'?Number(v):v;
// A card place: code, location, sequence, controller, position (only the fields present).
function place(v){const o={};for(const [k,s] of [['code','c'],['location','l'],['sequence','s'],['controller','p'],['position','pos'],['overlay_sequence','o']])if(v[k]!=null)o[s]=num(v[k]);return o}
const isPlace=v=>v&&typeof v==='object'&&!Array.isArray(v)&&('code' in v||'location' in v);
function compact(m,kind){
 const out={t:kind};
 for(const [k,v] of Object.entries(m)){
  if(k==='type')continue;
  const x=num(v);
  if(typeof x==='number'||typeof x==='boolean')out[k]=x;
  else if(typeof x==='string'&&x.length<=60)out[k]=x;
  else if(isPlace(x))out[k]=place(x);
  else if(Array.isArray(x)&&x.length<=40){
   if(x.every(e=>typeof num(e)==='number'))out[k]=x.map(num);
   else if(x.every(isPlace))out[k]=x.map(place);
  }
 }
 return out;
}
// The response, plus the card it points at when the prompt lists cards (an idle command's action picks the list).
function chosen(prompt,res,n){
 const lists={SELECT_SUMMON:'summons',SELECT_SPECIAL_SUMMON:'special_summons',SELECT_POS_CHANGE:'pos_changes',SELECT_MONSTER_SET:'monster_sets',SELECT_SPELL_SET:'spell_sets',SELECT_ACTIVATE:'activates',SELECT_ATTACK:'attacks'};
 const key=res?.action!=null?lists[n.idle[res.action]]:null;
 const list=key?prompt[key]:Array.isArray(prompt.chains)?prompt.chains:Array.isArray(prompt.selects)?prompt.selects:Array.isArray(prompt.cards)?prompt.cards:null;
 const codes=[];
 if(list&&typeof res?.index==='number'&&list[res.index]?.code)codes.push(num(list[res.index].code));
 for(const i of res?.indicies||res?.indices||[])if(list?.[i]?.code)codes.push(num(list[i].code));
 return {action:key||n.idle[res?.action]||null,codes};
}
export function installDuelLog(DuelEngine,{M,R,I}){
 const proto=DuelEngine.prototype;if(proto.__duelLog)return;proto.__duelLog=true;
 const start=proto.start,respond=proto.respond;
 proto.start=function(deck,enemy,lp,enemyLP,draw,seed,extra,enemyExtra,...rest){
  const n=nameMaps(M,R,I);
  if(this.duelLogData&&!this.duelLogData.sent&&this.duelLogData.decisions.length)this.finishDuelLog({ended:'left'});
  this.duelLogData=null;
  // The starting LP of both players, for the situation of each decision (human-priors.js), in every duel.
  this.startLPs=[num(lp)||8000,num(enemyLP)||num(lp)||8000];
  // logSeats: a one-shot flag for duels whose human seat is not in humanSeats (that also drives campaign-only secrets):
  // the Gauntlet, Table One, Draft Night and Free Duels set it right before starting.
  const seats=this.logSeats?.length?this.logSeats:this.humanSeats;this.logSeats=null;
  try{
   if(seats?.length&&!this.replaying){
    const log=this.duelLogData={v:2,mode:this.logMode||'',seed:num(seed)??null,lp:[num(lp),num(enemyLP)],decks:[[...(deck||[])].map(num),[...(enemy||[])].map(num)],extra:[[...(extra||[])].map(num),[...(enemyExtra||[])].map(num)],human:[...seats],events:[],decisions:[],activated:[],turn:0,phase:0,winner:null};
    // One hook per engine; other watchers (card-tracker.js) may wrap it, and logMessage skips a message seen twice.
    if(!this.__logHook||this.onMessage!==this.__logHook){const previous=this.onMessage;this.__logHook=m=>{try{this.logMessage(m,n)}catch{}return previous?.call(this,m)};this.onMessage=this.__logHook}
   }
  }catch{}
  return start.call(this,deck,enemy,lp,enemyLP,draw,seed,extra,enemyExtra,...rest);
 };
 proto.logMessage=function(m,n){
  const log=this.duelLogData;if(!log||!m||log.last===m||n.quiet.has(m.type))return;log.last=m;
  const kind=n.msg[m.type]||m.type;
  if(String(kind).startsWith('SELECT_')||String(kind).startsWith('SORT_')||kind==='ANNOUNCE_RACE'||kind==='ANNOUNCE_ATTRIB'||kind==='ANNOUNCE_CARD'||kind==='ANNOUNCE_NUMBER')return;
  if(kind==='NEW_TURN')log.turn++;
  if(kind==='NEW_PHASE')log.phase=num(m.phase)??log.phase;
  if(log.events.length<MAX_EVENTS)log.events.push(compact(m,kind));
  if(kind==='WIN'){log.winner=num(m.player)??null;this.finishDuelLog()}
 };
 proto.respond=function(response){
  const log=this.duelLogData,prompt=this.pending;
  try{
   if(log&&prompt&&log.human.includes(num(prompt.player??0))&&log.decisions.length<MAX_DECISIONS){
    const n=nameMaps(M,R,I),kind=n.msg[prompt.type]||prompt.type,pick=chosen(prompt,response,n);
    log.decisions.push({turn:log.turn,phase:log.phase,sit:situation(this,num(prompt.player??0)),prompt:compact(prompt,kind),response:compact(response||{},n.res[response?.type]||response?.type),action:pick.action,codes:pick.codes});
    if(pick.action==='activates'||kind==='SELECT_CHAIN')log.activated.push(...pick.codes);
   }
  }catch{}
  return respond.call(this,response);
 };
 // Sends the finished log once. A duel left before its end (surrender, quitting) sends what it has with winner null.
 proto.finishDuelLog=function(extra={}){
  const log=this.duelLogData;if(!log||log.sent)return;log.sent=true;
  const human=log.human[0]??0;
  const winner=log.winner??extra.winner??null;  // the core's WIN message first; else the game's own result (surrender)
  const data={...log,...extra,winner,deck:[...log.decks[human]||[],...log.extra[human]||[]],won:winner!=null&&log.human.includes(winner),turns:log.turn};
  delete data.sent;delete data.last;
  try{sink?.(data)}catch(e){console.warn('Duel log:',e)}
 };
}
