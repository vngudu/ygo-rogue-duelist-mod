// Duel music of the TCG modes (user, 2026-12-06: "Extend the cosmetics with music. List the default and additional
// tracks. The additionals are unlockable ... Give the option (applies to Gauntlet, Draft Night, Table One) to choose the
// song that plays during duels, create a playlist with songs in order or random play, randomize through all unlocked
// songs or default ... Add an option to all duelists' deck editors to change their duel song, which would be the default").
//   Songs: Rogue Duelist's soundtrack (content.soundtrack, always available) and the personal duel music
//   (assets/personal/music/index.json, tools/import_duelist_world_music.py), each unlocked by a TCG achievement (tcg.js,
//   tools/build_tcg_achievements.py). A build without the personal files lists Rogue Duelist's songs only.
//   Default: every duelist has a song (data/tcg-music.json, tools/build_tcg_music.py, all songs dealt out evenly, locked
//   ones too); a song chosen in the duelist's deck editor replaces it (settings.duelistMusic).
//   Cosmetics › Duel Music (settings.tcgMusic): each duelist's song, one song, a playlist (in order or random) or a
//   shuffle of every unlocked song.
const PERSONAL='assets/personal/music/';
let api=null,personal=[],byId=new Map(),defaults={base:[],songs:[],defaults:{}},openGames=new Set(['Rogue Duelist']),previewing=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const settings=()=>api.settings();
const cfg=()=>settings().tcgMusic||(settings().tcgMusic={mode:'default',song:'',playlist:[],order:'order',next:0});

// The file of a song: the personal ones are Ogg/MP3 files listed in their index; the soundtrack is assets/music/<id>.m4a.
export const musicPath=id=>byId.get(id)?.file?PERSONAL+byId.get(id).file:'assets/music/'+id+'.m4a';
const base=()=>(api?.soundtrack()||[]).filter(t=>t.title!=='Lose').map(t=>({...t,game:t.game||'Rogue Duelist',base:true}));
function songs(){return [...base(),...personal]}
function song(id){return byId.get(id)||base().find(t=>t.id===id)||null}
const available=id=>!!song(id);
const locked=id=>!!byId.get(id)&&!!globalThis.tcgLocks?.locked('music',id);
const usable=id=>available(id)&&!locked(id);
const label=t=>t?(t.base?t.title:`${t.game} · ${t.title}`):'';
// Title and game of any song id, for the duel's now-playing label (mobile.js paintNowPlaying).
export function songInfo(id){const t=song(id)||(api?.soundtrack()||[]).find(x=>x.id===id);return t?{title:t.title||id,game:t.game||'Rogue Duelist'}:null}

// The duelist's default song: their deck editor's pick, else the one dealt to them, else (a build without that song) a
// steady pick from the songs this build has.
function dealt(key){
 const i=defaults.defaults?.[key],id=i==null?null:defaults.songs[i];
 if(id&&available(id))return id;
 const pool=songs();if(!pool.length)return 'duel';
 let h=0;for(const ch of String(key))h=(h*31+ch.codePointAt(0))>>>0;
 return pool[h%pool.length].id;
}
export function defaultSong(key){const own=settings().duelistMusic?.[key];return own&&usable(own)?own:dealt(key)}

// Called once per TCG duel (mobile.js startGauntletDuel): the song for this duelist under the chosen play mode.
export function pickDuelSong(key){
 const c=cfg();
 if(c.mode==='song'&&usable(c.song))return c.song;
 if(c.mode==='playlist'){
  const list=c.playlist.filter(usable);
  if(list.length){
   let id;
   if(c.order==='random'){const others=list.filter(x=>x!==c.last);id=(others.length?others:list)[Math.floor(Math.random()*(others.length?others:list).length)]}
   else{id=list[c.next%list.length];c.next=(c.next+1)%list.length}
   c.last=id;void api.save();return id;
  }
 }
 if(c.mode==='shuffle'){const pool=songs().filter(t=>usable(t.id));if(pool.length)return pool[Math.floor(Math.random()*pool.length)].id}
 return defaultSong(key);
}

// ---- Previews: one song at a time, through mobile.js's music player ----
function preview(id){previewing=api.preview(previewing===id?null:id);paintPreview()}
function paintPreview(){for(const b of document.querySelectorAll('[data-tm-play]')){const on=b.dataset.tmPlay===previewing;b.classList.toggle('playing',on);b.textContent=on?'■':'▶';b.setAttribute('aria-pressed',String(on))}}
export function previewStopped(){previewing=null;paintPreview()}

