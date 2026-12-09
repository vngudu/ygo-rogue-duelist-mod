// CPU-against-CPU duels for the CPU learning tools (tools/train_cpu_selfplay.mjs, tools/cpu_strength_test.mjs): the
// same deck pools as tools/simulate_card_play.mjs (Table One formats, Gauntlet levels, Draft Night cubes), a seeded
// random source, and one duel played to its end or the turn cap.
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
export const readJson=(p,fallback)=>{try{return json(p)}catch{return fallback}};
export const MAX_TURNS=24;
export async function setup(seed0=1){
 const {MobileDuel}=await import(new URL('../android/web/duel.js',import.meta.url));
 const {M,R,I}=await import(new URL('../android/web/engine.js',import.meta.url));
 const learning=await import(new URL('../android/web/cpu-learning.js',import.meta.url));
 learning.installCpuLearning(MobileDuel,{M,R,I});
 const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
 const g=json('data/gauntlet.json'),t1=json('data/table-one.json'),dn=json('data/draft-night.json');
 const cards=new Map([...meta.cards,...meta.tokenCards,...meta.gauntletCards].map(c=>[c.id,c]));
 let x=seed0>>>0||1;const rnd=()=>(x=(Math.imul(x^(x>>>15),2246822507)+0x9e3779b9)>>>0)/4294967296;
 const pick=a=>a[Math.floor(rnd()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const groups=[];
 for(const f of t1.formats)groups.push({mode:'table-one',decks:f.characters});
 const byLevel=new Map();for(const t of g.tables){const l=byLevel.get(t.level)||new Set();t.opponents.forEach(o=>l.add(o));byLevel.set(t.level,l)}
 for(const ids of byLevel.values())groups.push({mode:'gauntlet',decks:[...ids].map(id=>g.decks[id])});
 for(const c of dn.cubes)groups.push({mode:'draft-night',decks:c.opponents});
 const pools=groups.filter(p=>p.decks.length>1);
 const engine=await new MobileDuel([...cards.values()]).init([data,scripts]);
 // A matchup: two different decks of one pool, shuffled once (a strength-test pair replays the same order).
 function matchup(){
  const pool=pick(pools),a=pick(pool.decks);let b=pick(pool.decks);while(b===a)b=pick(pool.decks);
  const holds=bit=>[a,b].some(d=>[...d.main,...d.extra].some(id=>cards.get(id)?.data?.type&bit));
  return {mode:pool.mode,a:{main:shuffle(a.main),extra:[...a.extra]},b:{main:shuffle(b.main),extra:[...b.extra]},
   rules:holds(0x4000000)?'link':holds(0x1000000)?'pendulum':null,seed:1+Math.floor(rnd()*2147483646)};
 }
 // Plays one duel; the winner (0, 1) or -1 at the turn cap or on an error. The CPU learning records are sent (or
 // dropped when recording is off) before it returns.
 function play(mu){
  let winner=-1;
  try{
   let s=engine.start(mu.a.main,mu.b.main,8000,8000,5,mu.seed,mu.a.extra,mu.b.extra,'',5,null,mu.rules);
   for(let i=0;i<20000&&!s.finished&&engine.turn<=MAX_TURNS;i++){if(!engine.pending)break;s=engine.respond(engine.auto())}
   winner=s.finished?Number(s.finished.player):-1;
   if(!s.finished)engine.finishCpuLearning(-1);
  }catch(e){try{engine.finishCpuLearning(-1)}catch{}try{engine.onMessage=undefined}catch{}}
  try{engine.destroy()}catch{}
  return winner;
 }
 return {engine,learning,matchup,play,MobileDuel};
}
export function writeJson(p,value){fs.mkdirSync(root+p.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync(root+p,JSON.stringify(value)+'\n')}
