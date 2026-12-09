// Card Quiz (user, 2026-12-08: "add a quiz minigame. you get to choose a tcg era: DM - Vrains or all. You can also choose
// (multiple choice) the type of question you will get. Then you show a random card art. There are 3 choices to one
// specific parameter of the card ... You will count highscore and you will provide statistics per era/parameter").
// The cards come from tools/build_quiz.py (assets/personal/quiz/cards.json, the offline YGOPRODeck data). A run goes
// on until the third wrong answer; its score is the number of right answers. The best score per era and the right /
// asked count per era and question type are kept in settings.quiz (storage.py quiz_progress). mobile.js owns the page
// (screen 'quiz'), the clicks (data-do="quiz-…") and saving.
const FILE='assets/personal/quiz/cards.json';
export const LIVES=3;
let cache=null;
export async function loadQuiz(){
 if(cache)return cache;
 const r=await fetch(FILE);if(!r.ok)throw Error('The Card Quiz is not part of this version.');
 cache=await r.json();return cache;
}

// The eras to choose from: key, label, years. 'all' also holds the few cards after VRAINS.
export const ERAS=[['DM','Duel Monsters','2002–2006'],['GX','GX','2006–2009'],["5D's","5D's",'2009–2012'],['ZEXAL','ZEXAL','2012–2015'],['ARC-V','ARC-V','2015–2018'],['VRAINS','VRAINS','2018–2020'],['all','All eras','2002–today']];
const SPELLS=['Normal','Quick-Play','Continuous','Equip','Field','Ritual'],TRAPS=['Normal','Continuous','Counter'];
const ATTRIBUTES=['DARK','LIGHT','EARTH','WATER','FIRE','WIND'];
const CARD_TYPES=['Normal Monster','Effect Monster','Fusion Monster','Ritual Monster','Synchro Monster','Xyz Monster','Pendulum Monster','Link Monster','Spell Card','Trap Card'];

// Question types: key, group, label, the question, which cards it can ask about, the card's answer, whether the card's
// name is shown with its art (not when the name is the answer or gives it away), and 'long' for text answers.
export const TYPES=[
 {key:'name',group:'The card',label:'Name',ask:'What is this card called?',has:c=>true,val:c=>c.n,hideName:true},
 {key:'effect',group:'The card',label:'Effect text',ask:'Which effect does this card have?',has:c=>!!c.x,val:c=>c.x,long:true},
 {key:'flavor',group:'The card',label:'Flavor text',ask:'Which flavor text belongs to this Normal Monster?',has:c=>!!c.f,val:c=>c.f,long:true},
 {key:'archetype',group:'The card',label:'Archetype',ask:'Which archetype does this card belong to?',has:c=>!!c.ar,val:c=>c.ar,hideName:true},
 {key:'atk',group:'Stats',label:'ATK',ask:'What is this monster\'s ATK?',has:c=>Number.isFinite(c.atk)&&c.atk>=0,val:c=>c.atk},
 {key:'def',group:'Stats',label:'DEF',ask:'What is this monster\'s DEF?',has:c=>Number.isFinite(c.def)&&c.def>=0,val:c=>c.def},
 {key:'level',group:'Stats',label:'Level / Rank / Link',ask:'What is this monster\'s Level, Rank or Link Rating?',has:c=>!!c.l,val:c=>c.l},
 {key:'scale',group:'Stats',label:'Pendulum Scale',ask:'What is this card\'s Pendulum Scale?',has:c=>Number.isFinite(c.sc),val:c=>c.sc},
 {key:'type',group:'Category',label:'Card type',ask:'What kind of card is this?',has:c=>!!c.t,val:c=>c.t},
 {key:'kind',group:'Category',label:'Spell/Trap kind',ask:c=>`What kind of ${c.t==='Trap Card'?'Trap':'Spell'} Card is this?`,has:c=>!!c.k,val:c=>c.k},
 {key:'attribute',group:'Category',label:'Attribute',ask:'What is this monster\'s Attribute?',has:c=>!!c.a,val:c=>c.a},
 {key:'race',group:'Category',label:'Monster Type',ask:'What is this monster\'s Type?',has:c=>!!c.m,val:c=>c.m},
 {key:'beta',group:'Release',label:'Beta name',ask:'What was this card first called (its beta name)?',has:c=>!!c.b,val:c=>c.b},
 {key:'year',group:'Release',label:'TCG release year',ask:'In which year was this card first released in the TCG?',has:c=>!!c.y,val:c=>c.y},
 {key:'set',group:'Release',label:'First set',ask:'In which product did this card debut in the TCG?',has:c=>Number.isInteger(c.s),val:(c,d)=>d.sets[c.s].n},
 {key:'rarity',group:'Release',label:'Highest rarity',ask:'What is the highest rarity this card was printed in (TCG)?',has:c=>Number.isInteger(c.r),val:(c,d)=>d.rarities[c.r]},
];
export const typeByKey=k=>TYPES.find(t=>t.key===k);
export const eraCards=(d,era)=>{if(era==='all')return d.cards;const i=d.eras.indexOf(era);return d.cards.filter(c=>c.e===i)};

