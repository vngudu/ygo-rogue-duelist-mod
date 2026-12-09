// Card play tracking (android/web/card-tracker.js, 2026-11-29): a CPU duel's draws, dead draws, closers, winning hand
// and bricks come out consistent, the tracker does not change the duel, and it detaches from the engine at the end.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel}=await import('./web/duel.js');
const {trackCards,addToTotals}=await import('./web/card-tracker.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json'),t1=json('data/table-one.json');
const e=await new MobileDuel([...meta.cards,...meta.tokenCards,...meta.gauntletCards]).init([data,scripts]);
const f=t1.formats[0],a=f.characters[3],b=f.characters[9];
let x=7;const shuffle=l=>{l=[...l];for(let i=l.length-1;i>0;i--){x=(x*1103515245+12345)>>>0;const j=x%(i+1);[l[i],l[j]]=[l[j],l[i]]}return l};
const A=shuffle(a.main),B=shuffle(b.main);
const play=track=>{const t=track?trackCards(e):null;let s=e.start(A,B,8000,8000,5,9,[...a.extra],[...b.extra],'',5);const log=[];
 for(let i=0;i<20000&&!s.finished&&e.turn<=24;i++){if(!e.pending)break;const r=e.auto();log.push(JSON.stringify(r));s=e.respond(r)}
 const winner=s.finished?s.finished.player:-1,result=t?.finish(winner,[a.main,b.main]);const own=e.onMessage;e.destroy();return {winner,log,result,own}};
const plain=play(false),tracked=play(true);
let checks=0;
assert.deepEqual(tracked.log,plain.log,'tracking does not change the duel');checks++;
assert.equal(tracked.own,plain.own,'the tracker detaches at the end (the engine has its own handler back)');checks++;
const r=tracked.result,w=tracked.winner;
console.log('turns',r.turns,'winner',w,r.sides.map(s=>({draws:s.draws.length,dead:s.dead.length,closers:s.closers.length,hand:s.hand.length,bricks:s.bricks.length})));
for(const [p,s] of r.sides.entries()){
 assert(s.draws.length>=5,'the opening hand counts as draws');
 const count=l=>l.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{});const d=count(s.draws);
 for(const [c,n] of Object.entries(count(s.dead)))assert(n<=d[c],'dead draws are draws');
 if(p!==w){assert.equal(s.closers.length,0);assert.equal(s.hand.length,0)}
 if(p!==1-w&&w>=0)assert.equal(s.bricks.length,0,'only the loser has bricks');
}checks+=4;
assert(w<0||r.sides[w].closers.length>0,'the winner has closers');checks++;
const totals=addToTotals({},r);
assert.equal(totals.duels,1);assert(Object.values(totals.cards).every(c=>c.apps>=0&&c.wins<=c.apps));checks++;
console.log(`PASS card play tracking (${checks} checks)`);
