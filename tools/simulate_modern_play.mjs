// Modern play simulation (user, 2026-12-07: "Simulations for modern play"): CPU-against-CPU Gauntlet duels from the
// Synchro era on, each under its table's rule set by date (gauntlet.py rules_for: Master Rules 1-5), two opponents of
// the same table. Per era it counts finished duels, turn-cap duels, script errors and exceptions, and how often the CPU
// really makes the newer summons its deck can make: Synchro, Xyz, Pendulum (with Scales set) and Link, plus Fusion.
// Writes nothing into data/; the report goes to the given output file (default: stdout only).
//
// Usage: node tools/simulate_modern_play.mjs [duels per era, default 40] [seed, default 1] [--out report.json]
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const {MobileDuel,M,R,I,L}=await import(new URL('../android/web/duel.js',import.meta.url));
const args=process.argv.slice(2),outAt=args.indexOf('--out'),out=outAt>=0?args.splice(outAt,2)[1]:null;
const per=Number(args[0]||40),seed0=Number(args[1]||1),MAX_TURNS=24,MAX_STEPS=20000;
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const g=json('data/gauntlet.json');
const cards=new Map([...meta.cards,...meta.tokenCards,...meta.gauntletCards].map(c=>[c.id,c]));
// gauntlet.py RULE_DATES: the first Gauntlet product of each mechanic.
const RULE_DATES=[['2008-08-05','mr1'],['2011-07-12','mr2'],['2014-07-11','mr3'],['2017-07-21','mr4'],['2020-04-01','mr5']];
const rulesFor=date=>RULE_DATES.reduce((r,[d,n])=>String(date||'')>=d?n:r,'goat');
let x=seed0>>>0||1;const rnd=()=>(x=(Math.imul(x^(x>>>15),2246822507)+0x9e3779b9)>>>0)/4294967296;
const pick=a=>a[Math.floor(rnd()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const T={fusion:0x40,synchro:0x2000,xyz:0x800000,pendulum:0x1000000,link:0x4000000};
const typeOf=id=>data[id]?.type||0;
const ERAS=['mr1','mr2','mr3','mr4','mr5'];
const tables=g.tables.filter(t=>t.opponents?.length>1&&ERAS.includes(rulesFor(t.date)));
const engine=await new MobileDuel([...cards.values()]).init([data,scripts]);
const kinds=['fusion','synchro','xyz','pendulum','link'];
const blank=()=>({duels:0,finished:0,capped:0,stuck:0,errorDuels:0,exceptions:0,turns:0,
 can:Object.fromEntries(kinds.map(k=>[k,0])),did:Object.fromEntries(kinds.map(k=>[k,0])),summons:Object.fromEntries(kinds.map(k=>[k,0])),offered:Object.fromEntries(kinds.map(k=>[k,0])),took:Object.fromEntries(kinds.map(k=>[k,0])),passed:{},scales:0});
const eras=Object.fromEntries(ERAS.map(e=>[e,blank()])),problems=[],started=Date.now();
// A Pendulum Monster in a hand that can Pendulum Summon: does the deck have two of them with different Scales?
const canPendulum=d=>new Set(d.main.filter(id=>typeOf(id)&T.pendulum).map(id=>data[id]?.lscale)).size>=2;
for(const era of ERAS){
 const pool=tables.filter(t=>rulesFor(t.date)===era);if(!pool.length)continue;
 for(let n=0;n<per;n++){
  const t=pick(pool),ia=pick(t.opponents);let ib=pick(t.opponents);while(ib===ia)ib=pick(t.opponents);
  const decks=[g.decks[ia],g.decks[ib]],S=eras[era],seed=1+Math.floor(rnd()*2147483646);S.duels++;
  const sides=decks.map(d=>({can:Object.fromEntries(kinds.map(k=>[k,k==='pendulum'?canPendulum(d):[...d.extra,...d.main].some(id=>typeOf(id)&T[k]&&(k==='pendulum'||d.extra.includes(id)))])),did:Object.fromEntries(kinds.map(k=>[k,0])),offered:Object.fromEntries(kinds.map(k=>[k,0])),took:Object.fromEntries(kinds.map(k=>[k,0])),scales:0}));
  let s,steps=0,lastTurn=0,stale=0;
  try{
   s=engine.start(shuffle(decks[0].main),shuffle(decks[1].main),8000,8000,5,seed,[...decks[0].extra],[...decks[1].extra],'',5,null,era);
   let field=[new Map(),new Map()];
   for(;steps<MAX_STEPS&&!s.finished&&engine.turn<=MAX_TURNS;steps++){
    const m=engine.pending;if(!m)break;const r=engine.auto();
    if(m.type===M.SELECT_IDLECMD){
     // Offered: an Extra Deck summon procedure (or a Pendulum Summon) in this Main Phase prompt. Took: the CPU chose it.
     const kindOf=c=>engine.isPendulumSummon(c)?'pendulum':c.location===L.EXTRA?['synchro','xyz','link','fusion'].find(k=>typeOf(c.code)&T[k]):null;
     // A Fusion Spell (Polymerization and the like: a Spell whose name says Fusion or Polymerization) counts as a Fusion offer.
     const fusionSpell=c=>c&&(typeOf(c.code)&2)&&/fusion|polymeri/i.test(engine.name(c.code)||'');
     const offered=new Set(m.special_summons.map(kindOf).filter(Boolean));if(m.activates.some(fusionSpell))offered.add('fusion');
     const chosen=r.action===I.SELECT_SPECIAL_SUMMON?kindOf(m.special_summons[r.index]):r.action===I.SELECT_ACTIVATE&&fusionSpell(m.activates[r.index])?'fusion':null;
     for(const k of offered){sides[m.player].offered[k]++;if(k===chosen)sides[m.player].took[k]++;else S.passed[k]=(S.passed[k]||[]).length<8?[...(S.passed[k]||[]),{table:t.id,deck:[ia,ib][m.player],turn:engine.turn,chose:r.action===I.SELECT_SPECIAL_SUMMON?engine.name(m.special_summons[r.index].code):r.action===I.SELECT_ACTIVATE?'activate '+engine.name(m.activates[r.index].code):['summon','sp','repos','mset','sset','activate','bp','ep','shuffle'][r.action]??r.action,offered:(k==='fusion'?m.activates.filter(fusionSpell):m.special_summons.filter(c=>kindOf(c)===k)).map(c=>engine.name(c.code)).slice(0,3)}]:S.passed[k]}
     if(r.action===I.SELECT_SPECIAL_SUMMON&&engine.isPendulumSummon(m.special_summons[r.index]))sides[m.player].did.pendulum++;
     if(r.action===I.SELECT_ACTIVATE){const c=m.activates[r.index];if(c&&c.location===L.HAND&&typeOf(c.code)&T.pendulum&&Number(c.description)===1160)sides[m.player].scales++}
    }
    s=engine.respond(r);
    // New Extra Deck monsters on the field: a Fusion, Synchro, Xyz or Link Summon (or another way out of the Extra Deck).
    for(const p of [0,1]){const now=new Map();engine.query(p,L.MZONE).forEach((c,i)=>{if(c)now.set(i,c.code)});
     for(const [i,code] of now)if(field[p].get(i)!==code)for(const k of ['fusion','synchro','xyz','link'])if(typeOf(code)&T[k])sides[p].did[k]++;
     field[p]=now}
    if(engine.turn===lastTurn){if(++stale>4000)break}else{lastTurn=engine.turn;stale=0}
   }
   S.turns+=engine.turn;
   if(s.finished)S.finished++;else if(engine.turn>MAX_TURNS)S.capped++;else{S.stuck++;problems.push({era,table:t.id,decks:[ia,ib],seed,kind:'stuck',turn:engine.turn,steps,pending:engine.pending?.type,log:engine.logs.slice(0,6)})}
   if(engine.errors.length){S.errorDuels++;problems.push({era,table:t.id,decks:[ia,ib],seed,kind:'script error',errors:[...new Set(engine.errors)].slice(0,4)})}
  }catch(e){S.exceptions++;problems.push({era,table:t.id,decks:[ia,ib],seed,kind:'exception',error:String(e?.stack||e).slice(0,600)})}
  try{engine.destroy()}catch{}
  for(const side of sides){for(const k of kinds){S.offered[k]+=side.offered[k];S.took[k]+=side.took[k];if(side.can[k]){S.can[k]++;if(side.did[k])S.did[k]++;S.summons[k]+=side.did[k]}}S.scales+=side.scales}
 }
 const S=eras[era];console.log(`${era}: ${S.duels} duels · ${S.finished} finished, ${S.capped} at turn ${MAX_TURNS}, ${S.stuck} stuck, ${S.errorDuels} with script errors, ${S.exceptions} exceptions · avg ${(S.turns/S.duels).toFixed(1)} turns · ${Math.round((Date.now()-started)/1000)}s`);
 for(const k of kinds)if(S.can[k])console.log(`   ${k.padEnd(8)} decks able ${String(S.can[k]).padStart(3)} · used it ${String(S.did[k]).padStart(3)} (${Math.round(S.did[k]/S.can[k]*100)}%) · ${S.summons[k]} summons${k==='pendulum'?` · ${S.scales} Scales set`:''} · offered in ${S.offered[k]} Main Phase prompts, taken ${S.took[k]}`);
}
const kindsOf=Object.groupBy?Object.groupBy(problems,p=>p.kind):{};
console.log(`problems: ${problems.length}`,Object.fromEntries(Object.entries(kindsOf).map(([k,v])=>[k,v.length])));
if(out)fs.writeFileSync(out,JSON.stringify({seed:seed0,per,maxTurns:MAX_TURNS,eras,problems},null,1));
