// AI learning step 4 (user, 2026-12-06): the strength test before learned changes go live. Plays pairs of CPU duels
// on the same matchup (decks, shuffled order, seed): once with the candidate table (data/training/cpu-learning-
// candidate.json) on seat 0 and the current base (data/cpu-learning-base.json) on seat 1, once the other way round, so
// deck and seat luck cancel out. No exploration and no recording. The candidate's score is wins + half the draws
// (turn cap) over all duels; with --promote it becomes the shipped base when it does not lose: score >= 0.5 and at
// least as many wins as losses.
//
// Usage: node tools/cpu_strength_test.mjs [pairs, default 100] [seed, default 7] [--promote]
import {setup,readJson,writeJson} from './cpu_duel_pool.mjs';
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),promote=process.argv.includes('--promote');
const pairs=Number(args[0]||100),seed=Number(args[1]||7);
const CAND='data/training/cpu-learning-candidate.json',BASE='data/cpu-learning-base.json';
const cand=readJson(CAND,null);if(!cand){console.error(`No candidate: run tools/train_cpu_selfplay.mjs first (${CAND}).`);process.exit(1)}
const base=readJson(BASE,{v:1,cards:{}});
const {engine,matchup,play}=await setup(seed);
engine.cpuExplore=false;engine.cpuLearnRecord=false;
const A={v:1,cards:cand.cards||{}},B={v:1,cards:base.cards||{}};
const t={wins:0,losses:0,draws:0},started=Date.now();
for(let n=0;n<pairs;n++){
 const mu=matchup();
 for(const seatOfCand of [0,1]){
  engine.cpuLearnedFor=seatOfCand===0?[A,B]:[B,A];
  const w=play(mu);t[w<0?'draws':w===seatOfCand?'wins':'losses']++;
 }
 if((n+1)%25===0)console.log(`${n+1}/${pairs} pairs · ${t.wins}-${t.losses}-${t.draws} · ${Math.round((Date.now()-started)/1000)}s`);
}
// Only levels with 3+ tries on both arms ship (the rest never reaches the CPU: cpu_learning.py SHOW_MIN).
function trim(cards){const out={};for(const [code,row] of Object.entries(cards)){const r={};for(const [kind,lv] of Object.entries(row)){const k=Object.fromEntries(Object.entries(lv).filter(([,a])=>a[0]>=3&&a[2]>=3));if(Object.keys(k).length)r[kind]=k}if(Object.keys(r).length)out[code]=r}return out}
const games=pairs*2,score=(t.wins+t.draws/2)/games,pass=score>=.5&&t.wins>=t.losses;
console.log(`Candidate against base: ${t.wins} wins, ${t.losses} losses, ${t.draws} draws in ${games} duels, score ${(score*100).toFixed(1)}% · ${pass?'PASS':'FAIL'}`);
if(promote){
 if(pass){
  writeJson(BASE,{v:1,_note:'The CPU experience shipped with the game (cpu_learning.py). Written by tools/cpu_strength_test.mjs --promote.',
   duels:cand.duels||0,test:{pairs,seed,...t,score:Math.round(score*1000)/1000},cards:trim(cand.cards||{})});
  console.log(`Promoted: ${BASE} now holds the candidate (${Object.keys(cand.cards||{}).length} cards).`);
 }else{console.log('Not promoted: the candidate lost against the current base.');process.exitCode=2}
}
