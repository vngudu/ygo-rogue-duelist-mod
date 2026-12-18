// Duel Puzzles screens (user, 2026-12-08: "Implement duel puzzles", then "I would prefer, if you copy the puzzles from
// duelist world"): the list (TCG Expansion › Duel Puzzles) and a puzzle's briefing. The puzzles are Project Ignis'
// canon collection as Duelist World ships it, imported as personal assets (tools/import_duelist_world_puzzles.py,
// assets/personal/puzzles): each one is its own EDOPro puzzle script, which the engine loads as EDOPro does
// (engine.js start, rules.puzzle). mobile.js owns the page (screen 'puzzles'), the clicks (data-do="puzzle-…") and the
// duel (startPuzzle, on the Free Duel path). Solved puzzles are kept in settings.puzzles.solved (storage.py).
const DIR='assets/personal/puzzles/';
let cache=null;
const groupRank=g=>g==='Tutorials'?0:g==='Duel Links'?2:1;
export async function loadPuzzles(){
 if(cache)return cache;
 const r=await fetch(DIR+'index.json');if(!r.ok)throw Error('Duel Puzzles are not part of this version.');
 // Tutorials first and Duel Links last (user, 2026-12-08); the rest keep the collection's order (a stable sort).
 cache=((await r.json()).puzzles||[]).map((p,i)=>[p,i]).sort((a,b)=>groupRank(a[0].group)-groupRank(b[0].group)||a[1]-b[1]).map(([p])=>p);return cache;
}
export const puzzleById=id=>(cache||[]).find(p=>p.id===id)||null;
export async function puzzleScript(p){const r=await fetch(DIR+p.script);if(!r.ok)throw Error('The puzzle could not be loaded.');return r.text()}
// The next unsolved puzzle after this one (the collection's order), else the next one.
export function nextPuzzle(id,solved){
 const list=cache||[],i=list.findIndex(p=>p.id===id);
 return list.slice(i+1).find(p=>!solved.has(p.id))||list.find(p=>p.id!==id&&!solved.has(p.id))||null;
}

const RULES=p=>p.rules?.rush?'Rush Duel':p.rules?.speed?'Speed Duel':({mr1:'Master Rule 1',mr2:'Master Rule 2',mr3:'Master Rule 3',mr4:'Master Rule 4',mr5:'Master Rule 5'})[p.rules?.zones]||'';
const groupsOf=list=>{const out=new Map();for(const p of list){const g=out.get(p.group)||new Map();out.set(p.group,g);const f=g.get(p.folder||'')||[];g.set(p.folder||'',f);f.push(p)}return out};

// A puzzle's own texts (title, intro, goal) come from its file and have no translations; the page translator leaves
// them as written (2026-12-18: a general pattern "Activate {0}" turned a Pendulum tutorial's goal into "... aktivieren").
const own=(text,esc)=>`<span data-no-i18n>${esc(text)}</span>`;
export function puzzleListMarkup(puzzles,solved,{esc,open}){
 const done=puzzles.filter(p=>solved.has(p.id)).length;
 const row=p=>`<button type="button" class="pz-row${solved.has(p.id)?' solved':''}" data-do="puzzle-open" data-id="${esc(p.id)}"><span class="pz-mark" aria-hidden="true">${solved.has(p.id)?'✓':'?'}</span><span class="pz-text"><b>${esc(p.title)}</b><small>${p.objective?own(p.objective,esc):esc('Win this turn.')} · ${p.lp[0]} vs ${p.lp[1]} LP</small></span><span class="pz-rule">${esc(RULES(p))}</span></button>`;
 const groups=[...groupsOf(puzzles)].map(([group,folders])=>{
  const all=[...folders.values()].flat(),n=all.filter(p=>solved.has(p.id)).length;
  const body=[...folders].map(([folder,list])=>folder?`<h4 class="pz-folder">${esc(folder)} <small>${list.filter(p=>solved.has(p.id)).length} / ${list.length}</small></h4><div class="pz-rows">${list.map(row).join('')}</div>`:`<div class="pz-rows">${list.map(row).join('')}</div>`).join('');
  return `<details class="pz-group" data-group="${esc(group)}"${open.has(group)?' open':''}><summary><b>${esc(group)}</b> <small>${n} / ${all.length} solved</small></summary>${body}</details>`;
 }).join('');
 // The main button (user, 2026-12-09: easy to reach main buttons): the first unsolved puzzle, floating at the bottom.
 const next=puzzles.find(p=>!solved.has(p.id));
 const float=next?`<div class="mode-float"><button type="button" class="primary" data-do="puzzle-open" data-id="${esc(next.id)}">Next puzzle: ${esc(next.title)}</button></div>`:'';
 return `<div class="scroll puzzles"><p class="pz-lead">Win from a set position, most of them in one turn. <b class="pz-count">${done} / ${puzzles.length} solved</b></p>${groups}${float}</div>`;
}

// The cards of one side, by zone, as small card images that open the card's details.
function sideMarkup(side,lp,{image,name,esc},label){
 const zones=[['hand','Hand'],['monsters','Monsters'],['spells','Spells & Traps'],['grave','Graveyard'],['banished','Banished'],['extra','Extra Deck']];
 const card=c=>{const id=Number(c.id),pos=c.pos==='def'?' pz-def':c.pos==='set'?' pz-set':'';return `<button type="button" class="pz-card${pos}" data-inspect="${id}" title="${esc(name(id))}"><img src="${image(id)}" alt="${esc(name(id))}" loading="lazy"></button>`};
 const rows=zones.filter(([k])=>(side[k]||[]).length).map(([k,l])=>`<div class="pz-zone"><span>${l}</span><div>${side[k].map(card).join('')}</div></div>`).join('');
 const deck=(side.deck||[]).length?`<div class="pz-zone"><span>Deck</span><div class="pz-deck">${side.deck.length} card${side.deck.length===1?'':'s'}</div></div>`:'';
 return `<div class="pz-side"><h4>${label} <small>${lp} LP</small></h4>${rows+deck||'<p class="pz-empty">No cards.</p>'}</div>`;
}

export function puzzleBriefMarkup(p,{image,name,esc,solved}){
 const known=(p.cards?.opponent?.spells||[]).length||(p.cards?.opponent?.monsters||[]).some(c=>c.pos==='set')?'<p class="pz-note">The opponent\'s face-down cards are shown here. In the duel they stay face-down.</p>':'';
 const meta=[RULES(p),p.complexity&&`Complexity ${p.complexity}`,p.rival&&`Opponent: ${p.rival}`].filter(Boolean).map(esc).join(' · ');
 return `<div class="pz-brief"><p class="pz-meta">${esc(p.group)}${p.folder?' · '+esc(p.folder):''}${solved?' · <b class="pz-solved">Solved</b>':''}</p><p class="pz-meta2">${meta}</p>${p.intro?`<p>${own(p.intro,esc)}</p>`:''}<p class="pz-goal"><b>Goal:</b> ${p.objective?own(p.objective,esc):esc('Win this turn.')}</p>${sideMarkup(p.cards?.opponent||{},p.lp[1],{image,name,esc},'Opponent')}${sideMarkup(p.cards?.you||{},p.lp[0],{image,name,esc},'You')}${known}${p.solution?`<details class="pz-hint"><summary>Show the solution</summary><p class="pz-solution">${esc(p.solution)}</p></details>`:''}<div class="pz-actions"><button type="button" class="primary" data-do="puzzle-start" data-id="${esc(p.id)}">Start puzzle</button></div></div>`;
}