// ---- Cosmetics › Duel Music ----
const MODES=[['default',"Each duelist's song"],['song','One song'],['playlist','Playlist'],['shuffle','Shuffle unlocked']];
function songRow(t,{pick=null}={}){
 const c=cfg(),lock=locked(t.id),inList=c.playlist.includes(t.id),chosen=pick?pick.chosen===t.id:c.mode==='song'&&c.song===t.id;
 const actions=lock?`<small class="tm-lock">🔒 ${esc(globalThis.tcgLocks?.condition('music',t.id)||'Locked')}</small>`
  :pick?`<button type="button" data-tm-pick="${esc(t.id)}" ${chosen?'disabled':''}>${chosen?'Chosen':'Choose'}</button>`
  :`<button type="button" class="${chosen?'active':''}" data-tm-one="${esc(t.id)}" title="Play this song in every duel">${chosen?'Playing':'Use'}</button><button type="button" class="tm-add${inList?' active':''}" data-tm-list="${esc(t.id)}" aria-label="${inList?'Remove from':'Add to'} playlist" title="${inList?'Remove from':'Add to'} playlist">${inList?'✓':'+'}</button>`;
 return `<div class="tm-row${lock?' locked':''}${chosen?' chosen':''}"><button type="button" class="tm-play" data-tm-play="${esc(t.id)}" aria-label="Preview" aria-pressed="false" ${lock?'disabled':''}>▶</button><span class="tm-text"><b>${esc(t.title)}</b><small>${esc(t.game)}${t.seconds?` · ${Math.floor(t.seconds/60)}:${String(t.seconds%60).padStart(2,'0')}`:''}</small></span><span class="tm-actions">${actions}</span></div>`;
}
function groups(list){const g=new Map();for(const t of list){const k=t.base?'Rogue Duelist':t.game;if(!g.has(k))g.set(k,[]);g.get(k).push(t)}return g}
function library(opts={}){
 return [...groups(songs())].map(([game,rows])=>{const open=rows.filter(t=>!locked(t.id)).length,free=game==='Rogue Duelist';
  return `<details class="tm-game" data-tm-game="${esc(game)}" ${openGames.has(game)?'open':''}><summary><span>${esc(game)}</span><small>${free?`${rows.length} songs · default`:`${open} / ${rows.length} unlocked`}</small></summary><div class="tm-rows">${openGames.has(game)?rows.map(t=>songRow(t,opts)).join(''):''}</div></details>`}).join('');
}
function status(){
 const c=cfg();
 if(c.mode==='song')return usable(c.song)?`Every duel plays <b>${esc(label(song(c.song)))}</b>.`:'Choose a song below with Use.';
 if(c.mode==='playlist'){const n=c.playlist.filter(usable).length;return n?`${n} song${n>1?'s':''}, ${c.order==='random'?'in random order':'one after another, a new one each duel'}.`:'Add songs below with +.'}
 if(c.mode==='shuffle')return `A random song of the ${songs().filter(t=>usable(t.id)).length} unlocked ones each duel.`;
 return "Each duelist plays their own song: the one dealt to them, or the one chosen in their deck editor.";
}
function playlistPanel(){
 const c=cfg();if(c.mode!=='playlist')return '';
 const rows=c.playlist.map((id,i)=>{const t=song(id);return t?`<li class="tm-pl-row${usable(id)?'':' locked'}"><span class="tm-pl-n">${i+1}</span><span class="tm-text"><b>${esc(t.title)}</b><small>${esc(t.game)}</small></span><button type="button" data-tm-move="${i}" data-dir="-1" aria-label="Move up" ${i?'':'disabled'}>▲</button><button type="button" data-tm-move="${i}" data-dir="1" aria-label="Move down" ${i<c.playlist.length-1?'':'disabled'}>▼</button><button type="button" data-tm-list="${esc(id)}" aria-label="Remove">✕</button></li>`:''}).join('');
 return `<div class="tm-playlist"><div class="tm-order" role="radiogroup" aria-label="Playlist order">${[['order','In order'],['random','Random']].map(([k,l])=>`<button type="button" data-tm-order="${k}" class="${c.order===k?'active':''}" aria-pressed="${c.order===k}">${l}</button>`).join('')}${c.playlist.length?'<button type="button" data-tm-clear>Clear</button>':''}</div>${rows?`<ol>${rows}</ol>`:''}</div>`;
}
export function cosmeticsSection(){
 const c=cfg();
 return `<div class="set-row tm-section"><span class="set-text"><b>Duel Music</b><small>Locals Gauntlet, Table One, Draft Night and Labyrinth Run duels. Rogue Duelist's songs are free; the others are TCG achievement rewards.</small></span>
  <div class="tm-modes" role="radiogroup" aria-label="Duel music">${MODES.map(([k,l])=>`<button type="button" data-tm-mode="${k}" class="${c.mode===k?'active':''}" aria-pressed="${c.mode===k}">${l}</button>`).join('')}</div>
  <p class="tm-status">${status()}</p>${playlistPanel()}<div class="tm-library">${library()}</div></div>`;
}
function repaint(){
 const sec=document.querySelector('[data-cos-section="music"]');if(sec)sec.innerHTML=cosmeticsSection();
 const dlg=document.querySelector('.tm-picker');if(dlg)dlg.querySelector('.tm-library').innerHTML=library({pick:{chosen:dlg.dataset.chosen}});
 paintPreview();
}

