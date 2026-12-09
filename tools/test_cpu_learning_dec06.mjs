// AI learning steps 1-2 (user, 2026-12-06), the CPU side (android/web/cpu-learning.js): how the learned table changes
// a decision (yes, held back, nudge, never a rule's -1, position), exploration limits, following a human route, and a
// real CPU duel sending judged records through the sink.
import assert from 'node:assert/strict';
const L=await import(new URL('../android/web/cpu-learning.js',import.meta.url));
// A quiet board: situation HSm-e0 for player 0 (high LP, no threat, own turn, Main Phase, even board, 0-1 cards).
const engine=(cards,extra={})=>({lp:[8000,8000],startLPs:[8000,8000],query:()=>[],player:0,phase:4,turn:3,cpuLearned:{v:1,cards},...extra});
const arm=a=>({'c:Sm':a});
const e=engine({1:{act:arm([8,6,8,-4])},2:{act:arm([12,-6,12,4])},3:{act:arm([2,2,2,-2])},4:{pos:arm([8,6,8,-4])},5:{pos:arm([8,-6,8,4])},6:{chain:arm([8,0,8,0])}});
const c=code=>({code,controller:0});
// Yes paid off: a score between 30 and 75.
const v=L.cpuActivation(e,c(1),false);assert.ok(v>=30&&v<=75,String(v));
// Yes clearly did worse with 10+ tries each: held back.
assert.equal(L.cpuActivation(e,c(2),false),-1);
// Too few tries, no difference, unknown card: no change.
assert.equal(L.cpuActivation(e,c(3),false),null);
assert.equal(L.cpuActivation(e,c(6),true),null);
assert.equal(L.cpuActivation(e,c(99),false),null);
// Another situation (opponent's turn) has no data.
assert.equal(L.cpuActivation({...e,player:1},c(1),false),null);
// Nudges: at most 8, never below 0, a -1 stays.
const up=L.cpuNudge(e,c(1),false,50),down=L.cpuNudge(e,c(2),false,3);
assert.ok(up>50&&up<=58,String(up));assert.ok(down>=0&&down<3,String(down));
assert.equal(L.cpuNudge(e,c(1),false,-1),-1);
// Positions.
assert.equal(L.cpuPosition(e,4,0),true);assert.equal(L.cpuPosition(e,5,0),false);assert.equal(L.cpuPosition(e,1,0),null);
// Per seat (strength test): seat 1 has no table.
const split={...e,cpuLearnedFor:[e.cpuLearned,null]};
assert.ok(L.cpuActivation(split,c(1),false)>0);assert.equal(L.cpuActivation(split,{code:1,controller:1},false),null);
// No table, no change.
assert.equal(L.cpuActivation(engine(null,{cpuLearned:null}),c(1),false),null);
// Exploration: off by default; on, at most 3 cards a duel per seat, the same answer for the same card and turn.
assert.equal(L.cpuActivation(engine({}),c(1234),false),null);
const x=engine({},{cpuExplore:true,cpuSeed:5});let tried=0;
for(let code=1000;code<1200;code++){const a=L.cpuActivation(x,c(code),false);if(a===35){tried++;assert.equal(L.cpuActivation(x,c(code),false),35)}}
assert.equal(tried,3);
// addRecords counts each level.
const t=L.addRecords({},[[7,1,'HSm-e0',1,.5],[7,1,'HSm-e0',0,-.25],[7,9,'HSm-e0',1,1]]);
assert.deepEqual(t[7].act,{'f:HSm-e0':[1,.5,1,-.25],'m:HSm-':[1,.5,1,-.25],'c:Sm':[1,.5,1,-.25]});
// describeCpuCard.
assert.match(L.describeCpuCard({act:{'m:HSm-':[8,6,8,-4]}})[0],/own turn: using it pays off/);
// Step 2: a human route is started when its first step is open and a later card is held, then followed step by step.
const I={SELECT_SUMMON:0,SELECT_SPECIAL_SUMMON:1,SELECT_ACTIVATE:5};
const held=[{code:20}];
const r=engine({},{humanPriors:{routes:[{key:'s:10>a:20',steps:[['s',10],['a',20]],n:3}]},query:(p,l)=>l===2?held:[]});
const m1={summons:[{code:9},{code:10}],special_summons:[],activates:[]};
assert.deepEqual(L.learnedRoute(r,m1,0,()=>true,I),{action:0,index:1});
r.cpuRoute.at=1;  // the summon happened (trackRoute)
const m2={summons:[],special_summons:[],activates:[{code:20}]};
assert.deepEqual(L.learnedRoute(r,m2,0,()=>true,I),{action:5,index:0});
// A vetoed step drops the route; it is not started again that turn.
const v2=engine({},{humanPriors:r.humanPriors,query:(p,l)=>l===2?held:[]});
assert.equal(L.learnedRoute(v2,m1,0,(k)=>k!=='s',I),null);
assert.equal(L.learnedRoute({...v2,cpuRoutesOff:true},m1,0,()=>true,I),null);
// No later card held: not started.
assert.equal(L.learnedRoute(engine({},{humanPriors:r.humanPriors}),m1,0,()=>true,I),null);

// A real CPU duel: both seats learn; the sink gets judged records with rewards in -1..1.
const {setup}=await import(new URL('./cpu_duel_pool.mjs',import.meta.url));
const pool=await setup(3);let got=null;
pool.learning.setCpuLearningSink(d=>{got=d});
pool.engine.cpuLearned={v:1,cards:{}};
pool.play(pool.matchup());
assert.ok(got&&got.recs.length>10,'records sent');
for(const [code,k,sit,yes,reward] of got.recs){assert.ok(code>0&&[0,1,2].includes(k)&&/^[HML][TS][mo][B-][bea][012]$/.test(sit)&&(yes===0||yes===1)&&reward>=-1&&reward<=1)}
// Recording off: nothing sent.
got=null;pool.engine.cpuLearnRecord=false;pool.play(pool.matchup());assert.equal(got,null);
console.log(`PASS cpu learning dec06 (js): table decisions, exploration, routes, a real duel sent judged records`);
