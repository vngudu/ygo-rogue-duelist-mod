// Card play tracking for card power (user, 2026-11-29: "consider how many times it appears in winning decks, winning
// hands and fields are used right before. or reduce score when often retired or a lot of turns not played, drawn right
// before loss"). Watches a duel's messages and, at its end, says per card what happened to it. Used by the CPU
// simulation (tools/simulate_card_play.mjs, the base data) and by the player's own Gauntlet, Table One and Draft Night
// duels (mobile.js, card_play.py: local data on top). Presentation-free: it never changes the duel.
import {OcgMessageType as M,OcgLocation as L} from './vendor/package/dist/index.js';

// How many of its owner's turns a card may sit in the hand before it counts as dead.
export const DEAD_TURNS=3;
// "Right before": the winner's last two turns (plays), the loser's last two turns (draws).
const LAST_TURNS=2;

export function trackCards(engine){
 const own=[0,0],hand=[[],[]],used=[[],[]],held=[],activated=[[],[]];
 // Run summaries (2026-11-29): per side, damage dealt in battle and by effects, attacks, summons, Extra Deck summons.
 const stats=[0,1].map(()=>({attacks:0,battleDamage:0,effectDamage:0,damageTaken:0,summons:0,extraSummons:0}));
 let turn=0,active=0,battle=false;
 const take=(player,code)=>{const list=hand[player],i=list.findIndex(x=>x.code===code);if(i<0)return null;return list.splice(i,1)[0]};
 const use=(player,code)=>{if(code)used[player].push({code,turn:own[player]})};
 // Attach before engine.start: the opening hands are drawn during start.
 const previous=engine.onMessage,listener=m=>{
  try{
   if(m.type===M.NEW_TURN){turn++;active=m.player;own[m.player]++}
   else if(m.type===M.DRAW)for(const d of m.drawn||[]){if(d.code)hand[m.player].push({code:d.code,turn:own[m.player]})}
   else if(m.type===M.MOVE&&m.from?.location===L.HAND){
    const p=m.from.controller,x=take(p,m.card);
    if(x){held.push({player:p,code:x.code,turns:own[p]-x.turn});if(m.to?.location!==L.DECK)use(p,m.card)}
   }
   if(m.type===M.MOVE&&m.from?.location===L.EXTRA&&m.to?.location===L.MZONE)stats[m.to.controller].extraSummons++;
   if([M.SUMMONING,M.SPSUMMONING,M.FLIPSUMMONING,M.SET].includes(m.type)){use(m.controller,m.code);if(m.type!==M.SET&&stats[m.controller])stats[m.controller].summons++}
   else if(m.type===M.CHAINING){use(m.controller,m.code);activated[m.controller]?.push(m.code)}
   else if(m.type===M.ATTACK){const p=m.card?.controller??m.attacker?.controller;if(stats[p])stats[p].attacks++}
   else if(m.type===M.BATTLE)battle=true;
   else if(m.type===M.DAMAGE_STEP_END||m.type===M.NEW_PHASE)battle=false;
   // Damage to a player is damage the other side dealt: battle damage inside the damage step, else effect damage.
   else if(m.type===M.DAMAGE&&stats[1-m.player]){stats[1-m.player][battle?'battleDamage':'effectDamage']+=Number(m.amount)||0;stats[m.player].damageTaken+=Number(m.amount)||0}
  }catch{}
  previous?.call(engine,m);
 };
 engine.onMessage=listener;
 const detach=()=>{if(engine.onMessage===listener)engine.onMessage=previous};
 return {
  detach,
  // winner: 0, 1, or anything else for no winner. Returns {sides:[{deck, won, draws, dead, closers, hand, bricks}]}, the
  // card lists per side (codes; repeats count), for card_play.py and the simulation's totals.
  finish(winner,decks){
   detach();
   const sides=[0,1].map(p=>{
    const draws=[],dead=[];
    for(const h of held)if(h.player===p){draws.push(h.code);if(h.turns>=DEAD_TURNS)dead.push(h.code)}
    for(const h of hand[p]){draws.push(h.code);if(own[p]-h.turn>=DEAD_TURNS)dead.push(h.code)}
    const field=[...engine.query(p,L.MZONE),...engine.query(p,L.SZONE)].filter(Boolean).map(c=>c.code);
    const recent=used[p].filter(x=>x.turn>own[p]-LAST_TURNS).map(x=>x.code);
    const won=winner===p,lost=winner===1-p;
    return {deck:[...new Set(decks?.[p]||[])],won,lost,draws,dead,
     closers:won?[...new Set([...field,...recent])]:[],
     hand:won?hand[p].map(h=>h.code):[],
     bricks:lost?hand[p].filter(h=>h.turn>own[p]-LAST_TURNS).map(h=>h.code):[],
     activated:activated[p],stats:stats[p]};
   });
   return {turns:turn,sides};
  }
 };
}

// Adds one duel's tracking result to running totals {cards:{id:{apps,wins,draws,dead,closers,hand,bricks}}, duels}.
export function addToTotals(totals,result,sides=[0,1]){
 totals.cards??={};totals.duels=(totals.duels||0)+1;
 const bump=(code,key,n=1)=>{const c=totals.cards[code]??={apps:0,wins:0,draws:0,dead:0,closers:0,hand:0,bricks:0};c[key]+=n};
 for(const p of sides){const s=result.sides[p];if(!s)continue;
  for(const code of s.deck){bump(code,'apps');if(s.won)bump(code,'wins')}
  for(const key of ['draws','dead','closers','hand','bricks'])for(const code of s[key])bump(code,key);
 }
 return totals;
}