// ---- Deck editors: the duelist's own song ----
export function editorRow(key,name=''){
 const own=settings().duelistMusic?.[key],t=song(defaultSong(key));
 return `<div class="tm-editor-row"><span class="tm-editor-label">Duel song</span><b data-tm-song-label>${esc(label(t))}${own&&usable(own)?'':' <small>(default)</small>'}</b><button type="button" data-tm-edit="${esc(key)}" data-tm-name="${esc(name)}">Change</button></div>`;
}
function openPicker(key,name){
 const own=settings().duelistMusic?.[key],dealtSong=song(dealt(key)),chosen=own&&usable(own)?own:'';
 api.dialog(`${name?esc(name)+' · ':''}Duel song`,`<div class="tm-picker settings-v2" data-key="${esc(key)}" data-chosen="${esc(chosen)}"><p class="muted">Plays in this duelist's duels when Cosmetics › Duel Music is set to each duelist's song. Locked songs unlock with TCG achievements.</p><div class="tm-row${chosen?'':' chosen'}"><button type="button" class="tm-play" data-tm-play="${esc(dealtSong?.id||'')}" aria-label="Preview">▶</button><span class="tm-text"><b>Default · ${esc(label(dealtSong))}</b><small>The song dealt to this duelist</small></span><span class="tm-actions"><button type="button" data-tm-pick="" ${chosen?'':'disabled'}>${chosen?'Choose':'Chosen'}</button></span></div><div class="tm-library">${library({pick:{chosen}})}</div></div>`);
}
async function pick(key,id){
 const all={...(settings().duelistMusic||{})};if(id)all[key]=id;else delete all[key];settings().duelistMusic=all;await api.save();
 api.closeDialog();
 for(const el of document.querySelectorAll(`[data-tm-edit="${CSS.escape(key)}"]`))el.closest('.tm-editor-row').outerHTML=editorRow(key,el.dataset.tmName);
 api.toast(id?`Duel song: ${label(song(id))}.`:'Duel song back to the default.',{replace:true});
}

// command, dialog, closeDialog, toast, settings(), save(), soundtrack(), preview(id) -> id now previewing or null.
// Loads the personal songs' index and the default deal; once the campaign runtime is up (mobile.js, after init).
export async function loadTcgMusic(){
 try{const r=await fetch(PERSONAL+'index.json');if(r.ok){personal=((await r.json()).tracks||[]).map(t=>({...t}));byId=new Map(personal.map(t=>[t.id,t]))}}catch{}
 try{defaults=(await api.command('tcg-music')).result||defaults}catch{}
}
export function installTcgMusic(options){
 api=options;
 globalThis.tcgMusic={editorRow,defaultSong};
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.tm-game'))return;const g=d.dataset.tmGame;if(d.open){openGames.add(g);const box=d.querySelector('.tm-rows');if(box&&!box.children.length){const dlg=d.closest('.tm-picker');box.innerHTML=[...groups(songs())].find(([k])=>k===g)?.[1].map(t=>songRow(t,dlg?{pick:{chosen:dlg.dataset.chosen}}:{})).join('')||'';paintPreview()}}else openGames.delete(g)},true);
 document.addEventListener('click',async e=>{
  const el=e.target.closest?.('[data-tm-play],[data-tm-mode],[data-tm-one],[data-tm-list],[data-tm-move],[data-tm-order],[data-tm-clear],[data-tm-edit],[data-tm-pick]');if(!el)return;
  e.preventDefault();const c=cfg(),d=el.dataset;
  if(d.tmPlay!==undefined){if(d.tmPlay)preview(d.tmPlay);return}
  if(d.tmEdit!==undefined){openPicker(d.tmEdit,d.tmName);return}
  if(d.tmPick!==undefined){const box=el.closest('.tm-picker');if(box)await pick(box.dataset.key,d.tmPick);return}
  if(d.tmMode)c.mode=d.tmMode;
  else if(d.tmOne){c.mode='song';c.song=d.tmOne}
  else if(d.tmList){const i=c.playlist.indexOf(d.tmList);if(i>=0)c.playlist.splice(i,1);else{c.playlist.push(d.tmList);if(c.mode!=='playlist'){c.mode='playlist';api.toast('Added to the playlist. Duel Music now plays the playlist.',{replace:true})}}c.next=c.playlist.length?c.next%c.playlist.length:0}
  else if(d.tmMove){const i=+d.tmMove,j=i+(+d.dir);if(j>=0&&j<c.playlist.length)[c.playlist[i],c.playlist[j]]=[c.playlist[j],c.playlist[i]]}
  else if(d.tmOrder)c.order=d.tmOrder;
  else if(d.tmClear!==undefined){c.playlist=[];c.next=0}
  repaint();await api.save();
 });
}
