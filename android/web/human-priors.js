// Human priors for the CPU (user, 2026-12-02: the duel logs "continuously feed the AI"). learning_log.py priors()
// counts what human players did with a card in their logged duels, per situation (user, 2026-12-04: "the learning
// should consider everything that is currently happening ... LP at that time or board of opponent or own board and
// hand"; a per-card average made Swords of Revealing Light look unpopular because nobody plays it without a threat):
//   chain [offered, taken]  as a chain response or an optional effect ("activate X?"), per prompt
//   act   [turns, used]     activated on their own turn when they could, once per turn
//   pos   [summons, attack] the position chosen when summoning it
// The situation (situation() below) is recorded with every human decision (duel-log.js) and computed the same way
// when the CPU decides. Counts are kept at three levels: c (threat and whose turn), m (+ LP and battle) and f (+ board
// and hand). The CPU uses the most detailed level with enough observations; with none for this situation, no change.
// smart_policy.js asks them only where its own rules have no opinion (activationValue returns null, the position is
// undecided). For a card the rules already score, the prior only reorders positive scores a little; it never turns a
// "no" into a "yes" or back. mobile.js sets the table on every duel engine (MobileDuel.prototype.humanPriors).
const MIN=4,MZONE=4,HAND=2,BATTLE=8;
const rateOf=([n,yes]=[0,0])=>n>=MIN?(yes+1)/(n+2):null;
const confOf=([n]=[0])=>n/(n+20);
// The situation for player p, as one 6-letter key: LP band (H 75%+ of the starting LP, M, L 35% or less), T when an
// opponent's attacker beats everything we have face-up (S otherwise), m/o our turn or theirs, B in the Battle Phase
// (- otherwise), board b/e/a fewer, as many or more monsters than them, hand 0 (0-1 cards), 1 (2-4) or 2 (5+).
export function situation(e,p){
 try{
  const start=e.startLPs?.[p]||8000,lp=Number(e.lp?.[p]??start);
  const mons=s=>(e.query(s,MZONE)||[]).filter(Boolean),own=mons(p),opp=mons(1-p);
  const atk=c=>Math.max(0,Number(c.attack)||0),def=c=>Math.max(0,Number(c.defense)||0);
  const block=own.filter(c=>c.position&5).reduce((m,c)=>Math.max(m,c.position&1?atk(c):def(c)),0);
  const attacker=opp.filter(c=>c.position&1).reduce((m,c)=>Math.max(m,atk(c)),0);
  const hand=(e.query(p,HAND)||[]).filter(Boolean).length;
  return (lp>=start*.75?'H':lp>start*.35?'M':'L')+(attacker>block?'T':'S')+(e.player===p?'m':'o')+(e.phase===BATTLE?'B':'-')
   +(own.length<opp.length?'b':own.length>opp.length?'a':'e')+(hand<=1?'0':hand<=4?'1':'2');
 }catch{return null}
}
export const levels=key=>key?[`f:${key}`,`m:${key.slice(0,4)}`,`c:${key.slice(1,3)}`]:[];
// The counts for this card, kind and situation: the most detailed level with enough observations.
function bucket(e,c,kind,p){
 const code=Number(c?.code),r=code&&e?.humanPriors?.v===2?e.humanPriors.cards?.[code]?.[kind]:null;if(!r)return null;
 for(const k of levels(situation(e,p??c?.controller??e.player)))if(r[k]?.[0]>=MIN)return r[k];
 return null;
}
// For a card the rules have no opinion on: an activation score when humans clearly use it here, else null.
// Chain windows are many and humans pass most of them, so a third taken already marks a card they like to use.
export function humanActivation(e,c,chain){
 const b=bucket(e,c,chain?'chain':'act'),rate=b&&rateOf(b);if(rate==null)return null;
 // Only ever a yes: a null also leads to the CPU's own fallbacks, which a low human rate must not switch off.
 if(rate>=(chain?.34:.5))return Math.round(30+40*Math.min(1,rate));
 return null;
}
// For a card the rules already score: a small push (at most 8 points) by how keen humans are here, positive scores only.
export function humanNudge(e,c,chain,value){
 if(!(value>=0))return value;
 const b=bucket(e,c,chain?'chain':'act'),rate=b&&rateOf(b);if(rate==null)return value;
 return Math.max(0,value+Math.max(-8,Math.min(8,Math.round(16*(rate-(chain?.2:.5))*confOf(b)))));
}
// Attack (true) or Defense (false) Position from human summons of this card in this situation, or null when unsure.
export function humanPosition(e,code,p){
 const b=bucket(e,{code},'pos',p),rate=b&&rateOf(b);if(rate==null)return null;
 return rate>=.7?true:rate<=.3?false:null;
}
// What the CPU took from one card's human data, in words, for Settings > AI learning: one line per situation where
// humans showed a clear habit, at the m level (or c where m has too little), with the thresholds used above.
const LP={H:'high LP',M:'mid LP',L:'low LP'},THREAT={T:'facing a stronger attacker',S:'no stronger attacker'},TURN={m:'own turn',o:"opponent's turn"};
export function situationText(k){
 const [lvl,key]=k.split(':');
 if(lvl==='c')return `${THREAT[key[0]]}, ${TURN[key[1]]}`;
 return `${LP[key[0]]}, ${THREAT[key[1]]}, ${TURN[key[2]]}${key[3]==='B'?', Battle Phase':''}`;
}
export function describePrior(r){
 const out=[];
 const verdict={chain:v=>v>=.34?'chains it':v<.2?'rarely chains it':null,act:v=>v>=.5?'uses it':v<.3?'rarely uses it':null,pos:v=>v>=.7?'summons it in Attack Position':v<=.3?'summons it in Defense Position':null};
 for(const kind of ['act','chain','pos']){
  const b=r?.[kind];if(!b)continue;
  const mids=Object.keys(b).filter(k=>k.startsWith('m:')&&b[k][0]>=MIN);
  const keys=[...mids,...Object.keys(b).filter(k=>k.startsWith('c:')&&b[k][0]>=MIN&&!mids.some(m=>m.slice(3,5)===k.slice(2,4)))];
  for(const k of keys){const v=verdict[kind](rateOf(b[k]));if(v)out.push({n:b[k][0],text:`${situationText(k)}: ${v} (humans ${b[k][1]} of ${b[k][0]})`})}
 }
 return out.sort((a,b)=>b.n-a.n).map(x=>x.text);
}