const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Two wrong answers, different from the right one and from each other: first from `pool` (values other cards really
// have), else from `extra` (made-up but plausible), in its order: closest first.
function wrong(right,pool,extra=[]){
 const out=[],seen=new Set([String(right)]);
 for(const list of [shuffle(pool),extra])for(const v of list){if(out.length>=2)break;if(v==null||v===''||seen.has(String(v)))continue;seen.add(String(v));out.push(v)}
 return out;
}
const near=(v,steps,lo,hi)=>steps.flatMap(s=>[v+s,v-s]).filter(x=>x>=lo&&x<=hi);

function distractors(type,c,d,pool){
 const v=type.val(c,d),others=(f,max=400)=>shuffle(pool).slice(0,max).filter(o=>o!==c&&f(o));
 switch(type.key){
  case 'name':{const same=others(o=>o.t===c.t);return wrong(v,same.map(o=>o.n),others(()=>true).map(o=>o.n))}
  case 'effect':{const same=others(o=>o.x&&o.t===c.t);return wrong(v,same.map(o=>o.x),others(o=>o.x).map(o=>o.x))}
  case 'flavor':return wrong(v,others(o=>o.f).map(o=>o.f),shuffle(d.cards.filter(o=>o.f&&o!==c)).slice(0,30).map(o=>o.f));
  case 'archetype':return wrong(v,others(o=>o.ar&&o.t===c.t).map(o=>o.ar),others(o=>o.ar).map(o=>o.ar).concat(shuffle(d.cards.filter(o=>o.ar)).slice(0,60).map(o=>o.ar)));
  case 'atk':case 'def':{const k=type.key,same=others(o=>o.l===c.l&&Number.isFinite(o[k])&&o[k]>=0&&Math.abs(o[k]-v)<=1000&&Math.abs(o[k]-v)>=100,600).map(o=>o[k]);return wrong(v,same,shuffle(near(v,[100,200,300],0,5000)).concat(shuffle(near(v,[400,500,600,800],0,5000))))}
  case 'level':{const [w,n]=c.l.startsWith('Link-')?['Link-',+c.l.slice(5)]:[c.l.split(' ')[0]+' ',+c.l.split(' ')[1]];const [lo,hi]=w==='Link-'?[1,6]:w==='Rank '?[1,13]:[1,12];return wrong(v,[],shuffle(near(n,[1,2],lo,hi)).concat(near(n,[3,4],lo,hi)).map(x=>w+x))}
  case 'scale':return wrong(v,[],shuffle(near(v,[1,2,3],0,13)).concat(near(v,[4,5,6,7],0,13)));
  case 'type':{const monster=!['Spell Card','Trap Card'].includes(v);return wrong(v,[],shuffle(CARD_TYPES.filter(t=>monster||Math.random()<.6)))}
  case 'kind':return wrong(v,[],shuffle(c.t==='Trap Card'?TRAPS:SPELLS));
  case 'attribute':return wrong(v,[],shuffle(ATTRIBUTES));
  case 'race':return wrong(v,others(o=>o.m).map(o=>o.m),shuffle(d.cards.filter(o=>o.m)).slice(0,60).map(o=>o.m));
  case 'beta':return wrong(v,others(o=>o.b).map(o=>o.b),shuffle(d.cards.filter(o=>o.b&&o!==c)).map(o=>o.b));
  case 'year':{const ys=pool.map(o=>o.y),lo=Math.max(2002,Math.min(...ys)),hi=Math.max(...ys);return wrong(v,[],shuffle(near(v,[1,2],lo,hi)).concat(shuffle(near(v,[1,2,3,4],2002,2026))))}
  case 'set':{const at=Date.parse(d.sets[c.s].d),close=[...new Set(pool.map(o=>o.s))].filter(i=>i!==c.s&&Math.abs(Date.parse(d.sets[i].d)-at)<=548*864e5);return wrong(v,close.map(i=>d.sets[i].n),shuffle(d.sets.filter(s=>Math.abs(Date.parse(s.d)-at)<=1100*864e5)).map(s=>s.n))}
  case 'rarity':return wrong(v,[],shuffle(d.rarities.filter((r,i)=>Math.abs(i-c.r)<=2)).concat(shuffle(d.rarities)));
 }
 return [];
}

// A new question: a question type from the chosen ones, then a card of the era it can ask about (not one of the last
// few cards), with the right answer and two wrong ones in random order. Null when nothing can be asked.
export function makeQuestion(d,era,keys,recent=[]){
 const pool=eraCards(d,era),types=shuffle(keys.map(typeByKey).filter(Boolean));
 for(const type of types){
  const fits=pool.filter(c=>type.has(c)&&!recent.includes(c.i));if(!fits.length)continue;
  for(let tries=0;tries<6;tries++){
   const c=pick(fits),right=type.val(c,d),bad=distractors(type,c,d,pool);if(bad.length<2)continue;
   const choices=shuffle([right,...bad]);
   return {card:c,type:type.key,ask:typeof type.ask==='function'?type.ask(c):type.ask,choices,answer:choices.indexOf(right),picked:null};
  }
 }
 return null;
}
// How many cards of the era each question type can ask about.
export const typeCounts=(d,era)=>{const pool=eraCards(d,era);return Object.fromEntries(TYPES.map(t=>[t.key,pool.filter(t.has).length]))};

// ---- Markup ----
const fmt=(v,key)=>typeof v==='number'&&(key==='atk'||key==='def')?v.toLocaleString('en-US'):String(v);
const pct=(r,t)=>t?Math.round(100*r/t)+'%':'–';
// The card's art cut from the full card image (the name, stats and text stay hidden). Pendulum frames have a wider art box.
export function artMarkup(c,esc){return `<div class="qz-art${c.p?' pend':''}" role="img" aria-label="Card art" style="background-image:url('assets/cards/${c.i}.jpg')"></div>`}

// The question types fold away behind a button (user, 2026-12-08); the open state survives re-renders.
let typesOpen=false;export function setTypesOpen(v){typesOpen=!!v}
export function setupMarkup(d,prefs,progress,{esc}){
 const counts=typeCounts(d,prefs.era),chosen=new Set(prefs.types);
 const eras=ERAS.map(([k,l,y])=>`<button type="button" class="qz-era${prefs.era===k?' on':''}" data-do="quiz-era" data-era="${esc(k)}" aria-pressed="${prefs.era===k}"><b>${esc(l)}</b><small>${y} · ${eraCards(d,k).length.toLocaleString('en-US')} cards</small><small class="qz-best">Best ${progress.best?.[k]||0}</small></button>`).join('');
 const groups=[...new Set(TYPES.map(t=>t.group))].map(g=>`<fieldset class="qz-group"><legend>${esc(g)}</legend>${TYPES.filter(t=>t.group===g).map(t=>`<label class="qz-type${counts[t.key]?'':' off'}"><input type="checkbox" data-quiz-type="${t.key}"${chosen.has(t.key)?' checked':''}${counts[t.key]?'':' disabled'}><span>${esc(t.label)}</span><small>${counts[t.key].toLocaleString('en-US')}</small></label>`).join('')}</fieldset>`).join('');
 const ready=prefs.types.some(k=>counts[k]),usable=TYPES.filter(t=>counts[t.key]),on=usable.filter(t=>chosen.has(t.key)).length;
 return `<div class="scroll quiz"><p class="qz-lead">Guess from the card art. Three answers, one is right. The run ends at the ${LIVES}rd wrong answer.</p>
 <h3 class="qz-h">Era</h3><div class="qz-eras">${eras}</div>
 <details class="qz-types"${typesOpen?' open':''}><summary><b>Question types</b><span>${on===usable.length?'All':on} of ${usable.length} chosen</span></summary>
 <div class="qz-h"><span class="qz-all"><button type="button" class="text-button" data-do="quiz-types-all">All</button> · <button type="button" class="text-button" data-do="quiz-types-none">None</button></span></div><div class="qz-groups">${groups}</div></details>
 <div class="qz-actions mode-float"><button type="button" data-do="quiz-stats">Statistics</button><button type="button" class="primary" data-do="quiz-start"${ready?'':' disabled'}>Start quiz</button></div></div>`;
}

export function questionMarkup(d,q,run,{esc}){
 const type=typeByKey(q.type),c=q.card,done=q.picked!=null,long=type.long;
 const hearts=Array.from({length:LIVES},(_,i)=>`<span class="qz-life${i<LIVES-run.wrong?'':' lost'}" aria-hidden="true">♥</span>`).join('');
 const choice=(v,i)=>{const state=done?(i===q.answer?' right':i===q.picked?' wrong':' dim'):'';return `<button type="button" class="qz-choice${long?' long':''}${state}" data-do="quiz-answer" data-index="${i}"${done?' disabled':''}>${esc(fmt(v,q.type))}</button>`};
 const era=ERAS.find(e=>e[0]===run.era)?.[1]||run.era;
 const reveal=done?`<div class="qz-result ${q.picked===q.answer?'ok':'bad'}"><b>${q.picked===q.answer?'Right!':'Wrong.'}</b> ${esc(c.n)} · ${esc(d.sets[c.s].n)} (${c.y})</div><div class="qz-next">${run.wrong>=LIVES?`<button type="button" class="primary" data-do="quiz-end">See result</button>`:`<button type="button" class="primary" data-do="quiz-next">Next card</button>`}<button type="button" data-inspect="${c.i}">Show card</button><p class="qz-swipe">Swipe left for ${run.wrong>=LIVES?'the result':'the next card'}</p></div>`:'';
 return `<div class="scroll quiz quiz-play"><div class="qz-bar"><span>${esc(era)}</span><span class="qz-lives" aria-label="${LIVES-run.wrong} lives left">${hearts}</span><b class="qz-score">${run.score}</b><span class="qz-streak">${run.streak>1?run.streak+' in a row':''}</span></div>
 <div class="qz-card">${done?`<img class="qz-full" src="assets/cards/${c.i}.jpg" alt="${esc(c.n)}">`:artMarkup(c,esc)}<div class="qz-q"><small>${esc(type.label)}</small>${type.hideName||done?'':`<b class="qz-name">${esc(c.n)}</b>`}<p>${esc(q.ask)}</p></div></div>
 <div class="qz-choices${long?' long':''}">${q.choices.map(choice).join('')}</div>${reveal}</div>`;
}

export function resultMarkup(run,best,{esc}){
 const era=ERAS.find(e=>e[0]===run.era)?.[1]||run.era,rows=Object.entries(run.byType).map(([k,[r,t]])=>`<tr><td>${esc(typeByKey(k)?.label||k)}</td><td>${r} / ${t}</td></tr>`).join('');
 return `<div class="qz-end"><p class="qz-final">${run.score}</p><p>${esc(era)}${run.newBest?' · <b>New highscore!</b>':` · Best ${best}`}</p><p>Longest streak ${run.bestStreak}</p>${rows?`<table class="qz-table"><tbody>${rows}</tbody></table>`:''}<div class="qz-actions"><button type="button" class="primary" data-do="quiz-start">Play again</button><button type="button" data-do="quiz-setup">Change settings</button></div></div>`;
}

export function statsMarkup(progress,{esc}){
 const st=progress.stats||{},eras=ERAS.map(e=>e[0]);
 const total=(e,k)=>st[e]?.[k]||[0,0],sumEra=e=>TYPES.reduce((a,t)=>{const [r,n]=total(e,t.key);return [a[0]+r,a[1]+n]},[0,0]),sumType=k=>eras.reduce((a,e)=>{const [r,n]=total(e,k);return [a[0]+r,a[1]+n]},[0,0]);
 const cell=([r,n])=>`<td title="${r} / ${n}">${n?`${pct(r,n)}<small>${r}/${n}</small>`:'–'}</td>`;
 const head=`<tr><th></th>${ERAS.map(([,l])=>`<th>${esc(l)}</th>`).join('')}<th>Total</th></tr>`;
 const best=`<tr class="qz-bestrow"><th>Highscore</th>${eras.map(e=>`<td><b>${progress.best?.[e]||0}</b></td>`).join('')}<td></td></tr>`;
 const rows=TYPES.map(t=>`<tr><th>${esc(t.label)}</th>${eras.map(e=>cell(total(e,t.key))).join('')}${cell(sumType(t.key))}</tr>`).join('');
 const all=eras.reduce((a,e)=>{const [r,n]=sumEra(e);return [a[0]+r,a[1]+n]},[0,0]);
 const foot=`<tr class="qz-sum"><th>All questions</th>${eras.map(e=>cell(sumEra(e))).join('')}${cell(all)}</tr>`;
 return `<div class="qz-stats"><p>${all[1]?`${all[0].toLocaleString('en-US')} of ${all[1].toLocaleString('en-US')} answers right (${pct(...all)}) · ${progress.runs||0} runs`:'No answers yet.'}</p><div class="qz-tablewrap"><table class="qz-table qz-grid"><thead>${head}</thead><tbody>${best}${rows}${foot}</tbody></table></div><div class="qz-actions"><button type="button" data-do="quiz-stats-reset">Reset statistics</button></div></div>`;
}
