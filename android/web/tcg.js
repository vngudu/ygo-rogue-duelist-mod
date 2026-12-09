// TCG achievements (user, 2026-12-03: "find an achievement for each item. List them in a "TCG achievements" menu"): one
// achievement per cosmetic of this mod (data/tcg-achievements.json, tools/build_tcg_achievements.py), earned in Locals
// Gauntlet, Table One and Draft Night (tcg_achievements.py reads the progress from their saves). This module loads the
// catalogue and the progress, tells the Cosmetics pickers what is locked (globalThis.tcgLocks, so sleeves.js,
// duel-coins.js, duel-mats.js and ui-theme.js need no import), says what unlocks a locked item when it is pressed,
// announces new achievements, and draws the TCG achievements screen.
const DONE_KEY='rogue-tcg-done-v1';
const KIND_LABEL={field:'Field',sleeve:'Sleeve',coin:'Coin',icon:'Portrait',theme:'UI theme',music:'Song'};
let api=null,catalog=null,progress=null,byItem=new Map(),byId=new Map(),open=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function tcgLocked(kind,id){const a=byItem.get(kind+':'+id);return !!(a&&progress&&!open.has(kind+':'+id))}
export function tcgCondition(kind,id){const a=byItem.get(kind+':'+id);return a?`TCG achievement: ${a.title}`:''}
globalThis.tcgLocks={locked:tcgLocked,condition:tcgCondition};
// Loads (once) the catalogue and (every call) the progress; announces achievements earned since the last time.
export async function refreshTcg(){
 if(!api)return null;
 try{
  if(!catalog){catalog=(await api.command('tcg-catalog')).result;for(const a of catalog.achievements||[]){byItem.set(a.item.kind+':'+a.item.id,a);byId.set(a.id,a)}}
  const st=(await api.command('tcg-state')).result;progress=new Map(st.progress.map(r=>[r.id,r]));
  open=new Set(Object.entries(st.unlocked||{}).flatMap(([k,ids])=>ids.map(i=>k+':'+i)));
  announce(st);return st;
 }catch(e){console.warn('TCG achievements:',e);return null}
}
function announce(st){
 const done=st.progress.filter(r=>r.done).map(r=>r.id);let before=null;
 try{before=JSON.parse(localStorage.getItem(DONE_KEY)||'null')}catch{}
 try{localStorage.setItem(DONE_KEY,JSON.stringify(done))}catch{}
 if(!before){if(done.length)api.toast(`${done.length} TCG achievements already earned. See TCG Achievements.`);return}
 const fresh=done.filter(id=>!before.includes(id)).map(id=>byId.get(id)).filter(Boolean);
 if(fresh.length===1)api.toast(`TCG achievement: ${fresh[0].title}. Unlocked ${KIND_LABEL[fresh[0].item.kind].toLowerCase()} "${fresh[0].item.name}".`);
 else if(fresh.length>1)api.toast(`${fresh.length} new TCG achievements. New cosmetics are unlocked.`);
}
// ---- The screen ----
let filter='all',openGroups=new Set();
function thumb(item){
 const id=esc(item.id);
 if(item.kind==='sleeve')return `<img loading="lazy" src="assets/personal/sleeves/md/${id}.jpg" alt="">`;
 if(item.kind==='coin')return `<img loading="lazy" src="assets/personal/coins/${id}/heads.png" alt="">`;
 if(item.kind==='field')return `<img loading="lazy" src="assets/personal/skins/${id}/thumb.jpg" alt="">`;
 if(item.kind==='icon')return `<img loading="lazy" src="assets/gauntlet/icons/${id}.jpg" alt="">`;
 if(item.kind==='music')return '<span class="tcg-song-chip" aria-hidden="true">♪</span>';
 return `<span class="tcg-theme-chip" data-theme-chip="${id}"></span>`;
}
function row(a){
 const p=progress?.get(a.id)||{value:0,target:1,done:false},pct=Math.round(100*p.value/Math.max(1,p.target));
 return `<li class="tcg-ach${p.done?' done':''}"><span class="tcg-thumb tcg-${a.item.kind}">${thumb(a.item)}</span><span class="tcg-text"><strong>${esc(a.title)}</strong><small>${KIND_LABEL[a.item.kind]}: ${esc(a.item.name)}</small>${p.done?'':`<span class="tcg-bar"><i style="width:${pct}%"></i></span><small class="tcg-count">${p.value.toLocaleString()} / ${p.target.toLocaleString()}</small>`}</span>${p.done?'<b class="tcg-check" aria-label="Earned">✓</b>':''}</li>`;
}
export function renderTcgScreen(){
 const list=(catalog?.achievements||[]),done=list.filter(a=>progress?.get(a.id)?.done).length;
 const groups=new Map();for(const a of list){if(filter==='done'&&!progress?.get(a.id)?.done||filter==='open'&&progress?.get(a.id)?.done)continue;if(!groups.has(a.group))groups.set(a.group,[]);groups.get(a.group).push(a)}
 const kinds=Object.keys(KIND_LABEL).map(k=>{const all=list.filter(a=>a.item.kind===k),got=all.filter(a=>progress?.get(a.id)?.done).length;return all.length?`<span><b>${got}</b> / ${all.length} ${KIND_LABEL[k]}s</span>`:''}).join('');  // kinds this build has no items of stay out
 const sections=[...groups].map(([g,rows])=>{const got=rows.filter(a=>progress?.get(a.id)?.done).length;return `<details class="tcg-group" data-group="${esc(g)}" ${openGroups.has(g)?'open':''}><summary><span>${esc(g)}</span><small>${got} / ${rows.length}</small></summary><ul>${openGroups.has(g)?rows.map(row).join(''):''}</ul></details>`}).join('')||'<p class="muted">Nothing here.</p>';
 api.shell('TCG Achievements',`<div class="scroll tcg-screen" data-no-i18n><p class="tcg-lead">Earn this mod's fields, sleeves, coins, portraits, UI themes and songs in Locals Gauntlet, Table One and Draft Night. Each achievement unlocks one item.</p><div class="tcg-summary"><span class="tcg-total"><b>${done}</b> / ${list.length} earned</span>${kinds}</div><div class="tcg-filter">${[['all','All'],['open','Not earned'],['done','Earned']].map(([k,l])=>`<button data-tcg-filter="${k}" class="${k===filter?'active':''}">${l}</button>`).join('')}</div>${sections}</div>`,'','tcg-page');
 paintThemeChips();
}
function paintThemeChips(){for(const el of document.querySelectorAll('[data-theme-chip]')){const c={original:'#bcdff6',millennium:'#e7c25a',shadow:'#c08cff',kaiba:'#46d5ff',custom:'conic-gradient(#e0b73e,#c84a5a,#46d5ff,#8fdc9a,#e0b73e)'}[el.dataset.themeChip];el.style.background=c||'#888'}}
// command, shell, toast: from mobile.js. Called once.
export function installTcg(options){
 api=options;
 // A locked cosmetic says what unlocks it instead of being chosen.
 document.addEventListener('click',e=>{const el=e.target.closest?.('[data-tcg-lock]');if(!el)return;e.preventDefault();e.stopPropagation();const [k,...id]=el.dataset.tcgLock.split(':');api.toast(tcgCondition(k,id.join(':')),{replace:true})},true);
 document.addEventListener('click',e=>{const f=e.target.closest?.('[data-tcg-filter]');if(f){filter=f.dataset.tcgFilter;renderTcgScreen()}});
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.tcg-group'))return;const g=d.dataset.group;if(d.open){openGroups.add(g);const ul=d.querySelector('ul');if(ul&&!ul.children.length){const rows=(catalog?.achievements||[]).filter(a=>a.group===g&&!(filter==='done'&&!progress?.get(a.id)?.done||filter==='open'&&progress?.get(a.id)?.done));ul.innerHTML=rows.map(row).join('');paintThemeChips()}}else openGroups.delete(g)},true);
}
