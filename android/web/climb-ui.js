// Labyrinth Run screens (climb-engine.js; user, 2026-12-08). A hero climbs a branching map of 12 floors and a boss:
// duels, strong duels (with a relic), rest sites, shops, treasure and "?" nodes. LP, coins, relics and the deck carry
// over. The climb is saved in the profile (settings.climb.save) after every step, mid-duel included. All cards, heroes,
// enemies, relics and events come from the content (climb-content.js plus the player's pack from climb-editor.js).
// The battle screen is laid out like the duel field: enemies on top with their next move, your monster and Set traps
// below, the hand at the bottom.
import {Battle,content,setContent,def,parseKey,keyOf,canUpgrade,describeFor,relicText,power,opsText,NODE,MAP_ROWS,MAP_COLS,COINS,SHOP_PRICES,makeMap,reachable,relicChoice,rewardChoices,rewardPool,relicMod,encountersOf,ERAS,KEYWORD_TEXT,itemChoice,itemText,ITEM_PRICES,setLocked,RARITY_WEIGHT,ownPool,sharedPool} from './climb-engine.js';
// ⟦result|normal⟧ from Battle.describe / intents: the result in colour (green higher, red lower) and the normal number
// struck through beside it, like other deckbuilders (user, 2026-12-09). numText keeps only the result.
const numHtml=h=>String(h).replace(/⟦(\d+)\|(\d+)⟧/g,(_,n,b)=>`<b class="cl-num ${+n>+b?'up':'down'}">${n}</b><s class="cl-num-base">${b}</s>`);
const numText=t=>String(t).replace(/⟦(\d+)\|\d+⟧/g,'$1');
import {ClimbEditor} from './climb-editor.js?v=6';
import {keepScreen} from './screen-keep.js?v=1';
import {t as tr} from './i18n.js';
const normKey=k=>String(k);

const SFX={play:['activate',.22],set:['set',.25],attack:['attack',.3],damage:['damage',.22],destroyed:['destroyed',.3],heal:['gainlp',.22],turn:['nextturn',.2],stat:['equip',.22],trap:['flip',.3],power:['addcounter',.2],block:['equip',.12],relic:['activate',.18],summon:['set',.3],addCard:['set',.15]};
const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Icons as SVG (emoji such as the shield render as empty boxes on some devices).
// Short tags and hues for the theme badges; heroes not listed (custom ones) get their initials and a hue from their order.
const HERO_TAGS={'Dark Magician':['DM',275],'Harpie Lady':['HL',140],'Kuriboh':['KB',30],'Exodia the Forbidden One':['EX',45],'Flame Swordsman':['FS',10],
 'The Legendary Fisherman':['LF',195],'Jinzo':['JZ',95],'Blue-Eyes White Dragon':['BE',210],'Red-Eyes Black Dragon':['RE',355],'Elemental HERO Neos':['NE',180],
 'Cyber Dragon':['CD',190],'Stardust Dragon':['SD',220],'Number 39: Utopia':['UT',50],'Odd-Eyes Pendulum Dragon':['OE',330],'Decode Talker':['DT',170],
 'Dark Magician Girl':['DG',310],'Black Luster Soldier':['BL',230],'Yubel':['YU',290],'Rainbow Dragon':['RB',160],'Red Dragon Archfiend':['RD',0],
 'Black Rose Dragon':['BR',340],'Galaxy-Eyes Photon Dragon':['GE',200],'Dark Rebellion Xyz Dragon':['DR',260],'Armed Dragon LV10':['AD',25],
 'Judgment Dragon':['LS',55],'Ancient Fairy Dragon':['AF',120],'Destiny HERO - Dogma':['DH',245],'Gladiator Beast Heraklinos':['GB',15],
 'Caius the Shadow Monarch':['MO',280],'Endymion, the Master Magician':['EN',265],'Sky Striker Ace - Raye':['SS',350]};
function heroTag(h){const t=HERO_TAGS[h.name];if(t)return t;const w=String(h.name||'?').replace(/[^A-Za-z ]/g,' ').split(/\s+/).filter(x=>x&&!/^(the|of|a)$/i.test(x));return [((w[0]?.[0]||'?')+(w[1]?.[0]||w[0]?.[1]||'')).toUpperCase(),((h.order|0)*47)%360]}
// Filled, game-style symbols (user, 2026-12-10: "the symbols, icons could be better"); svg() stays for outline glyphs.
const fsvg=d=>`<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${d}</svg>`;
const SKULL='<path d="M12 3.5c-4.3 0-7 2.9-7 6.6 0 2.2 1 3.7 2.4 4.6v2.6c0 .6.4 1 1 1h1.1v2.2h2V18.3h1v2.2h2V18.3h1.1c.6 0 1-.4 1-1v-2.6c1.4-.9 2.4-2.4 2.4-4.6 0-3.7-2.7-6.6-7-6.6zM9.1 10a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 1 0 0-3.8zM14.9 10a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 1 0 0-3.8zM12 14.2l-1 1.9h2z"/>';
const ICON={
 attack:fsvg('<path d="M21 3l-.6 4.2-9.2 9.2-3.6-3.6L16.8 3.6zM4.3 12.6l1.4-1.4 7.1 7.1-1.4 1.4zM6.6 16l1.4 1.4-3.9 3.9-1.4-1.4z"/>'),
 defend:fsvg('<path d="M12 2.5l8 3v6.2c0 5-3.4 8.6-8 9.8-4.6-1.2-8-4.8-8-9.8V5.5zM12 5.2v13.6c3.2-1.1 5.5-3.8 5.5-7.4V7.2z" opacity=".95"/>'),
 buff:fsvg('<path d="M12 2.5l7.5 8h-4.6V21H9.1V10.5H4.5z"/>'),
 bound:fsvg('<path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5h1.2c.7 0 1.3.6 1.3 1.3v8c0 .7-.6 1.2-1.3 1.2H6.3c-.7 0-1.3-.5-1.3-1.2v-8c0-.7.6-1.3 1.3-1.3zM9.7 10.5h4.6V8a2.3 2.3 0 0 0-4.6 0zM11 14.2v3.6h2v-3.6z"/>'),
 debuff:fsvg(SKULL),
 summon:fsvg('<path d="M6.5 2.5h11c.8 0 1.5.7 1.5 1.5v16c0 .8-.7 1.5-1.5 1.5h-11c-.8 0-1.5-.7-1.5-1.5V4c0-.8.7-1.5 1.5-1.5zM11 7v4H7v2h4v4h2v-4h4v-2h-4V7z"/>'),
 escape:svg('<path d="M14 4H6v16h8M10 12h11M17 8l4 4-4 4"/>'),
 unknown:svg('<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 1-1 1.7V15M12 19h.01"/>'),
 duel:fsvg('<path d="M3 3L6.2 3.9L15.4 13.1L13.1 15.4L3.9 6.2Z"/><path d="M11.7 17.3L17.3 11.7L18.6 13L13 18.6Z"/><path d="M16.6 15.3L20.3 19L19 20.3L15.3 16.6Z"/><path d="M20.6 19.2a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z"/><path d="M21 3L17.8 3.9L8.6 13.1L10.9 15.4L20.1 6.2Z"/><path d="M12.3 17.3L6.7 11.7L5.4 13L11 18.6Z"/><path d="M7.4 15.3L3.7 19L5 20.3L8.7 16.6Z"/><path d="M3.4 19.2a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8z"/>'),
 elite:fsvg(SKULL+'<path d="M5.4 8.4C3.3 7.7 2.2 5.7 2.4 3c1.2 1.7 2.9 2.5 4.6 2.7zM18.6 8.4c2.1-.7 3.2-2.7 3-5.4-1.2 1.7-2.9 2.5-4.6 2.7z"/>'),
 rest:fsvg('<path d="M12 2.3c.6 2.7 4 4.4 4 8.1a4 4 0 0 1-8 0c0-1.7.8-2.8 1.8-3.6.1 1.3.7 2.1 1.6 2.4-.4-2.5.1-4.8.6-6.9z"/><path d="M3.8 18.4l15-4 .8 3-15 4z"/><path d="M20.2 18.4l-15-4-.8 3 15 4z"/>'),
 shop:fsvg('<path d="M8.8 2.8h6.4l-1.7 3.4c3.4 1.4 5.8 5 5.8 8.7 0 4.2-2.7 6.3-7.3 6.3s-7.3-2.1-7.3-6.3c0-3.7 2.4-7.3 5.8-8.7zM12 11.4a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 1 0 0-6.2zM12 12.9a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2z"/>'),
 treasure:fsvg('<path d="M3 10c0-3.4 2.7-5.6 9-5.6s9 2.2 9 5.6zM3 11.5h18v7.6c0 .8-.7 1.4-1.5 1.4h-15c-.8 0-1.5-.6-1.5-1.4zM10.7 12.6v3.8h2.6v-3.8z"/>'),
 event:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="2.5" width="15" height="19" rx="2" fill="currentColor" opacity=".28"/><rect x="4.5" y="2.5" width="15" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.4 9.2a2.7 2.7 0 1 1 3.6 2.5c-.6.3-1 .9-1 1.6v.9M12 17.4h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
};
const STEP={item:420,gainItem:300,attack:380,damage:260,trap:520,destroyed:420,block:200,stat:240,power:200,negated:300,'enemy-turn':300,relic:420,move:300,summon:400,escape:400};
// ---- Progression after a climb (user, 2026-12-08: "a similar progression to STS"). Every climb scores points; the
// points level up the hero (5 levels, each unlocks more of its cards and relics). Clearing the climb unlocks the next
// Ascension (1-10) for that hero. Heroes with unlockRuns open after that many finished climbs (a clear counts twice).
// From the second climb on, Fairy's Gift (the "blessing" event) offers a gift before the first floor. ----
const XP_LEVELS=[250,600,1100,1800,2700];
// The acts a cleared climb needs to unlock each Ascension level (user, 2026-12-09: "make the ascension levels require
// certain acts finished"): A1–2 any climb, A3–4 two acts, A5–6 three, A7–8 four, A9 five, A10 all six. Levels
// unlocked before keep. Any unlocked level can still be played at any length.
const ASC_ACTS=[0,1,1,2,2,3,3,4,4,5,6];
const ASCENSION=['Strong duels: enemies have 15% more LP.','Duels: enemies have 10% more LP.','Strong duels: enemies deal 10% more damage.','Duels: enemies deal 10% more damage.','Rest sites heal 25% less; between acts you heal 75% of your missing LP instead of all of it.','Start with 10% less max LP.','The boss has 15% more LP and deals 10% more damage.','Start with a Curse of Darkness in your deck.','Start with 50 fewer coins; shops cost 10% more.','Start the climb at 85% LP.'];
const between=([a,b])=>Math.round((a+Math.random()*(b-a))/5)*5;
const pick=a=>a[Math.floor(Math.random()*a.length)];

export class ClimbUI{
 // loadContent/saveContent: the custom pack (backend 'climb-content'); cardList: every card for the editor's art picker.
 constructor({root,cards,cardList=()=>[],image,esc,inspect,dialog,closeDialog,toast,sound,onExit,active=()=>true,load=()=>({}),store=()=>{},loadContent=async()=>({}),saveContent=async()=>({ok:true}),look=()=>({}),onPage=()=>{},songOn=()=>false,onSong=()=>{}}){
  Object.assign(this,{root,cardDb:cards,cardList,image,esc,inspect,dialog,closeDialog,toast,sound,onExit,active,load,store,loadContent,saveContent,look,onPage,songOn,onSong});
  this.unkeep=keepScreen(root,()=>'climb:'+this.page);
  this.page='intro';this.run=null;this.battle=null;this.sel=null;this.busy=false;this.view=null;this.picks=[];this.custom={};this.editor=null;
  this.onClick=e=>{if(this.editor)return;if(this.swallowClick&&Date.now()-this.swallowClick<450){this.swallowClick=0;e.preventDefault();e.stopPropagation();return}const el=e.target.closest('[data-cl]');if(!el||!this.root.contains(el)||!this.active())return;e.preventDefault();e.stopPropagation();void this.action(el.dataset.cl,el)};
  // Swipe a hand card up to play it (phones). Cards that need a target with several enemies get selected instead.
  this.onDown=e=>{const c=e.target.closest?.('.cl-card[data-uid]');this.swipe=c&&this.page==='battle'&&!this.busy?{uid:+c.dataset.uid,x:e.clientX,y:e.clientY,el:c}:null};
  this.onMove=e=>{const sw=this.swipe;if(!sw?.el?.isConnected)return;const dx=e.clientX-sw.x,dy=Math.min(0,e.clientY-sw.y);if(!sw.drag&&dy>-8)return;sw.drag=true;
   sw.el.classList.add('drag');sw.el.classList.toggle('drop',dy<=-45);sw.el.style.setProperty('--dx',`${dx}px`);sw.el.style.setProperty('--dy',`${dy}px`);
   const slot=dy<=-45?this.enemyAt(e.clientX,e.clientY):null;for(const m of this.root.querySelectorAll('.cl-mon.enemy'))m.classList.toggle('drop-on',slot!=null&&+m.dataset.slot===slot)};
  this.enemyAt=(x,y)=>{const m=document.elementsFromPoint(x,y).find(el=>el.matches?.('.cl-mon.enemy[data-slot]')||el.closest?.('.cl-slot:not(.hero):not(.dead)')?.querySelector('.cl-mon.enemy'));if(!m)return null;const mon=m.matches('.cl-mon.enemy')?m:m.closest('.cl-slot').querySelector('.cl-mon.enemy');return mon&&!mon.closest('.cl-slot.dead')?+mon.dataset.slot:null};
  this.dragReset=sw=>{for(const m of this.root.querySelectorAll('.cl-mon.drop-on'))m.classList.remove('drop-on');if(sw?.el){sw.el.classList.remove('drag','drop');sw.el.style.removeProperty('--dx');sw.el.style.removeProperty('--dy')}};
  this.onCancel=()=>{this.dragReset(this.swipe);this.swipe=null};
  this.onUp=e=>{const sw=this.swipe;this.swipe=null;if(!sw||!this.battle||this.busy){this.dragReset(sw);return}const dx=e.clientX-sw.x,dy=e.clientY-sw.y;if(dy>-45||Math.abs(dx)>Math.abs(dy)){if(sw.drag)this.swallowClick=Date.now();this.dragReset(sw);return}
   this.swallowClick=Date.now();const b=this.battle,h=b.state.player.hand.find(h=>h.uid===sw.uid);if(!h)return;this.itemSel=null;this.sel=sw.uid;
   // Dropped on an enemy: that enemy is the target (user, 2026-12-08).
   const al=b.alive(),onto=this.enemyAt(e.clientX,e.clientY);if(b.needsTarget(h)&&onto!=null&&al.some(x=>x.slot===onto)){void this.playSel(onto);return}
   if(b.needsTarget(h)&&al.length>1){this.render();this.toast('Tap an enemy to play it.');return}void this.playSel(b.needsTarget(h)?al[0]?.slot??null:null)};
  this.onContext=e=>{if(this.editor)return;const el=e.target.closest('[data-cl-card]');if(!el||!this.active())return;e.preventDefault();this.inspectKey(el.dataset.clCard)};
 }
 async open(){
  this.root.addEventListener('click',this.onClick,true);this.root.addEventListener('contextmenu',this.onContext);
  this.root.addEventListener('pointerdown',this.onDown);this.root.addEventListener('pointerup',this.onUp);this.root.addEventListener('pointermove',this.onMove);this.root.addEventListener('pointercancel',this.onCancel);
  this.root.innerHTML='<div class="climb"><p class="cl-note">Loading…</p></div>';
  try{this.custom=await this.loadContent()||{}}catch(e){console.error(e);this.custom={}}
  try{setContent(this.custom)}catch(e){console.error('Custom climb content could not be used',e);setContent({})}
  this.render();
 }
 destroy(){this.unkeep?.();this.root.removeEventListener('click',this.onClick,true);this.root.removeEventListener('contextmenu',this.onContext);this.root.removeEventListener('pointerdown',this.onDown);this.root.removeEventListener('pointerup',this.onUp);this.root.removeEventListener('pointermove',this.onMove);this.root.removeEventListener('pointercancel',this.onCancel);this.editor?.destroy();this.dead=true}
 C(){return content()}
 // Art: a card id from the database (its art square) or an uploaded image.
 artUrl(art){return typeof art==='string'&&art.startsWith('data:')?art:art!=null&&art!==''?this.image(art):'assets/card-back.jpg'}
 art(art,cls='',label=''){return `<span class="cl-art ${cls} ${typeof art==='string'&&art.startsWith('data:')?'own':''}" role="img" aria-label="${this.esc(label)}" style="background-image:url('${this.artUrl(art)}')"></span>`}
 cardImg(k,cls=''){const d=def(k);return this.art(d?.art,cls,d?.name||'Card')}
 relicArt(id,cls=''){const r=this.C().relics[id];const a=r?.art??(/^\d+$/.test(id)?id:null);return `<span class="cl-relic-art ${cls}" style="background-image:url('${this.artUrl(a)}')"></span>`}
 // Long-press: the real card for database art, else the content's own text.
 // Powers named in a text, explained (user, 2026-12-08: "I still don't know what 1 Revealing Light would mean").
 powerNotes(text){
  const P=this.C().powers||{},t=String(text||''),out=[],seen=new Set();
  for(const p of Object.values(P)){const nm=p?.name;if(!nm||seen.has(nm.toLowerCase()))continue;const q=nm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   if(!new RegExp(`(?:\\b\\d+|\\bX|\\ball|\\bapply|\\bgain|\\bremove|\\bloses?)\\s+(?:all\\s+)?(?:stacks of\\s+)?${q}(?!\\w)`,'i').test(t))continue;
   seen.add(nm.toLowerCase());const life=p.decay==='all'?'Goes away at the end of the turn.':p.decay?'Lasts 1 turn per stack.':'Stays for the rest of the duel.';
   out.push({name:nm,bad:!!p.debuff,text:`${p.text||p.hint||''} ${life}`.trim()})}
  return out;
 }
 glossMarkup(text){const n=this.powerNotes(text);return n.length?`<ul class="cl-gloss">${n.map(x=>`<li><b class="${x.bad?'bad':'good'}">${this.esc(x.name)}</b>${x.bad?' <small>debuff</small>':''} ${this.esc(x.text)}</li>`).join('')}</ul>`:''}
 // A card's art, cost/type line, effect text and the powers it names (info dialogs and the take/buy dialogs).
 cardBody(k){
  const d=def(k);if(!d)return '';const raw=this.describe(k),txt=numText(raw);
  const meta=`<p class="cl-meta">${d.keywords?.unplayable?'':`<span class="cl-cost inline">${d.cost}</span> energy · `}${this.esc(d.type)} · ${this.esc(d.rarity||'')}${d.pool?.length&&this.C().heroes[d.pool[0]]?` · ${this.themeBadge(d)} ${this.esc(this.C().heroes[d.pool[0]].name)}`:''}</p>`;
  return `${this.cardImg(k,'big')}${meta}${this.keywordsLine(d)}<p>${numHtml(this.linkCards(raw,d))}</p>${this.glossMarkup(txt)}`;
 }
 // Cards a text names (user, 2026-12-09: "Should Link to the Dark Magician Girl if you mention it"): every card id in
 // the definition's ops becomes a tappable name that opens that card in a panel over the dialog, with Back.
 linkCards(txt,obj){
  let html=this.esc(txt);const ids=[...new Set([...JSON.stringify(obj||{}).matchAll(/"card":"?([^",}]+)/g)].map(m=>m[1]))].filter(id=>def(id)&&def(id)!==obj);
  const names=ids.map(id=>[this.esc(def(id).name),id]).sort((a,b)=>b[0].length-a[0].length);if(!names.length)return html;
  const re=new RegExp(names.map(([n])=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g'),by=Object.fromEntries(names);
  this.linkHook();return html.replace(re,n=>`<button class="cl-link" data-card-link="${by[n]}">${n}</button>`);
 }
 linkHook(){
  if(this._links)return;this._links=true;
  document.addEventListener('click',e=>{
   const back=e.target.closest?.('[data-sub-back]');if(back){e.stopPropagation();e.preventDefault();back.closest('.cl-sub')?.remove();return}
   const b=e.target.closest?.('[data-card-link]');if(!b)return;e.stopPropagation();e.preventDefault();
   const id=b.dataset.cardLink,d=def(id);if(!d)return;const host=b.closest('.cl-inspect')?.parentElement;if(!host)return;
   const sub=document.createElement('div');sub.className='cl-sub';sub.innerHTML=`<div class="cl-sub-head"><b>${this.esc(d.name)}</b><button data-sub-back>Back</button></div><div class="cl-inspect">${this.cardBody(id)}</div>`;
   host.style.position||=getComputedStyle(host).position==='static'?'relative':'';host.append(sub);sub.scrollTop=0;
  },true);
 }
 itemBody(id){const t=itemText(id,this.run?.hero);return `${this.itemArt(id,'big')}<p class="cl-meta"><span class="cl-tag">Consumable</span> one use · kept in the slots at the top</p><p>${this.linkCards(t,this.C().items?.[id])}</p>${this.glossMarkup(t)}<p class="cl-note">Tap it in the slots during a duel to use it.</p>`}
 relicBody(id){const t=relicText(id);return `${this.relicArt(id,'big')}<p class="cl-meta cl-meta-plain"><span class="cl-tag">Relic</span> Works on its own for the rest of the run</p><p>${this.linkCards(t,this.C().relics?.[id])}</p>${this.glossMarkup(t)}`}
 // Info first, then the choice (user, 2026-12-08: tapping a reward card took it at once).
 offerDialog(title,body,label,ok,fn){
  this.dialog(title,`<div class="cl-inspect cl-offer">${body}<div class="cl-choices"><button class="primary" data-offer="yes" ${ok?'':'disabled'}>${this.esc(label)}</button><button data-offer="no">Back</button></div></div>`);
  document.querySelector('#modal .cl-offer')?.addEventListener('click',e=>{const a=e.target.closest('[data-offer]')?.dataset.offer;if(!a)return;e.stopPropagation();this.closeDialog();if(a==='yes')fn()});
 }
 inspectKey(k,note=''){
  const d=def(k);const lock=note?`<p class="cl-lock">${this.esc(note)}</p>`:'';
  const meta=d?`<p class="cl-meta">${d.keywords?.unplayable?'':`<span class="cl-cost inline">${d.cost}</span> energy · `}${this.esc(d.type)} · ${this.esc(d.rarity||'')}${d.pool?.length&&this.C().heroes[d.pool[0]]?` · ${this.themeBadge(d)} ${this.esc(this.C().heroes[d.pool[0]].name)}`:''}</p>`:'';
  if(d&&/^\d+$/.test(String(d.art))&&!this.isEnemyKey(k)){this.dialog(d.name,`<div class="cl-inspect">${lock}${this.cardBody(k)}<button data-inspect="${d.art}">Show the original card</button></div>`);return}
  if(d){this.dialog(d.name,`<div class="cl-inspect">${lock}${this.cardBody(k)}</div>`);return}
  const id=String(k);if(/^\d+$/.test(id))this.inspect(+id);
 }
 isEnemyKey(k){return false}
 stats(id){
  const e=this.C().enemies[id]||{},art=e.art??(/^\d+$/.test(id)?Number(id):null),c=(art&&!String(art).startsWith('data:')&&this.cardDb(art))||{};
  return {id:String(id),name:e.name||c.name||'Monster',art,atk:e.atk??c.atk??1000,def:e.def??c.defense??1000};
 }
 heroStats(id){
  const h=this.C().heroes[id]||{},art=h.art??(/^\d+$/.test(id)?Number(id):null),c=(art&&!String(art).startsWith('data:')&&this.cardDb(art))||{};
  return {id:String(id),name:h.name||c.name||'Hero',art,lp:h.lp??8000,maxLp:h.lp??8000,atk:h.atk??c.atk??2000,def:h.def??c.defense??2000,energy:h.energy??3,draw:h.draw??5};
 }
 sfx(kind){const s=SFX[kind];if(s)try{this.sound(s[0],s[1])}catch{}}
 describe(k){return this.battle&&this.page==='battle'?this.battle.describe(k):describeFor(k,this.run?.hero||this.heroStats(this.heroId()))}
 relicInfo(id){const r=this.C().relics[id];return r?`${r.name}: ${relicText(id)}`:''}
 heroIds(){const H=this.C().heroes;return Object.keys(H).filter(k=>!H[k].hidden).sort((a,b)=>(H[a].order??99)-(H[b].order??99))}
 heroId(){const ids=this.heroIds();return ids.includes(this.chosenHero)?this.chosenHero:ids[0]}

 // ---- Saving: the run, the page and its data, and the duel in progress. ----
 progress(){const c=this.load()||{};return {save:typeof c.save==='string'?c.save:'',runs:c.runs|0,clears:c.clears|0,bestFloor:c.bestFloor|0,meta:typeof c.meta==='string'?c.meta:''}}
 meta(){const pr=this.progress();try{const m=JSON.parse(pr.meta||'{}')||{};return {xp:m.xp&&typeof m.xp==='object'?m.xp:{},asc:m.asc&&typeof m.asc==='object'?m.asc:{},history:Array.isArray(m.history)?m.history:[],acts:Math.max(1,Math.min(ERAS.length,(m.acts|0)||(pr.clears>0?2:1)))}}catch{return {xp:{},asc:{},history:[],acts:pr.clears>0?2:1}}}
 // Era acts (user, 2026-12-09): saves from before the acts that already cleared a climb start with Act 2 open. A climb goes through the eras unlocked so far, Act 1 Duel Monsters, then GX, 5D's and
 // ZEXAL. Clearing a climb that went through every unlocked act opens the next era. The player may choose fewer acts.
 actsOf(m=this.meta()){return Math.max(1,Math.min(m.acts,this.chosenActs??m.acts))}
 eraName(act){return `Act ${act} · ${ERAS[act-1]?.name||''}`}
 totalFloor(cleared){const r=this.run,act=r.act||1;return (act-1)*(MAP_ROWS+1)+(cleared?MAP_ROWS+1:this.floorOf())}
 heroLevel(id,m=this.meta()){const x=m.xp[id]|0;return XP_LEVELS.filter(t=>x>=t).length}
 // Cards, relics and consumables of this hero's pool that its level has not unlocked yet.
 lockedFor(id,lv=this.heroLevel(id)){const C=this.C(),out=[];for(const sec of ['cards','relics','items'])for(const [k,d] of Object.entries(C[sec]||{}))if(d.unlock>lv&&(!d.pool?.length||d.pool.includes(String(id))))out.push(k);return out}
 unlockNames(id,lv){const C=this.C(),out=[];for(const sec of ['cards','relics','items'])for(const d of Object.values(C[sec]||{}))if(d.unlock===lv&&(!d.pool?.length||d.pool.includes(String(id))))out.push(d.name);return out}
 climbsDone(pr=this.progress()){return pr.runs+pr.clears}
 heroOpen(id,pr=this.progress()){const n=this.C().heroes[id]?.unlockRuns|0;return this.climbsDone(pr)>=n}
 ascMax(id,m=this.meta()){return Math.min(10,m.asc[id]|0)}
 ascOf(id){return Math.max(0,Math.min(this.ascMax(id),this.chosenAsc?.[id]??this.ascMax(id)))}
 ascMult(tier){const a=this.run?.asc|0,era=ERAS[(this.run?.act||1)-1]||ERAS[0];let lp=tier==='event'?1:tier==='boss'?era.bossLp:era.lpMult,atk=tier==='event'?1:tier==='boss'?era.bossAtk:era.atkMult;if(tier==='elite'){if(a>=1)lp*=1.15;if(a>=3)atk*=1.1}else if(tier==='boss'){if(a>=7){lp*=1.15;atk*=1.1}}else if(tier!=='event'){if(a>=2)lp*=1.1;if(a>=4)atk*=1.1}return {lpMult:lp,atkMult:atk}}
 score(cleared){const r=this.run,a=r.asc|0,floor=this.totalFloor(cleared),bosses=(r.bosses|0)+(cleared?1:0);const parts=[['Floors climbed',floor*10],['Duels won',(r.won|0)*10],['Strong duels won',(r.elites|0)*25]];if(bosses)parts.push([bosses>1?`Bosses defeated (${bosses})`:'Boss defeated',250*bosses]);const base=parts.reduce((t,[,n])=>t+n,0),total=Math.round(base*(1+.1*a));if(a)parts.push([`Ascension ${a} (+${a*10}%)`,total-base]);return {parts,total}}
 snapshot(){
  if(!this.run||['lost','cleared','intro'].includes(this.page))return '';
  const page=this.page==='battle'&&this.battle?.state.over?'map':this.page;
  return JSON.stringify({v:2,run:this.run,page,tier:this.tier,battle:page==='battle'?this.battle.snapshot():null,shop:page==='shop'?this.shop:null,treasure:page==='treasure'?this.treasure:null,event:page==='event'?this.eventId:null,reward:page==='reward'?this.reward:null,upgradeFrom:this.upgradeFrom||null});
 }
 save(now=false){if(!this.run||this.run.practice)return;const pr=this.progress(),save=this.snapshot();if(save===pr.save)return;this.store({...pr,save},now)}
 floorOf(){return this.run?.pos?Math.min(this.run.pos.row+1,MAP_ROWS+1):0}
 finishRun(cleared){
  if(this.run?.practice||!this.run)return;const pr=this.progress(),m=this.meta(),r=this.run,id=r.hero.id,a=r.asc|0;
  const {parts,total}=this.score(cleared),lv0=this.heroLevel(id,m),open0=this.heroIds().filter(h=>this.heroOpen(h,pr));
  m.xp[id]=(m.xp[id]|0)+total;const lv1=this.heroLevel(id,m);
  let ascUp=0,ascNeed=0;if(cleared&&a>=this.ascMax(id,m)&&a<10){if((r.acts||1)>=ASC_ACTS[a+1]){m.asc[id]=a+1;ascUp=a+1}else ascNeed=ASC_ACTS[a+1]}
  let eraUp=0;if(cleared&&(r.acts||1)>=m.acts&&m.acts<ERAS.length){m.acts++;eraUp=m.acts}
  m.history=[{hero:id,name:r.hero.name,asc:a,act:r.act||1,acts:r.acts||1,floor:cleared?MAP_ROWS+1:this.floorOf(),won:!!cleared,score:total,deck:r.deck.length,relics:r.relics.length,at:Date.now()},...m.history].slice(0,30);
  const next={save:'',runs:pr.runs+1,clears:pr.clears+(cleared?1:0),bestFloor:Math.max(pr.bestFloor,this.totalFloor(cleared)),meta:JSON.stringify(m)};
  const opened=this.heroIds().filter(h=>!open0.includes(h)&&this.heroOpen(h,next)).map(h=>this.heroStats(h).name);
  const unlocks=[];for(let l=lv0+1;l<=lv1;l++)unlocks.push(...this.unlockNames(id,l));
  this.result={parts,total,xp:m.xp[id],lv0,lv1,unlocks,ascUp,ascNeed,ascNext:a+1,eraUp,opened};
  this.store(next,true);
 }
 savedRun(){
  try{
   const d=JSON.parse(this.progress().save||'null');if(!d||d.v!==2||!d.run?.hero||!Array.isArray(d.run.deck)||!d.run.map?.rows)return null;
   if(d.run.deck.some(k=>!def(k))||d.run.relics.some(id=>!this.C().relics[id]))return null;return d;
  }catch{return null}
 }
 resume(){
  const d=this.savedRun();if(!d){this.toast('The saved climb could not be read (its cards or relics may have been deleted in the editor).');return}
  this.run=d.run;setLocked(this.lockedFor(d.run.hero.id));this.tier=d.tier;this.page=d.page;this.sel=null;this.view=null;this.busy=false;this.picks=[];this.upgradeFrom=d.upgradeFrom;
  if(d.page==='battle'){if(!d.battle)this.page='map';else this.battle=Battle.restore(d.battle);if(this.battle)this.battle.enemyInfo=id=>this.stats(id)}
  if(d.page==='shop')this.shop=d.shop;if(d.page==='treasure')this.treasure=d.treasure;if(d.page==='reward')this.reward=d.reward;
  if(d.page==='event'){this.eventId=d.event;if(!this.C().events[d.event])this.page='map'}
  if(!['map','battle','rest','upgrade','shop','treasure','event','reward'].includes(this.page))this.page='map';
  this.render();
 }

 // ---- Run flow ----
 newRun(){
  const id=this.heroId(),h=this.C().heroes[id];if(!h){this.toast('There is no hero. Make one in the editor.');return}
  if(!this.heroOpen(id)){const n=(h.unlockRuns|0)-this.climbsDone();this.toast(`${h.name} unlocks after ${n} more climb${n>1?'s':''}.`);return}
  const hero=this.heroStats(id),bosses=encountersOf('boss',1),asc=this.ascOf(id),first=!this.progress().runs,acts=this.actsOf();
  this.result=null;
  setLocked(this.lockedFor(id));
  if(asc>=6)hero.maxLp=hero.lp=Math.round(hero.maxLp*.9/50)*50;if(asc>=10)hero.lp=Math.round(hero.maxLp*.85/50)*50;
  this.run={hero,asc,deck:[...(h.deck||[])].filter(k=>def(k)),relics:[],coins:Math.max(0,(h.coins??100)-(asc>=9?50:0)),act:1,acts,bosses:0,map:makeMap(),pos:null,path:[],won:0,elites:0,boss:bosses.length?pick(bosses):null,items:[],itemChance:.4};
  if(asc>=8&&def('84970821'))this.run.deck.push('84970821');
  this.page='map';
  if(h.relic&&this.C().relics[h.relic])this.gainRelic(String(h.relic));
  if(!first&&this.C().events.blessing&&this.page==='map'){this.eventId='blessing';this.page='event'}
  this.render();this.save(true);
 }
 // ---- Consumables (like potions): a few slots, used in duels (or on the map if marked "anywhere"). ----
 itemSlots(){return 3+relicMod(this.run?.relics||[],'itemSlots',0)}
 items(){const r=this.run;if(!r)return [];r.items||=[];if(this.page==='battle'&&this.battle){const p=this.battle.state.player;p.items||=[];p.itemSlots??=this.itemSlots();return p.items}return r.items}
 gainItem(id){const r=this.run,list=this.items();if(!id||!this.C().items?.[id])return false;if(list.length>=this.itemSlots()){this.toast(`No room for ${this.C().items[id].name}: use or throw away a consumable first.`);return false}list.push(String(id));return true}
 itemArt(id,cls=''){const d=this.C().items?.[id];const a=d?.art??(/^\d+$/.test(id)?id:null);return `<span class="cl-relic-art ${cls}" style="background-image:url('${this.artUrl(a)}')"></span>`}
 itemStrip(){
  if(!this.run)return '';const list=this.items(),n=this.itemSlots();
  return `<div class="cl-items">${Array.from({length:n},(_,i)=>list[i]&&this.C().items?.[list[i]]?`<button class="${this.itemSel===i?'sel':''}" data-cl="item" data-i="${i}" title="${this.esc(this.C().items[list[i]].name)}">${this.itemArt(list[i])}</button>`:'<span class="cl-item-empty"></span>').join('')}</div>`;
 }
 itemDialog(i){
  const list=this.items(),id=list[i],d=this.C().items?.[id];if(!d)return;
  const inBattle=this.page==='battle'&&this.battle,b=this.battle;
  const usable=inBattle?b.canUseItem(i)&&!this.busy:!!d.anywhere&&!d.reviveOnly;
  this.dialog(d.name,`<div class="cl-inspect cl-item-info">${this.itemBody(id)}<div class="cl-choices">${usable?'<button class="primary" data-item-act="use">Use</button>':''}<button data-item-act="drop">Throw away</button></div></div>`);
  document.querySelector('#modal .cl-item-info')?.addEventListener('click',e=>{const a=e.target.closest('[data-item-act]')?.dataset.itemAct;if(!a)return;e.stopPropagation();this.closeDialog();
   if(a==='drop'){list.splice(i,1);this.itemSel=null;this.toast(`${d.name} thrown away.`);this.render();return}
   if(inBattle){if(b.itemNeedsTarget(id)&&b.alive().length>1){this.sel=null;this.itemSel=i;this.toast('Tap an enemy to use it.');this.render();return}void this.useItem(i,b.alive()[0]?.slot??null);return}
   list.splice(i,1);this.toast(`${d.name} used.`);if(!this.runOps(d.ops))this.render()});
 }
 async useItem(i,target){const b=this.battle;this.itemSel=null;const ev=b.useItem(i,target);if(!ev.length){this.render();return}if(!b.state.over)this.save();await this.playback(ev)}
 gainRelic(id){
  if(!id)return;id=String(id);this.run.relics.push(id);
  for(const t of this.C().relics[id]?.triggers||[])if(t.on==='pickup')this.runOps(t.ops);
 }
 relicTrigger(on){for(const id of this.run.relics)for(const t of this.C().relics[id]?.triggers||[])if(t.on===on)this.runOps(t.ops,`${this.C().relics[id].name}`)}
 // Ops outside a duel (events, relic pickups, rest and shop triggers). Ones needing a choice open a page or dialog
 // afterwards (the first one only); returns true if one did.
 runOps(ops,source=''){
  const r=this.run,h=r.hero,C=this.C();let next=null;
  for(const o of ops||[]){
   const n=Number(o.n)||0;
   switch(o.op){
    case 'coins':r.coins=Math.max(0,r.coins+n);break;
    case 'heal':h.lp=Math.min(h.maxLp,h.lp+(o.pct?Math.round(h.maxLp*o.pct/50)*50:n));this.sfx('heal');break;
    case 'loseLp':h.lp=Math.max(1,h.lp-n);this.sfx('damage');break;
    case 'maxLp':h.maxLp=Math.max(1,h.maxLp+n);if(n>0)h.lp+=n;h.lp=Math.min(h.lp,h.maxLp);break;
    case 'atk':h.atk=Math.max(0,h.atk+n);break;case 'def':h.def=Math.max(0,h.def+n);break;
    case 'energy':h.energy=Math.max(0,(h.energy??3)+n);break;case 'draw':h.draw=Math.max(1,(h.draw??5)+n);break;
    case 'relic':{const id=o.relic&&C.relics[o.relic]?String(o.relic):relicChoice(r.relics,Math.random,r.hero.id);if(id){this.gainRelic(id);this.toast(this.relicInfo(id))}break}
    case 'addCard':if(def(o.card))for(let k=0;k<(n||1);k++)r.deck.push(String(o.card)+(o.up?'+':''));break;
    case 'upgradeCard':if(o.random||o.all){const list=r.deck.map((k,i)=>i).filter(i=>canUpgrade(r.deck[i]));const take=o.all?list:list.sort(()=>Math.random()-.5).slice(0,o.random||1);for(const i of take)r.deck[i]=`${parseKey(r.deck[i]).id}+`;if(take.length)this.toast(`${take.length} card${take.length>1?'s':''} upgraded.`)}else next??=o;break;
    case 'item':for(let k=0;k<(n||1);k++){const id=o.item&&C.items?.[o.item]?String(o.item):itemChoice(Math.random,r.hero.id);if(!id||!this.gainItem(id))break;this.toast(`${C.items[id].name} gained.`)}break;
    case 'card':case 'removeCard':case 'fight':next??=o;break;
   }
  }
  if(!next)return false;
  if(next.op==='card'){this.tier='event';this.reward={coins:0,relic:null,cards:this.rewardCards(next.filter)};this.page='reward';this.render();return true}
  if(next.op==='upgradeCard'){this.upgradeFrom='event';this.page='upgrade';this.render();return true}
  if(next.op==='removeCard'){this.deckDialog('Remove a card',r.deck,i=>{const k=r.deck[i];r.deck.splice(i,1);this.closeDialog();this.toast(`${def(k).name} removed.`);this.leaveNode()});return true}
  if(next.op==='fight'){this.startFight(next.tier||(this.floorOf()>=6?'hard':'easy'),next.encounter);return true}
  return false;
 }
 rewardCards(filter){const n=3+relicMod(this.run.relics,'cardChoices',0);let cards=rewardChoices(this.run.hero.id,Math.random,n,this.upChance());if(filter?.type){const pool=ownPool(this.run.hero.id).filter(id=>this.C().cards[id].type===filter.type);cards=pool.sort(()=>Math.random()-.5).slice(0,n)}return cards}
 enter(row,col){
  const r=this.run;
  if(row==null){r.pos={row:MAP_ROWS,col:0,type:'boss'};r.path.push('boss');return this.startFight('boss',r.boss)}
  const n=r.map.rows[row].find(x=>x.col===col);r.pos={row,col,type:n.type};r.path.push(`${row}:${col}`);
  if(n.type==='duel')return this.startFight(row>=5?'hard':'easy');
  if(n.type==='elite')return this.startFight('elite');
  if(n.type==='rest'){this.page='rest';this.render();this.relicTrigger('rest');return}
  if(n.type==='shop'){this.shop=this.makeShop();this.page='shop';this.relicTrigger('shop');return this.render()}
  if(n.type==='treasure'){this.treasure=relicChoice(r.relics,Math.random,r.hero.id);this.page='treasure';return this.render()}
  if(n.type==='event'){
   const evs=Object.entries(this.C().events).filter(([,e])=>{const f=e.floors;if(e.start)return false;return !f||(row+1>=(f[0]||1)&&row+1<=(f[1]||99))}).map(([k])=>k);
   if(!evs.length||Math.random()<.4){this.toast('An ambush!');return this.startFight(row>=5?'hard':'easy')}
   this.eventId=pick(evs);this.page='event';return this.render();
  }
 }
 startFight(tier,encKey=null){
  const C=this.C(),act=this.run.act||1;let pool=encountersOf(tier,act);if(!pool.length)pool=encountersOf('easy',act);if(!pool.length)pool=Object.keys(C.encounters);
  const key=encKey&&C.encounters[encKey]?encKey:pick(pool),enc=C.encounters[key];
  if(!enc){this.toast('No encounters exist. Make one in the editor.');this.page='map';return this.render()}
  this.tier=tier;
  this.run.items||=[];this.itemSel=null;
  this.battle=new Battle({hero:{...this.run.hero},deck:this.run.deck,relics:this.run.relics,items:this.run.items,itemSlots:this.itemSlots(),enemyInfo:id=>this.stats(id),enemies:enc.enemies.filter(id=>C.enemies[id]||/^\d+$/.test(id)).map(id=>({...this.stats(id),...(this.run.practice?{}:this.ascMult(tier))}))});
  this.sel=null;this.view=null;this.picks=[];this.page='battle';
  const ev=this.battle.start();this.sfx('turn');this.render();
  const shown=ev.filter(e=>['relic','power','stat','block'].includes(e.kind));if(shown.length)void this.playback(shown);
 }
 afterFight(){
  const b=this.battle,s=b.state,r=this.run;
  if(r.practice){this.toast(s.over==='won'?'Test fight won.':'Test fight lost.');this.run=null;this.battle=null;this.page='intro';this.openEditor();return}
  if(s.over==='lost'){this.finishRun(false);this.page='lost';this.render();return}
  r.hero.lp=s.player.lp;r.hero.maxLp=s.player.maxLp;r.won++;if(this.tier==='elite')r.elites=(r.elites|0)+1;r.items=[...(s.player.items||[])];
  if(this.tier==='boss'&&(r.act||1)<(r.acts||1)){this.nextAct();return}
  if(this.tier==='boss'){this.finishRun(true);this.page='cleared';this.render();return}
  let coins=between(COINS[this.tier==='elite'?'elite':'duel']);coins=Math.round(coins*relicMod(r.relics,'coinMult',1)/5)*5+(s.coins||0);
  r.coins+=coins;
  const relic=this.tier==='elite'?relicChoice(r.relics,Math.random,r.hero.id):null;if(relic)this.gainRelic(relic);
  // Consumable drop: 40% at first, +10% after a miss and -10% after a drop (elites roll twice as easily).
  let item=null;r.itemChance??=.4;if(Math.random()<Math.min(1,r.itemChance*(this.tier==='elite'?2:1))){item=itemChoice(Math.random,r.hero.id);r.itemChance=Math.max(.1,r.itemChance-.1)}else r.itemChance=Math.min(.9,r.itemChance+.1);
  this.reward={coins,relic,item,cards:this.rewardCards()};
  this.page='reward';this.render();
 }
 // An act's boss is beaten and another act follows: heal (all missing LP, 75% of it from Ascension 5), get coins, a
 // relic and a choice of rare cards (uncommon while rares are locked), then a new map with the next era's opponents and boss.
 nextAct(){
  const r=this.run,C=this.C();r.bosses=(r.bosses|0)+1;r.act=(r.act||1)+1;
  const miss=r.hero.maxLp-r.hero.lp,heal=Math.round(miss*((r.asc|0)>=5?.75:1)/50)*50;r.hero.lp=Math.min(r.hero.maxLp,r.hero.lp+heal);
  const bosses=encountersOf('boss',r.act);r.boss=bosses.length?pick(bosses):r.boss;r.map=makeMap();r.pos=null;r.path=[];
  const coins=Math.round(between([280,340])*relicMod(r.relics,'coinMult',1)/5)*5;r.coins+=coins;
  const relic=relicChoice(r.relics,Math.random,r.hero.id);if(relic)this.gainRelic(relic);
  const n=3+relicMod(r.relics,'cardChoices',0),own=ownPool(r.hero.id),mix=q=>own.filter(k=>C.cards[k].rarity===q).sort(()=>Math.random()-.5);
  const rares=[...mix('rare'),...mix('uncommon')].slice(0,n); // rare cards first, topped up with uncommons while rares are still locked
  this.tier='act';this.reward={coins,relic,item:null,heal,cards:rares.length?rares:this.rewardCards()};
  this.page='reward';this.render();this.save(true);
 }
 // Rewards come upgraded more often higher up: none below floor 5, 15% on floors 5-8, 30% from floor 9.
 upChance(){const f=this.floorOf();return this.tier==='elite'?.3:f>=9?.3:f>=5?.15:0}
 makeShop(){
  const C=this.C(),pool=ownPool(this.run.hero.id),shared=sharedPool(this.run.hero.id).filter(id=>!pool.includes(id)),off=(1-relicMod(this.run.relics,'shopDiscount',0))*((this.run.asc|0)>=9?1.1:1);
  const byRar=rar=>{const p=pool.filter(id=>C.cards[id].rarity===rar);return p.length?pick(p):null};
  const price=n=>Math.round(n*off*(.9+Math.random()*.2)/5)*5;
  const cards=[...new Set(['common','common','uncommon','uncommon','rare'].map(byRar).filter(Boolean))].map(id=>({id,price:price(SHOP_PRICES[C.cards[id].rarity]),sold:false}));
  // Two shared cards (no hero badge), like Slay the Spire's colorless slots: a bit pricier, the only steady way to get them.
  const sh=[...shared].sort(()=>Math.random()-.5);for(const rar of ['uncommon','rare']){const id=sh.find(x=>C.cards[x].rarity===rar&&!cards.some(c=>c.id===x))||sh.find(x=>!cards.some(c=>c.id===x));if(id)cards.push({id,price:price(SHOP_PRICES[C.cards[id].rarity]*1.2),sold:false,shared:true})}
  const relics=[];for(let k=0;k<2;k++){const id=relicChoice([...this.run.relics,...relics.map(x=>x.id)],Math.random,this.run.hero.id);if(id)relics.push({id,price:price(SHOP_PRICES.relic[C.relics[id].rarity]||250),sold:false})}
  const items=[];for(let k=0;k<3;k++){const id=itemChoice(Math.random,this.run.hero.id);if(id)items.push({id,price:price(ITEM_PRICES[C.items[id].rarity]||60),sold:false})}
  return {cards,relics,items,removed:false,removePrice:Math.round(SHOP_PRICES.remove*off)};
 }
 leaveNode(){this.upgradeFrom=null;this.page='map';this.render()}

 // ---- Rendering ----
 render(){
  if(this.dead||!this.active()||this.editor)return;
  if(this.page==='battle'){const m=this.look()?.mat||'';if(m!==this.matShown){this.matShown=m;if(m)this.root.style.setProperty('--cl-mat',`url("${m}")`);else this.root.style.removeProperty('--cl-mat')}}
  // Tell mobile.js when the page or the duel changes (duel music and its now-playing label).
  if(this.page!==this.pageShown||this.battle!==this.battleShown){this.pageShown=this.page;this.battleShown=this.battle;try{this.onPage(this.page,this.page==='battle'&&this.battle?{enemy:this.battle.state.enemies[0]?.id,tier:this.tier}:null)}catch(e){console.error(e)}}
  const pages={battle:'battleMarkup',reward:'rewardMarkup',map:'mapMarkup',rest:'restMarkup',upgrade:'upgradeMarkup',shop:'shopMarkup',treasure:'treasureMarkup',event:'eventMarkup',lost:'endMarkup',cleared:'endMarkup',intro:'introMarkup'};
  // Keep the hero strip's and the intro page's scroll position across re-renders (tapping a hero re-renders the page).
  const keepX=this.root.querySelector('.cl-heroes')?.scrollLeft,keepY=this.root.querySelector('.climb-intro')?.scrollTop;
  this.root.innerHTML=`<div class="climb climb-${this.page}">${this[pages[this.page]||'introMarkup']()}</div>`;
  if(this.page==='intro'){const h=this.root.querySelector('.cl-heroes'),c=this.root.querySelector('.climb-intro');
   if(h&&keepX!=null)h.scrollLeft=keepX;else if(h){const on=h.querySelector('.on');if(on)h.scrollLeft=on.offsetLeft-(h.clientWidth-on.offsetWidth)/2}
   if(c&&keepY!=null)c.scrollTop=keepY}
  if(!this.busy)this.save();
  if(this.page==='map')this.scrollMap();
  if(this.page==='battle')this.fitBars();
  if(this.page==='battle'&&innerWidth<=760&&!ClimbUI.swipeTold){ClimbUI.swipeTold=true;this.toast('Tip: swipe a card up to play it. Long-press for the full card.')}
 }
 relicStrip(){
  if(!this.run)return '';const b=this.page==='battle'?this.battle:null;
  return `<div class="cl-relics">${this.run.relics.map(id=>{const t=(this.C().relics[id]?.triggers||[]).findIndex(t=>t.every>1),cnt=b&&t>=0?Object.entries(b.state.counters).find(([k])=>k.startsWith(`${id}:${t}:`))?.[1]:null;return `<button data-cl="relic" data-id="${id}" title="${this.esc(this.relicInfo(id))}">${this.relicArt(id)}${cnt?`<i>${cnt}</i>`:''}</button>`}).join('')}${this.itemStrip()}</div>`;
 }
 topbar(title,help=false,extra=''){
  const r=this.run,inBattle=this.page==='battle';
  const stats=r?`<span class="cl-stat lp"><b>${inBattle?(this.view?.player[0]??this.battle.state.player.lp):r.hero.lp}</b>/${inBattle?this.battle.state.player.maxLp:r.hero.maxLp}</span><span class="cl-stat coins"><img src="assets/ui/coins.png" alt="Coins"><b>${r.coins}</b></span>`:'';
  return `<header class="cl-top"><h2>${this.esc(title)}</h2><div class="cl-tools">${extra}${stats}${r?`<button data-cl="deck">Deck ${r.deck.length}</button>`:''}${help?'<button data-cl="help" aria-label="How the climb works">?</button>':''}${inBattle&&this.songOn()?'<button class="cl-song" data-cl="song" aria-label="Song playing">♪</button>':''}<button data-cl="exit" aria-label="Leave">✕</button></div></header>${this.relicStrip()}`;
 }
 introMarkup(){
  const C=this.C(),ids=this.heroIds(),id=this.heroId(),h=id?this.heroStats(id):null,hd=C.heroes[id]||{};
  const pr=this.progress(),m=this.meta();
  const choose=ids.length>1?`<div class="cl-heroes">${ids.map(k=>{const open=this.heroOpen(k,pr);return `<button class="${k===id?'on':''} ${open?'':'locked'}" data-cl="hero" data-id="${this.esc(k)}">${this.art(this.heroStats(k).art)}${open?this.heroBadge(k):''}<small>${open?this.esc(this.heroStats(k).name):'Locked'}</small>${open&&this.ascMax(k,m)?`<em>A${this.ascMax(k,m)}</em>`:''}</button>`}).join('')}</div>`:'';
  const pack=Object.values(this.custom||{}).some(v=>v&&typeof v==='object'&&Object.keys(v).length);
  const editor=`<button class="cl-editor-top${pack?' on':''}" data-cl="editor" title="${pack?'Editor · custom pack on':'Editor'}">✎ Editor</button>`;
  return `${this.topbar("Labyrinth Run",true,editor)}<section class="cl-intro">${choose}<div class="cl-hero-card">${h?this.art(h.art):''}${id?this.heroBadge(id):''}</div><div class="cl-intro-text"><div class="cl-intro-head"><h3>${this.esc(h?.name||'No hero')}</h3>${h?`<p class="cl-statline"><b>LP</b> ${h.lp} · <b>ATK</b> ${h.atk} · <b>DEF</b> ${h.def}<br>${h.energy} energy · ${h.draw} cards a turn</p>`:''}${hd.text?`<p class="cl-herotext">${this.esc(hd.text)}</p>`:''}${hd.mechanics?.length?`<div class="cl-mechs">${hd.mechanics.map((m,i)=>`<button class="cl-core" data-cl="core-info" data-i="${i}">${this.esc(m.name)}</button>`).join('')}</div>`:''}</div><div class="cl-intro-body">${id?this.progressMarkup(id,pr,m):''}${this.introSave(true)}</div></div></section><div class="cl-dock">${id?`<div class="cl-intro-links"><button data-cl="view-deck">Deck · ${(hd.deck||[]).length}</button><button data-cl="view-pool">Card pool</button>${pr.runs?'<button data-cl="history">History</button>':''}</div>`:''}${this.introSave(false)}</div>`;
 }
 // The long explanation of the climb, behind the "?" button on the hero select (user, 2026-12-08: "everything should fit in one page").
 helpMarkup(){
  const C=this.C(),id=this.heroId(),h=id?this.heroStats(id):null,hd=C.heroes[id]||{};
  const relic=hd.relic&&C.relics[hd.relic]?`<li>${this.esc(h?.name||'This hero')} starts with <b>${this.esc(C.relics[hd.relic].name)}</b>: ${this.esc(relicText(String(hd.relic)))}</li>`:'';
  const boss=encountersOf('boss',1).map(k=>C.encounters[k].enemies.map(e=>this.stats(e).name).join(' & ')).join(' or ');
  return `<div class="cl-help"><p>Climb 12 floors with a deck of Spells and Traps, then face ${this.esc(boss||'the boss')}. Clearing the climb opens the next era: Act 2 (GX), Act 3 (5D's), Act 4 (ZEXAL), Act 5 (ARC-V) and Act 6 (VRAINS), each with its own map, opponents and boss. Choose your path on the map: duels, strong duels that drop a relic, rest sites, shops, treasure and the unknown.</p><ul><li>Card damage is a share of your <b>ATK</b> and block a share of your <b>DEF</b>, shown on each card (e.g. "650 damage (25% of ATK)"). Raising ATK or DEF makes every such card stronger.</li><li>You get your energy and cards each turn. Block lasts until your next turn.</li><li>Traps are Set face-down and trigger on their event, usually the next enemy attack.</li><li>Enemies show their next move above their card. Tap it to see what it means.</li><li>Every hero plays its own way: the buttons under its text name its mechanics and the cards built around them. Duel rewards offer only your hero's own cards; shared cards (no badge) are sold in the shop.</li><li>On a phone, swipe a hand card up to play it and long-press a card for its full text.</li>${relic}</ul><p class="cl-note">Heroes level up from the points of each climb and unlock new cards. Clearing a climb unlocks Ascension, a harder mode; higher levels need longer climbs (Ascension 3 needs 2 acts, up to Ascension 10 with all 6).</p></div>`;
 }
 // The hero's level and next unlocks, its Ascension choice, or how to unlock it.
 progressMarkup(id,pr,m){
  const h=this.C().heroes[id];
  if(!this.heroOpen(id,pr)){const n=(h.unlockRuns|0)-this.climbsDone(pr);return `<p class="cl-lock">Locked: finish ${n} more climb${n>1?'s':''} to unlock (a cleared climb counts twice).</p>`}
  const xp=m.xp[id]|0,lv=this.heroLevel(id,m),next=XP_LEVELS[lv],prev=XP_LEVELS[lv-1]||0,names=lv<XP_LEVELS.length?this.unlockNames(id,lv+1):[];
  const bar=`<div class="cl-xp"><i style="width:${next?Math.round(100*(xp-prev)/(next-prev)):100}%"></i><span>Level ${lv}/${XP_LEVELS.length} · ${next?`${xp} / ${next} points`:`${xp} points · all unlocked`}</span></div>`;
  const amax=this.ascMax(id,m),a=this.ascOf(id);
  const step=(lbl,val,dn,upk,offDn,offUp)=>`<div class="cl-step"><span>${lbl}</span><button data-cl="${dn}" ${offDn?'disabled':''} aria-label="Lower ${lbl}">−</button><b>${val}</b><button data-cl="${upk}" ${offUp?'disabled':''} aria-label="Raise ${lbl}">+</button></div>`;
  const asc=amax?step('Ascension',a,'asc-down','asc-up',a<=0,a>=amax):'';
  const ascNote=amax?`${a?`<details class="cl-asc-more"><summary>Ascension ${a}: ${a} change${a>1?'s':''}</summary><ol class="cl-asc-list">${ASCENSION.slice(0,a).map(t=>`<li>${this.esc(t)}</li>`).join('')}</ol></details>`:''}${amax<10?`<p class="cl-note">A${amax+1} unlocks: clear A${amax} in ${ASC_ACTS[amax+1]>1?`${ASC_ACTS[amax+1]}+ acts`:'any climb'}${ASC_ACTS[amax+1]>m.acts?` (unlock ${ASC_ACTS[amax+1]-m.acts} more era${ASC_ACTS[amax+1]-m.acts>1?'s':''} first)`:''}.</p>`:''}`:`<p class="cl-note">Clear the climb with ${this.esc(h.name)} to unlock Ascension 1.</p>`;
  const ma=m.acts,na=this.actsOf(m),acts=ma>1?step('Acts',na,'acts-down','acts-up',na<=1,na>=ma):'';
  const actNote=`<p class="cl-note">${ma>1?ERAS.slice(0,na).map(e=>e.name).join(' → '):'Duel Monsters'}${na<ma?'':ma<ERAS.length?` · clear ${ma>1?`all ${ma}`:'the climb'} to unlock ${ERAS[ma].name}`:''}</p>`;
  return `${bar}${names.length?`<p class="cl-note">Next level: ${this.esc(names.join(', '))}</p>`:''}${asc||acts?`<div class="cl-runset">${asc}${acts}</div>`:''}${actNote}${ascNote}`;
 }
 historyDialog(){
  const m=this.meta();if(!m.history.length){this.toast('No climbs yet.');return}
  const rows=m.history.map(x=>`<li class="${x.won?'won':''}"><b>${this.esc(x.name)}</b>${x.asc?` · A${x.asc}`:''}<span>${x.acts>1?`${x.acts} acts · `:''}${x.won?'Cleared':`${x.act>1?`Act ${x.act} · `:''}Floor ${x.floor}`} · ${x.score} points · ${x.deck} cards · ${x.relics} relics</span><small>${new Date(x.at).toLocaleDateString()}</small></li>`).join('');
  this.dialog('Climb history',`<ol class="cl-history">${rows}</ol>`);
 }
 // info: the climb records and a saved climb (in the page); otherwise the buttons (in the floating dock at the bottom,
 // user, 2026-12-09: "have the start and other buttons be floating at the bottom").
 introSave(info=false){
  const d=this.savedRun(),pr=this.progress();
  const stats=pr.runs?`<p class="cl-note">${pr.runs} climb${pr.runs>1?'s':''} · ${pr.clears} cleared · best floor ${pr.bestFloor>MAP_ROWS?(pr.bestFloor>MAP_ROWS+1?`${pr.bestFloor} (all acts)`:'Boss'):pr.bestFloor||'–'}</p>`:'';
  if(info)return `${stats}${d?(r=>`<div class="cl-saved"><b>Climb in progress · ${this.esc(r.hero.name)}</b><span>${(r.acts||1)>1?`Act ${r.act||1} · `:''}Floor ${r.pos?Math.min(r.pos.row+1,MAP_ROWS):0} ${d.page==='battle'?'in a duel':d.page==='map'?'on the map':NODE[r.pos?.type]||''} · LP ${d.battle?d.battle.player.lp:r.hero.lp} / ${r.hero.maxLp} · ${r.deck.length} cards · ${r.relics.length} relics</span></div>`)(d.run):''}`;
  if(!d)return `<button class="primary" data-cl="new" ${this.heroOpen(this.heroId(),pr)?'':'disabled'}>Start the climb${[this.actsOf()>1?`${this.actsOf()} acts`:'',this.ascOf(this.heroId())?`Ascension ${this.ascOf(this.heroId())}`:''].filter(Boolean).length?` (${[this.actsOf()>1?`${this.actsOf()} acts`:'',this.ascOf(this.heroId())?`Ascension ${this.ascOf(this.heroId())}`:''].filter(Boolean).join(', ')})`:''}</button>`;
  return `<div class="cl-choices"><button class="primary" data-cl="continue">Continue</button><button data-cl="new">New climb</button><button data-cl="abandon">Abandon</button></div>`;
 }
 // The map: floor 1 at the bottom, the boss on top.
 mapMarkup(){
  const r=this.run,map=r.map,ROW=74,H=MAP_ROWS*ROW+200;
  const can=new Set(reachable(map,r.pos).map(x=>x.join(':'))),visited=new Set(r.path);
  // Labyrinth Run (user, 2026-12-09: "redesign the map to be more fitting to the theme"): rooms sit on a straight grid
  // and are joined by stone corridors drawn in one SVG whose x is in % of the width. Each link is its own straight
  // corridor, up or diagonally up (user, 2026-12-09: the old up-across-up corridors merged into bars across a floor,
  // so "it looks like I can go from one to the other side").
  const Y=row=>H-40-row*ROW;
  const P=(row,col)=>({x:(col+.5)/MAP_COLS*100,dx:0,y:Y(row)});
  const bossTop=Y(MAP_ROWS-1)-190,bossP={x:50,dx:0,y:bossTop+120};
  let floor='',lit='',open='';
  for(const row of map.rows)for(const n of row){
   const a=P(n.row,n.col),k=`${n.row}:${n.col}`;
   const ends=n.row===MAP_ROWS-1?[[bossP,'boss']]:n.next.map(c=>[P(n.row+1,c),`${n.row+1}:${c}`]);
   for(const [b,bk] of ends){const d=`M${a.x} ${a.y}L${b.x} ${b.y}`;floor+=d;if(visited.has(k)&&visited.has(bk))lit+=d;else if(r.pos&&r.pos.row===n.row&&r.pos.col===n.col&&can.has(bk))open+=d}
  }
  const svg=`<svg class="cl-corridors" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="wall" d="${floor}"/><path class="floor" d="${floor}"/><path class="open" d="${open}"/><path class="lit" d="${lit}"/></svg>`;
  const marks=Array.from({length:MAP_ROWS},(_,i)=>`<span class="cl-floor-mark ${r.pos&&r.pos.row===i?'on':''}" style="top:${Y(i)}px">${i+1}</span>`).join('')+`<span class="cl-floor-mark exit" style="top:${bossTop-16}px">Exit gate</span>`;
  const lines=svg+marks;
  const nodes=map.rows.flat().map(n=>{const p=P(n.row,n.col),k=`${n.row}:${n.col}`,here=r.pos&&r.pos.row===n.row&&r.pos.col===n.col;
   return `<button class="cl-node t-${n.type} ${can.has(k)?'can':''} ${visited.has(k)?'visited':''} ${here?'here':''}" style="left:calc(${p.x}% + ${p.dx}px);top:${p.y}px" data-cl="${can.has(k)?'go':'node-info'}" data-row="${n.row}" data-col="${n.col}" data-type="${n.type}" aria-label="${NODE[n.type]}">${ICON[n.type]}</button>`}).join('');
  const bossCan=can.has('boss'),bossId=this.C().encounters[r.boss]?.enemies?.[0];
  const boss=`<button class="cl-node t-boss ${bossCan?'can':''}" style="left:50%;top:${bossTop}px" data-cl="${bossCan?'go-boss':'node-info'}" data-type="boss">${bossId?this.art(this.stats(bossId).art):ICON.elite}</button>`;
  const legend=Object.entries(NODE).filter(([k])=>k!=='boss').map(([k,v])=>`<span class="t-${k}">${ICON[k]}${v}</span>`).join('');
  // The hero's token (user, 2026-12-10: "a small icon of the chosen monster moving"): it stands on the current room, below
  // the first floor before the climb starts, and walks from where it stood last time (scrollMap moves it).
  const tTo=r.pos?P(r.pos.row,r.pos.col):{x:50,y:H-4},tFrom=this.tokenAt&&this.tokenAt.act===(r.act||1)?this.tokenAt:tTo;this.tokenAt={...tTo,act:r.act||1};
  const token=`<span class="cl-token" style="left:${tFrom.x}%;top:${tFrom.y}px" data-x="${tTo.x}" data-y="${tTo.y}">${this.art(this.heroStats(r.hero.id).art,'',r.hero.name)}</span>`;
  return `${this.topbar(`${(r.acts||1)>1?`Act ${r.act||1} · `:''}${r.pos?`Floor ${Math.min(r.pos.row+1,MAP_ROWS)} / ${MAP_ROWS}`:`${tr(ERAS[(r.act||1)-1]?.name||'')}: ${tr('Choose an entrance')}`}`)}<section class="cl-map-wrap"><div class="cl-map" style="height:${H}px">${lines}${nodes}${boss}${token}</div></section><div class="cl-legend">${legend}</div>`;
 }
 scrollMap(){const t=this.root.querySelector('.cl-node.can')||this.root.querySelector('.cl-node.here');t?.scrollIntoView({block:'center'});this.drawEdges();
  const tk=this.root.querySelector('.cl-token');if(tk)setTimeout(()=>{tk.style.left=tk.dataset.x+'%';tk.style.top=tk.dataset.y+'px'},60)}
 drawEdges(){
  const map=this.root.querySelector('.cl-map');if(!map)return;const w=map.clientWidth;
  for(const e of map.querySelectorAll('.cl-edge')){
   const cs=e.style,px=v=>{const m=/calc\(([-\d.]+)% \+ ([-\d.]+)px\)/.exec(v);return m?w*m[1]/100+ +m[2]:parseFloat(v)};
   const x1=px(cs.getPropertyValue('--x1')),y1=parseFloat(cs.getPropertyValue('--y1')),x2=px(cs.getPropertyValue('--x2')),y2=parseFloat(cs.getPropertyValue('--y2'));
   const len=Math.hypot(x2-x1,y2-y1),ang=Math.atan2(y2-y1,x2-x1);
   Object.assign(e.style,{left:`${x1}px`,top:`${y1}px`,width:`${len}px`,transform:`rotate(${ang}rad)`});
  }
 }
 rewardMarkup(){
  const rw=this.reward,C=this.C();
  const cards=rw.cards.filter(k=>def(k)).map(k=>this.cardChoice(k,`data-cl="take" data-id="${this.esc(k)}"`)).join('');
  const title=this.tier==='act'?`${this.eraName((this.run.act||2)-1)} cleared`:this.tier==='elite'?'Strong duel won':this.tier==='event'?'Choose a card':'Duel won';
  return `${this.topbar(title)}<section class="cl-rewards"><div class="cl-gains">${this.tier==='act'?`<p class="cl-note">Next: ${this.esc(this.eraName(this.run.act))}.${rw.heal?` You healed ${rw.heal} LP.`:''}</p>`:''}${rw.coins?`<span><img src="assets/ui/coins.png" alt="">+${rw.coins} coins</span>`:''}${rw.relic&&C.relics[rw.relic]?`<button class="cl-gain-relic" data-cl="relic" data-id="${rw.relic}">${this.relicArt(rw.relic)}<span><b>${this.esc(C.relics[rw.relic].name)}</b><small>${this.esc(relicText(rw.relic))}</small></span></button>`:''}${rw.item&&C.items?.[rw.item]?`<button class="cl-gain-relic cl-gain-item" data-cl="take-item">${this.itemArt(rw.item)}<span><b>${this.esc(C.items[rw.item].name)}</b><small>${this.esc(itemText(rw.item,this.run.hero))}</small><em><span class="cl-tag">Consumable</span> tap for details</em></span></button>`:''}</div><p>Add a card to your deck:</p><div class="cl-reward-row">${cards||'<p>No cards to offer.</p>'}</div><button data-cl="skip">Skip</button></section>`;
 }
 cardChoice(k,attrs,extra=''){const c=def(k);return `<button class="cl-reward ${c.type} ${c.rarity} ${c.up?'up':''}" ${attrs} data-cl-card="${this.esc(keyOf(k))}">${this.cardImg(k)}${this.themeBadge(c)}${c.up?'<span class="cl-up">+</span>':''}<b>${this.esc(c.name)}</b><span class="cl-cost">${c.cost}</span><small>${this.esc(this.describe(k))}</small><em>${c.rarity}</em>${extra}</button>`}
 restHeal(){const h=this.run.hero;return Math.min(h.maxLp-h.lp,Math.round(h.maxLp*.3*relicMod(this.run.relics,'restHealMult',1)*((this.run.asc|0)>=5?.75:1)/50)*50)}
 restMarkup(){
  const h=this.run.hero;
  return `${this.topbar('Rest site')}<section class="cl-node-page"><div class="cl-node-art">${this.art(84257639)}</div><p>LP ${h.lp} / ${h.maxLp}</p><div class="cl-choices"><button class="primary" data-cl="rest-heal">Rest<small>Gain ${this.restHeal()} LP</small></button><button class="primary" data-cl="rest-train">Train<small>ATK +200 and DEF +150 for the climb</small></button><button class="primary" data-cl="rest-upgrade" ${this.run.deck.some(canUpgrade)?'':'disabled'}>Upgrade<small>Improve one card for the climb</small></button></div></section>`;
 }
 upgradeMarkup(){
  const seen=new Set();
  const list=this.run.deck.map((k,i)=>({k,i})).filter(({k})=>canUpgrade(k)&&!seen.has(k)&&seen.add(k));
  return `${this.topbar('Upgrade a card')}<section class="cl-rewards"><p>Choose a card. Its + version replaces it for the rest of the climb.</p><div class="cl-upgrade-list">${list.map(({k,i})=>{const c=def(k),u=def(`${c.id}+`);return `<button class="cl-upgrade" data-cl="do-upgrade" data-i="${i}" data-cl-card="${this.esc(k)}">${this.cardImg(k)}<span><b>${this.esc(c.name)}</b><small>${this.esc(this.describe(k))}</small><b class="to">→ ${this.esc(u.name)}${u.cost!==c.cost?` · cost ${u.cost}`:''}</b><small>${this.esc(this.describe(`${c.id}+`))}</small></span></button>`}).join('')||'<p>No card can be upgraded.</p>'}</div><button data-cl="${this.upgradeFrom==='event'?'leave':'rest-back'}">${this.upgradeFrom==='event'?'Skip':'Back'}</button></section>`;
 }
 shopMarkup(){
  const sh=this.shop,c=this.run.coins,C=this.C(),rp=sh.removePrice??SHOP_PRICES.remove;
  const price=p=>`<span class="cl-price ${p>c?'short':''}"><img src="assets/ui/coins.png" alt="">${p}</span>`;
  const row=sharedRow=>sh.cards.map((x,i)=>x.sold||!def(x.id)||!!x.shared!==sharedRow?'':this.cardChoice(x.id,`data-cl="buy-card" data-i="${i}" ${x.price>c?'data-short="1"':''}`,price(x.price))).join(''),cards=row(false),sharedCards=row(true);
  const relics=sh.relics.map((x,i)=>x.sold||!C.relics[x.id]?'':`<button class="cl-shop-relic" data-cl="buy-relic" data-i="${i}" ${x.price>c?'data-short="1"':''}>${this.relicArt(x.id)}<span><b>${this.esc(C.relics[x.id].name)}</b><small>${this.esc(relicText(x.id))}</small></span>${price(x.price)}</button>`).join('');
  const items=(sh.items||[]).map((x,i)=>x.sold||!C.items?.[x.id]?'':`<button class="cl-shop-relic" data-cl="buy-item" data-i="${i}" ${x.price>c?'data-short="1"':''}>${this.itemArt(x.id)}<span><b>${this.esc(C.items[x.id].name)}</b><small>${this.esc(itemText(x.id,this.run.hero))}</small></span>${price(x.price)}</button>`).join('');
  return `${this.topbar('Shop')}<section class="cl-rewards cl-shop"><div class="cl-reward-row">${cards||'<p>Sold out.</p>'}</div>${sharedCards?`<h3>Shared cards</h3><div class="cl-reward-row">${sharedCards}</div>`:''}${relics?`<h3>Relics</h3><div class="cl-shop-relics">${relics}</div>`:''}${items?`<h3>Consumables</h3><div class="cl-shop-relics">${items}</div>`:''}<div class="cl-choices"><button data-cl="remove" ${sh.removed||c<rp?'disabled':''}>${sh.removed?'Card removed':`Remove a card · ${rp} coins`}</button><button class="primary" data-cl="leave">Leave the shop</button></div></section>`;
 }
 treasureMarkup(){
  const id=this.treasure,C=this.C();
  return `${this.topbar('Treasure')}<section class="cl-node-page">${id&&C.relics[id]?`<div class="cl-treasure">${this.relicArt(id,'big')}<b>${this.esc(C.relics[id].name)}</b><p>${this.esc(relicText(id))}</p></div><button class="primary" data-cl="take-relic">Take it</button>`:'<p>The chest is empty: you own every relic.</p><button class="primary" data-cl="leave">Continue</button>'}</section>`;
 }
 eventMarkup(){
  const ev=this.C().events[this.eventId],r=this.run;
  const opts=ev.options.map((o,i)=>{const no=o.need&&(r.coins<(o.need.coins||0)||r.hero.lp<=(o.need.lp||0));return `<button class="${i?'':'primary'}" data-cl="event" data-i="${i}" ${no?'disabled':''}>${this.esc(o.label||opsText(o.ops,{dmg:()=>0,block:()=>0})||'Leave')}</button>`}).join('');
  return `${this.topbar(ev.name)}<section class="cl-node-page"><div class="cl-node-art">${this.art(ev.art)}</div><p>${this.esc(ev.text||'')}</p><div class="cl-choices">${opts}</div></section>`;
 }
 endMarkup(){
  const won=this.page==='cleared',r=this.run,bossId=this.C().encounters[r.boss]?.enemies?.[0];
  return `${this.topbar("Labyrinth Run")}<section class="cl-end"><div class="cl-hero-card ${won?'':'lost'}">${this.art(won?r.hero.art:(bossId?this.stats(bossId).art:r.hero.art))}</div><h3>${won?'You escaped the labyrinth':'Defeated'}</h3><p>${won?`${this.esc(r.hero.name)} finishes with ${r.hero.lp} LP and ${r.relics.length} relics.`:`${(r.acts||1)>1?`${this.eraName(r.act||1)} · `:''}Reached floor ${r.pos?Math.min(r.pos.row+1,MAP_ROWS+1):1} · ${r.won} duels won · ${r.relics.length} relics.`}</p>${this.resultMarkup()}<button class="primary" data-cl="new">New climb</button><button data-cl="exit">Leave</button></section>`;
 }
 resultMarkup(){
  const x=this.result;if(!x)return '';const lv=x.lv1,next=XP_LEVELS[lv],prev=XP_LEVELS[lv-1]||0;
  const news=[...(x.lv1>x.lv0?[`Level ${x.lv1} reached`]:[]),...(x.unlocks.length?[`Unlocked: ${x.unlocks.join(', ')}`]:[]),...(x.ascUp?[`Ascension ${x.ascUp} unlocked for ${this.run.hero.name}`]:[]),...(x.ascNeed?[`Ascension ${x.ascNext} needs a cleared climb of ${x.ascNeed} acts`]:[]),...(x.eraUp?[`New era unlocked: ${this.eraName(x.eraUp)}. Climbs now go through ${x.eraUp} acts.`]:[]),...x.opened.map(n=>`New hero: ${n}`)];
  return `<div class="cl-score"><ul>${x.parts.map(([k,n])=>`<li><span>${this.esc(k)}</span><b>${n}</b></li>`).join('')}<li class="total"><span>Score</span><b>${x.total}</b></li></ul><div class="cl-xp"><i style="width:${next?Math.round(100*(x.xp-prev)/(next-prev)):100}%"></i><span>${this.esc(this.run.hero.name)} · Level ${lv}/${XP_LEVELS.length}${next?` · ${x.xp} / ${next}`:''}</span></div>${news.map(t=>`<p class="cl-unlock">${this.esc(t)}</p>`).join('')}</div>`;
 }
 powersMarkup(f){return Object.entries(f.powers).map(([k,n])=>{const p=power(k);return `<button class="cl-pow ${p.debuff?'bad':'good'}" data-cl="power" data-id="${this.esc(k)}" title="${this.esc(`${p.name}: ${p.text||''}`)}">${this.esc(p.name||k)} ${n}</button>`}).join('')}
 // LP bars on narrow cards (user, 2026-12-09: "What If HP numbers and Block Numbers are 5 digit"): text that does not
 // fit tries 1 px smaller, then drops its "/ max" (the red fill still shows it), then shrinks down to 7 px; so does a block badge too wide.
 fitBars(){
  const over=e=>e.scrollWidth>e.clientWidth+.5;
  for(const bar of this.root.querySelectorAll('.cl-bar')){
   const s=bar.querySelector('span'),k=bar.querySelector('.cl-block');if(!s)continue;
   if(k&&k.offsetWidth>bar.offsetWidth*.5)for(let f=10;f>=7&&k.offsetWidth>bar.offsetWidth*.5;f--)k.style.fontSize=f+'px';
   if(!over(s))continue;s.style.fontSize='10px';if(!over(s))continue;
   s.style.fontSize='';s.classList.add('tight');
   for(let f=10;f>=7&&over(s);f--)s.style.fontSize=f+'px';
  }
 }
 bar(lp,max,block){return `<div class="cl-bar${block?' has-block':''}"><i style="width:${Math.max(0,Math.min(100,100*lp/max))}%"></i><span title="${lp} / ${max}"><em>${lp}</em><small> / ${max}</small></span>${block?`<b class="cl-block">${block}</b>`:''}</div>`}
 intentMarkup(b,e){
  const it=b.intentOf(e);if(!it)return '<div class="cl-intent none"></div>';
  const main=it.kinds[0],atk=it.kinds.includes('attack'),txt=atk?`${it.times>1?`×${it.times}`:''}`:{defend:'Block',buff:'Buff',debuff:'Debuff',bound:'Can’t attack',summon:'Summon',escape:'Flee',unknown:'?'}[main]||'';
  return `<button class="cl-intent ${main}" data-cl="intent" data-slot="${e.slot}" title="${this.esc(it.name||'')}">${it.kinds.map(k=>ICON[k]||'').join('')}${atk?numHtml(it.base!=null&&it.base!==it.dmg?`⟦${it.dmg}|${it.base}⟧`:String(it.dmg)):''}${this.esc(txt)}${it.name?` <small>${this.esc(it.name)}</small>`:''}</button>`;
 }
 // What an enemy's intent symbols mean (tap the bubble above an enemy).
 intentInfo(b,e){
  const it=b.intentOf(e);if(!it)return `${e.name} has no plan this turn.`;
  const say={attack:`attacks for ${it.dmg} damage${it.times>1?` ${it.times} times`:''}${it.base!=null&&it.base!==it.dmg?` (normally ${it.base}; powers on it and on you change it)`:''} (before your block)`,defend:'gains block',buff:'makes itself stronger',debuff:'weakens you with a debuff',bound:'can’t attack this turn',summon:'calls more monsters',escape:'tries to flee',unknown:'does something unknown'};
  const parts=it.kinds.map(k=>say[k]).filter(Boolean);
  return `${e.name}${it.name?` · ${it.name}`:''}: next turn it ${parts.join(', then ')||'does something unknown'}.`;
 }
 // The full move behind an intent: its exact effect, from the enemy's side, and the powers it names explained
 // (user, 2026-12-08: "How would I know, what Hex means").
 intentDialog(b,e){
  const it=b.intentOf(e),mv=e.intent&&this.C().enemies[e.id]?.moves?.[e.intent];
  if(!it||!mv){this.toast(this.intentInfo(b,e));return}
  const env={dmg:o=>b.dmgOf(o,e,b.state.player,{}),block:o=>b.blockOf(o,e,{})};
  let txt='';try{txt=opsText(mv.ops,env).replace(/your opponent's/g,'your').replace(/\(([0-9]+)% of ATK\)/g,'($1% of its ATK)').replace(/\(([0-9]+)% of DEF\)/g,'($1% of its DEF)')}catch{}
  const icon={attack:'⚔',defend:'🛡',buff:'↑',debuff:'☠'};
  this.dialog(`${e.name}${it.name?` · ${it.name}`:''}`,`<div class="cl-inspect cl-intent-info"><p class="cl-meta">${it.kinds.map(k=>`<span class="cl-tag k-${k}">${icon[k]||''} ${this.esc(k)}</span>`).join(' ')}</p><p>${this.esc(txt||this.intentInfo(b,e).replace(/^[^:]*: /,''))}</p>${this.glossMarkup(txt)}</div>`);
 }
 // Theme badge: cards from a hero's own pool show that hero's short tag in its colour.
 // The hero's own tag (e.g. a purple "DM"), the same badge its cards carry (user, 2026-12-09: show it on the portrait).
 heroBadge(id){const h=this.C().heroes[id];if(!h)return '';const [tag,hue]=heroTag(h);return `<span class="cl-theme cl-hero-tag" style="--h:${hue}" title="${this.esc(h.name)} cards carry this badge">${tag}</span>`}
 themeBadge(d){
  const h=d?.pool?.length?this.C().heroes[d.pool[0]]:null;if(!h)return '';
  const [tag,hue]=heroTag(h);return `<span class="cl-theme" style="--h:${hue}" title="${this.esc(h.name)} card">${tag}</span>`;
 }
 keywordsLine(d){const k=Object.entries(d.keywords||{}).filter(([,v])=>v).map(([k])=>({exhaust:'Banish',ethereal:'Fleeting',innate:'Opening',retain:'Kept',unplayable:'Unplayable'}[k])).filter(Boolean);return k.length?`<span class="cl-kw">${k.join(' · ')}</span>`:''}
 // The zone tiles of the real duel field (Duel Look theme, duel mat or EDOPro skin), read from a hidden copy of its
 // zones and reused on the climb's Set-trap and Deck/GY/Banished zones (user, 2026-12-08: "What about the card Zone backgrounds").
 zoneLook(){
  const h=document.documentElement,sig=[h.dataset.duelTheme,h.dataset.mat,h.dataset.skin,h.dataset.skinGrid,document.getElementById('duel-skin-style')?.textContent?.length].join('|');
  if(this.zoneSig===sig&&this.zoneCss)return this.zoneCss;
  const probe=document.createElement('div');probe.className='duel';probe.setAttribute('aria-hidden','true');
  probe.style.cssText='position:fixed;left:-10000px;top:0;width:600px;height:400px;visibility:hidden;pointer-events:none;contain:strict';
  probe.innerHTML='<section class="duel-main"><div class="mat"><div class="zone empty" data-zone="0,8,0"></div><div class="zone pile" data-pile="0,deck"></div><div class="zone pile" data-pile="0,grave"></div><div class="zone pile" data-pile="0,banished"></div></div></section>';
  document.body.append(probe);
  const read=el=>{const c=getComputedStyle(el),img=c.backgroundImage&&c.backgroundImage!=='none'?c.backgroundImage:'';
   return `background-color:${c.backgroundColor};${img?`background-image:${img};background-size:${c.backgroundSize};background-position:${c.backgroundPosition};background-repeat:${c.backgroundRepeat};`:''}border:${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor};border-radius:${c.borderTopLeftRadius};box-shadow:${c.boxShadow}`.replace(/"/g,"'")};
  const [st,deck,gy,ban]=[...probe.querySelectorAll('.zone')].map(read);probe.remove();
  // Skins without their own Deck/GY/Banished pictures (their piles are drawn on the field image) borrow the Spell/Trap
  // zone tile, so the three piles still look like zones; !important wins over the climb's default zone look.
  const imp=css=>css.split(/;(?![^(]*\))/).filter(Boolean).map(d=>d+'!important').join(';'),pile=css=>imp(/url\(/.test(css)||!/url\(/.test(st)?css:st);
  this.zoneSig=sig;this.zoneCss={st:imp(st),deck:pile(deck),gy:pile(gy),ban:pile(ban)};return this.zoneCss;
 }
 battleMarkup(){
  const b=this.battle,s=b.state,p=s.player,v=this.view,sel=this.sel!=null?p.hand.find(h=>h.uid===this.sel):null,selCard=sel&&def(sel);
  const targeting=sel&&b.needsTarget(sel)&&b.alive().length>1||this.itemSel!=null;
  const enemies=s.enemies.map((e,i)=>{
   const [lp,block]=v?.enemies[i]??[e.lp,e.block],dead=lp<=0||e.fled;
   const intent=dead||this.busy?'<div class="cl-intent none"></div>':this.intentMarkup(b,e);
   return `<div class="cl-slot ${dead?'dead':''}">${intent}<button class="cl-mon enemy ${targeting&&!dead?'targetable':''}" data-cl="target" data-slot="${e.slot}" data-who="${e.slot}"><b class="cl-mname">${this.esc(e.name)}</b>${this.art(e.art)}<span class="cl-stats">ATK ${b.atkOf(e)} / DEF ${b.defOf(e)}</span></button>${this.bar(lp,e.maxLp,block)}<div class="cl-pows">${this.powersMarkup(e)}</div></div>`}).join('');
  const [plp,pblock]=v?v.player:[p.lp,p.block];
  // A duel field like the real game (user, 2026-12-08): Deck, GY and Banished as card zones, the player's own sleeve on
  // face-down cards and their duel mat under the field.
  const sleeve=this.look()?.sleeve||'assets/card-back.jpg';
  const zl=this.zoneLook(),zs={draw:zl.deck,discard:zl.gy,exhaust:zl.ban};
  const zone=(k,label,inner,cls='')=>{const n=p[k].length;return `<button class="cl-zone ${cls} ${n?'':'empty'}" data-cl="pile" data-pile="${k}" aria-label="${label}: ${n}" style="${zs[k]}">${n?inner:''}<b class="cl-zone-n">${n}</b><small>${label}</small></button>`};
  const top=a=>a[a.length-1];
  const zones=`<div class="cl-zones">${zone('draw','Deck',`<img src="${this.esc(sleeve)}" alt="">`,p.draw.length>1?'stack':'')}${zone('discard','GY',p.discard.length?this.cardImg(top(p.discard)):'')}${zone('exhaust','Banished',p.exhaust.length?this.cardImg(top(p.exhaust)):'','ban')}</div>`;
  const traps=Array.from({length:5},(_,i)=>p.traps[i]?`<button class="cl-st set" data-cl="trap-info" data-id="${this.esc(keyOf(p.traps[i]))}"><img src="${this.esc(sleeve)}" alt="Set card"></button>`:`<span class="cl-st" style="${zl.st}"></span>`).join('');
  const n=p.hand.length,hand=p.hand.map((h,i)=>{const c=def(h),cost=b.costOf(h),ok=b.canPlay(h.uid)&&!this.busy;return `<button class="cl-card ${c.type} ${c.up?'up':''} ${h.uid===this.sel?'sel':''} ${ok?'':'off'}" style="--i:${i};--n:${n}" data-cl="card" data-uid="${h.uid}" data-cl-card="${this.esc(h.key)}">${this.cardImg(h)}${this.themeBadge(c)}<b class="cl-cname">${this.esc(c.name)}</b>${c.keywords?.unplayable?'':`<span class="cl-cost ${cost!=='X'&&cost<c.cost?'free':''}">${cost}</span>`}${c.up?'<span class="cl-up">+</span>':''}</button>`}).join('');
  const info=selCard?`<div class="cl-info"><b>${this.esc(selCard.name)}</b> <em>${selCard.type}</em>${this.keywordsLine(selCard)}<p>${numHtml(this.esc(b.describe(sel)))}</p>${targeting?'<span class="cl-hint">Tap an enemy to play it.</span>':`<button class="primary" data-cl="play" ${b.canPlay(sel.uid)?'':'disabled'}>${selCard.type==='trap'?'Set':'Play'}</button>`}</div>`:`<div class="cl-info idle"><p>Tap a card to see what it does. Long-press for the full card.</p></div>`;
  const title=this.tier==='boss'?'Boss':this.tier==='elite'?'Strong duel':this.tier==='event'?'Ambush':`Floor ${this.run.pos.row+1}`;
  return `${this.topbar(title)}
<section class="cl-field ${this.matShown?'has-mat':''}">
 <div class="cl-enemies n${s.enemies.length}">${enemies}</div>
 <div class="cl-me">
  <div class="cl-traps">${traps}</div>
  <div class="cl-slot hero"><button class="cl-mon" data-cl="hero-info" data-who="p"><b class="cl-mname">${this.esc(p.name)}</b>${this.art(p.art)}<span class="cl-stats">ATK ${b.atkOf(p)} / DEF ${b.defOf(p)}</span></button>${this.bar(plp,p.maxLp,pblock)}<div class="cl-pows">${this.powersMarkup(p)}</div></div>
  <div class="cl-side"><div class="cl-energy" title="Energy"><b>${p.energy}</b>/${p.maxEnergy}</div><button class="cl-endturn cl-endturn-side primary" data-cl="end" ${this.busy||s.pending?'disabled':''}>End turn</button>${zones}</div>
 </div>
 ${info}
 <div class="cl-hand">${hand}</div>
 <div class="cl-end-row"><button class="cl-endturn primary" data-cl="end" ${this.busy||s.pending?'disabled':''}>End turn</button></div>
 ${s.pending&&!this.busy?this.choiceMarkup(s.pending):''}
</section>`;
 }
 // A card's choice (discard, banish, discover, fetch, scry...): pick cards, then confirm.
 choiceMarkup(pd){
  const opts=pd.options.map((o,i)=>`<button class="cl-reward ${def(o.key)?.type||''} ${this.picks.includes(i)?'picked':''}" data-cl="pick" data-i="${i}" data-cl-card="${this.esc(o.key)}">${this.cardImg(o.key)}<b>${this.esc(def(o.key)?.name||'')}</b><small>${this.esc(this.describe(o.key))}</small></button>`).join('');
  const ok=this.picks.length>=Math.min(pd.min,pd.options.length);
  return `<div class="cl-choice"><p>${this.esc(pd.prompt)}${pd.max>1?` (${this.picks.length}/${pd.max})`:''}</p><div class="cl-reward-row">${opts}</div><button class="primary" data-cl="pick-ok" ${ok?'':'disabled'}>${this.picks.length||pd.min?'Confirm':'Skip'}</button></div>`;
 }
 // Plays a battle call's events back: sounds, floating numbers and LP bars step by step.
 async playback(events){
  this.busy=true;
  for(const ev of events){
   if(this.dead||!this.active()||this.editor)return;
   this.view=ev.snap;this.render();this.sfx(ev.kind);
   const who=ev.kind==='relic'?'p':ev.who;
   const el=who!=null?this.root.querySelector(`[data-who="${who}"]`):null;
   if(el){
    if(ev.kind==='damage'&&(ev.n||ev.blocked))this.float(el,ev.n?`-${ev.n}`:'Blocked','dmg');
    if(ev.kind==='heal')this.float(el,`+${ev.n}`,'heal');
    if(ev.kind==='block'&&ev.n)this.float(el,`+${ev.n} block`,'blk');
    if(ev.kind==='stat')this.float(el,ev.text,'stat');
    if(ev.kind==='power')this.float(el,`${power(ev.power).name||''}${ev.n>1?` ${ev.n}`:''}`,'pow');
    if(ev.kind==='negated')this.float(el,'Negated','stat');
    if(ev.kind==='move'&&ev.name)this.float(el,ev.name,'stat');
    if(ev.kind==='escape')this.float(el,'Fled','stat');
    if(ev.kind==='relic')this.float(el,this.C().relics[ev.id]?.name||'','relic');
    if(ev.kind==='attack')el.classList.add('lunge');
    if(ev.kind==='damage'&&ev.n)el.classList.add('shake');
    if(ev.kind==='destroyed')el.classList.add('gone');
   }
   if(ev.kind==='relic')this.root.querySelector(`.cl-relics [data-id="${ev.id}"]`)?.classList.add('fired');
   if(ev.kind==='trap')this.toast(`${def(ev.key)?.name} activates!`);
   if(ev.kind==='item')this.toast(`${this.C().items?.[ev.id]?.name||'Consumable'} used.`);
   if(ev.kind==='gainItem')this.toast(`${this.C().items?.[ev.id]?.name||'A consumable'} gained.`);
   if(ev.kind==='addCard'&&def(ev.key))this.toast(`${def(ev.key).name}${ev.n>1?` ×${ev.n}`:''} added to your ${ev.to==='hand'?'hand':ev.to==='draw'?'deck':'Graveyard'}.`);
   const ms=STEP[ev.kind]||0;if(ms)await new Promise(r=>setTimeout(r,ms));
  }
  this.view=null;this.busy=false;
  if(this.battle.state.over){await new Promise(r=>setTimeout(r,500));this.afterFight();return}
  this.render();
 }
 float(el,text,cls){const f=document.createElement('span');f.className=`cl-float ${cls}`;f.textContent=text;el.appendChild(f);setTimeout(()=>f.remove(),1100)}
 // Every card the hero can be offered in a climb (user, 2026-12-08): its own cards and the shared ones; cards not
 // unlocked yet are greyed out and say at which hero level they unlock.
 poolDialog(id){
  const C=this.C(),h=C.heroes[id],m=this.meta(),lv=this.heroLevel(id,m),xp=m.xp[id]|0,R={common:0,uncommon:1,rare:2};
  const all=Object.entries(C.cards).filter(([,d])=>RARITY_WEIGHT[d.rarity]&&(!d.pool?.length||d.pool.includes(String(id))));
  const L=d=>(d.unlock|0)>lv?d.unlock|0:0,sort=(a,b)=>L(a[1])-L(b[1])||R[a[1].rarity]-R[b[1].rarity]||a[1].name.localeCompare(b[1].name);
  const own=all.filter(([,d])=>d.pool?.length).sort(sort),shared=all.filter(([,d])=>!d.pool?.length).sort(sort);
  const keys=[],tile=([k,d])=>{const i=keys.push(k)-1,locked=(d.unlock|0)>lv;return `<button class="${d.type} ${locked?'locked':''}" data-cl-pickcard="${i}" ${locked?`data-lv="${d.unlock}"`:''}>${this.cardImg(k)}${d.keywords?.unplayable?'':`<span class="cl-cost">${d.cost}</span>`}${locked?`<span class="cl-lv">Lv ${d.unlock}</span>`:this.themeBadge(d)}<small>${this.esc(d.name)}</small></button>`};
  const open=all.filter(([,d])=>(d.unlock|0)<=lv).length;
  const sec=(t,list)=>list.length?`<h3 class="cl-pool-h">${this.esc(t)} <small>${list.filter(([,d])=>(d.unlock|0)<=lv).length} / ${list.length}</small></h3><div class="cl-deck-grid">${list.map(tile).join('')}</div>`:'';
  this.dialog(`${h.name} · Card pool`,`<div class="cl-pool"><p class="cl-note">${open} of ${all.length} cards unlocked · level ${lv}/${XP_LEVELS.length}. Greyed-out cards unlock at a higher hero level.</p>${sec(`${h.name} cards`,own)}${sec('Shared cards',shared)}</div>`);
  document.querySelector('#modal .cl-pool')?.addEventListener('click',e=>{const b=e.target.closest('[data-cl-pickcard]');if(!b)return;e.stopPropagation();const k=keys[+b.dataset.clPickcard],d=C.cards[k],need=d.unlock|0;
   this.inspectFromList(()=>this.poolDialog(id),k,need>lv?`Locked: unlocks at ${h.name} level ${need} (${XP_LEVELS[need-1]} points, you have ${xp}). Points come from every climb with ${h.name}.`:'')});
 }
 // A card opened from a list (deck, GY, card pool) closes back to that list at the same scroll position (user, 2026-12-09:
 // closing a card also closed the deck view).
 inspectFromList(reopen,k,note=''){
  const m=document.querySelector('#modal'),y=m?.scrollTop||0,gy=m?.querySelector('.cl-pool,.cl-deck-grid')?.parentElement?.scrollTop||0;
  this.inspectKey(k,note);if(!m)return;
  const off=()=>{m.removeEventListener('click',back,true);m.removeEventListener('cancel',back);obs.disconnect()};
  const back=e=>{if(e.type!=='cancel'&&!e.target.closest?.('[data-do="close"]'))return;e.preventDefault();e.stopPropagation();off();reopen();const put=()=>{m.scrollTop=y;const g=m.querySelector('.cl-pool,.cl-deck-grid')?.parentElement;if(g&&g!==m)g.scrollTop=gy};put();requestAnimationFrame(put);setTimeout(put,80)};
  const obs=new MutationObserver(()=>{if(!m.querySelector('.cl-inspect'))off()});
  m.addEventListener('click',back,true);m.addEventListener('cancel',back);obs.observe(m,{childList:true});
 }
 deckDialog(title,keys,pickAction=null){
  const sorted=keys.map((k,i)=>({k,i,d:def(k)})).filter(x=>x.d).sort((x,y)=>(x.d.cost==='X'?9:x.d.cost)-(y.d.cost==='X'?9:y.d.cost)||x.d.name.localeCompare(y.d.name));
  this.dialog(title,sorted.length?`${pickAction?'<p>Choose a card.</p>':''}<div class="cl-deck-grid">${sorted.map(({k,i,d})=>`<button class="${d.type} ${d.up?'up':''}" data-cl-pickcard="${i}">${this.cardImg(k)}${d.keywords?.unplayable?'':`<span class="cl-cost">${d.cost}</span>`}${this.themeBadge(d)}<small>${this.esc(d.name)}</small></button>`).join('')}</div>`:'<p>Empty.</p>');
  document.querySelector('#modal .cl-deck-grid')?.addEventListener('click',e=>{const b=e.target.closest('[data-cl-pickcard]');if(!b)return;e.stopPropagation();const i=+b.dataset.clPickcard;if(pickAction)pickAction(i);else this.inspectFromList(()=>this.deckDialog(title,keys),keys[i])});
 }

 // ---- Actions ----
 async action(a,el){
  const r=this.run,C=this.C();
  if(a==='exit'&&r?.practice){this.run=null;this.battle=null;this.page='intro';this.busy=false;this.openEditor();return}
  if(a==='exit'){if(r&&!this.busy)this.save(true);this.destroy();this.onExit();return}
  if(a==='song'){this.onSong();return}
  if(a==='view-deck'){const id=this.heroId(),h=this.C().heroes[id];if(h)this.deckDialog(`${h.name} · Starting deck`,(h.deck||[]).map(String));return}
  if(a==='view-pool'){const id=this.heroId();if(this.C().heroes[id])this.poolDialog(id);return}
  // A hero's mechanics (user, 2026-12-09): what each one does and the cards built around it (tap a name to see it).
  if(a==='core-info'){const C=this.C(),h=C.heroes[this.heroId()];if(!h?.mechanics?.length)return;this.linkHook();
   const body=h.mechanics.map(m=>`<section class="cl-mech"><h4>${this.esc(m.name)}</h4><p>${this.esc(m.text)}</p>${m.power&&C.powers[m.power]?.text?`<p class="cl-note">${this.esc(C.powers[m.power].name)}: ${this.esc(C.powers[m.power].text)}</p>`:''}<div class="cl-mech-cards">${(m.cards||[]).filter(id=>def(id)).map(id=>`<button class="cl-link" data-card-link="${id}">${this.esc(def(id).name)}</button>`).join('')}</div></section>`).join('');
   this.dialog(`${h.name} · how it plays`,`<div class="cl-inspect cl-mechs-info">${body}<p class="cl-note">Duel rewards offer only ${this.esc(h.name)}'s own cards; shared cards are in the shop.</p></div>`);return}
  if(a==='help'){this.dialog('How the climb works',this.helpMarkup());return}
  if(a==='editor'){this.openEditor();return}
  if(a==='hero'){this.chosenHero=el.dataset.id;this.render();return}
  if(a==='acts-down'||a==='acts-up'){const m=this.meta();this.chosenActs=Math.max(1,Math.min(m.acts,this.actsOf(m)+(a==='acts-up'?1:-1)));this.render();return}
  if(a==='asc-down'||a==='asc-up'){const id=this.heroId();this.chosenAsc||={};this.chosenAsc[id]=Math.max(0,Math.min(this.ascMax(id),this.ascOf(id)+(a==='asc-up'?1:-1)));this.render();return}
  if(a==='history'){this.historyDialog();return}
  if(a==='continue'){this.resume();return}
  if(a==='abandon'){if(!await askConfirm('Abandon the saved climb? It counts as a lost run.'))return;const d=this.savedRun();this.run=d?.run||null;this.finishRun(false);this.run=null;this.render();return}
  if(a==='new'){if(this.page==='intro'&&this.savedRun()&&!await askConfirm('Start a new climb? The saved one counts as a lost run.'))return;if(this.page==='intro'&&this.savedRun()){const keep=this.run;this.run=this.savedRun().run;this.finishRun(false);this.run=keep}if(this.page!=='intro'){this.run=null;this.page='intro';this.render();return}this.newRun();return}
  if(a==='deck'){this.deckDialog('Deck',r.deck);return}
  if(a==='relic'){const id=el.dataset.id;if(this.C().relics[id])this.dialog(this.C().relics[id].name,`<div class="cl-inspect">${this.relicBody(id)}</div>`);return}
  if(a==='item'){const i=+el.dataset.i;if(this.itemSel===i){this.itemSel=null;this.render();return}this.itemDialog(i);return}
  if(a==='intent'){const e=this.battle?.state.enemies[+el.dataset.slot];if(e)this.intentDialog(this.battle,e);return}
  if(a==='power'){const p=power(el.dataset.id);this.toast(`${p.name}: ${p.text||''}`);return}
  if(this.busy)return;
  if(a==='go'){this.enter(+el.dataset.row,+el.dataset.col);return}
  if(a==='go-boss'){this.enter(null);return}
  if(a==='node-info'){const bossId=C.encounters[r.boss]?.enemies?.[0];this.toast(el.dataset.type==='boss'?`Boss: ${bossId?this.stats(bossId).name:'?'}`:`${NODE[el.dataset.type]}${r.pos?'':' · Start on the bottom row.'}`);return}
  if(a==='take'){const k=normKey(el.dataset.id);this.offerDialog(def(k).name,this.cardBody(k),'Add to deck',true,()=>{if(this.page!=='reward'||!this.reward)return;r.deck.push(k);this.toast(`${def(k).name} added to your deck.`);this.leaveNode()});return}
  if(a==='skip'||a==='leave'){this.leaveNode();return}
  if(a==='rest-heal'){r.hero.lp+=this.restHeal();this.sfx('heal');this.leaveNode();return}
  if(a==='rest-upgrade'){this.upgradeFrom='rest';this.page='upgrade';this.render();return}
  if(a==='rest-back'){this.page='rest';this.render();return}
  if(a==='do-upgrade'){const i=+el.dataset.i,k=r.deck[i];if(!canUpgrade(k))return;r.deck[i]=`${parseKey(k).id}+`;this.sfx('stat');this.toast(`${def(r.deck[i]).name}: upgraded.`);this.leaveNode();return}
  if(a==='rest-train'){r.hero.atk+=200;r.hero.def+=150;this.sfx('stat');this.toast('ATK +200, DEF +150.');this.leaveNode();return}
  if(a==='take-relic'){const id=this.treasure;this.sfx('relic');this.toast(`${C.relics[id].name} gained.`);this.page='map';this.gainRelic(id);if(this.page==='map')this.leaveNode();return}
  if(a==='buy-card'){const x=this.shop.cards[+el.dataset.i];if(x.sold)return;this.offerDialog(def(x.id).name,this.cardBody(x.id),r.coins<x.price?`Not enough coins (${x.price})`:`Buy · ${x.price} coins`,r.coins>=x.price,()=>{if(x.sold||r.coins<x.price)return;r.coins-=x.price;x.sold=true;r.deck.push(x.id);this.sfx('stat');this.toast(`${def(x.id).name} added to your deck.`);this.render()});return}
  if(a==='take-item'){const rw=this.reward;if(!rw?.item)return;const id=rw.item;this.offerDialog(C.items[id].name,this.itemBody(id),'Take',true,()=>{if(rw.item===id&&this.gainItem(id)){this.toast(`${C.items[id].name} gained.`);rw.item=null;this.render()}});return}
  if(a==='buy-item'){const x=this.shop.items[+el.dataset.i];if(x.sold)return;this.offerDialog(C.items[x.id].name,this.itemBody(x.id),r.coins<x.price?`Not enough coins (${x.price})`:`Buy · ${x.price} coins`,r.coins>=x.price,()=>{if(x.sold||r.coins<x.price)return;if(!this.gainItem(x.id))return;r.coins-=x.price;x.sold=true;this.sfx('stat');this.render()});return}
  if(a==='buy-relic'){const x=this.shop.relics[+el.dataset.i];if(x.sold)return;this.offerDialog(C.relics[x.id].name,this.relicBody(x.id),r.coins<x.price?`Not enough coins (${x.price})`:`Buy · ${x.price} coins`,r.coins>=x.price,()=>{if(x.sold||r.coins<x.price)return;r.coins-=x.price;x.sold=true;this.gainRelic(x.id);this.sfx('relic');if(this.page==='shop')this.render()});return}
  if(a==='remove'){const rp=this.shop.removePrice??SHOP_PRICES.remove;if(this.shop.removed||r.coins<rp)return;this.deckDialog('Remove a card',r.deck,i=>{const k=r.deck[i];r.deck.splice(i,1);r.coins-=rp;this.shop.removed=true;this.closeDialog();this.toast(`${def(k).name} removed.`);this.render()});return}
  if(a==='event'){
   const o=C.events[this.eventId].options[+el.dataset.i];
   if(o.need&&(r.coins<(o.need.coins||0)||r.hero.lp<=(o.need.lp||0)))return;
   this.page='map';if(!this.runOps(o.ops))this.leaveNode();return}
  if(this.page!=='battle')return;
  const b=this.battle,p=b.state.player;
  if(a==='pick'){const i=+el.dataset.i,pd=b.state.pending;if(!pd)return;if(this.picks.includes(i))this.picks=this.picks.filter(x=>x!==i);else{if(pd.max===1)this.picks=[];if(this.picks.length<pd.max)this.picks.push(i)}this.render();return}
  if(a==='pick-ok'){const ev=b.choose(this.picks);this.picks=[];if(!b.state.over)this.save();await this.playback(ev);return}
  if(b.state.pending)return;
  if(a==='card'){this.itemSel=null;const uid=+el.dataset.uid;if(this.sel===uid){const h=p.hand.find(h=>h.uid===uid);if(!(b.needsTarget(h)&&b.alive().length>1))return this.playSel()}this.sel=uid;this.render();return}
  if(a==='play'){return this.playSel()}
  if(a==='target'&&this.itemSel!=null){return this.useItem(this.itemSel,+el.dataset.slot)}
  if(a==='target'){if(this.sel==null){const e=b.state.enemies[+el.dataset.slot],d=C.enemies[e.id];this.toast(`${e.name}${d?.text?`: ${d.text}`:''}`);return}return this.playSel(+el.dataset.slot)}
  if(a==='hero-info'){this.toast(`${p.name}: ATK ${b.atkOf(p)} · DEF ${b.defOf(p)}`);return}
  if(a==='trap-info'){const k=normKey(el.dataset.id);this.toast(`${def(k).name}: ${numText(b.describe(k))}`);return}
  if(a==='pile'){const k=el.dataset.pile;this.deckDialog(k==='draw'?'Deck (random order)':k==='discard'?'Graveyard':'Banished',p[k].map(keyOf));return}
  if(a==='end'){this.sel=null;const ev=b.endTurn();if(!b.state.over)this.save(true);await this.playback(ev);return}
 }
 async playSel(target=null){
  const b=this.battle,uid=this.sel;if(uid==null)return;
  if(!b.canPlay(uid)){const h=b.state.player.hand.find(h=>h.uid===uid),d=def(h);this.toast(d?.keywords?.unplayable||['status','curse'].includes(d?.type)?'This card can’t be played.':d?.type==='trap'&&b.state.player.traps.length>=5?'All 5 trap zones are full.':'Not enough energy.');return}
  this.sel=null;this.picks=[];const ev=b.play(uid,target);if(!ev.length){this.render();return}
  if(!b.state.over)this.save();
  await this.playback(ev);
 }
 // ---- The editor (climb-editor.js) replaces this screen until it is closed. ----
 openEditor(){
  this.editor=new ClimbEditor({root:this.root,custom:this.custom,restore:this.editorState,image:this.image,cardDb:this.cardDb,cardList:this.cardList,esc:this.esc,toast:this.toast,dialog:this.dialog,closeDialog:this.closeDialog,
   save:async custom=>{const res=await this.saveContent(custom);if(res?.ok===false)throw new Error(res.error||'Could not save');this.custom=JSON.parse(JSON.stringify(custom));return true},
   test:(encKey,heroKey)=>this.testFight(encKey,heroKey),
   onClose:()=>{this.editor=null;this.editorState=null;setContent(this.custom);this.page=this.run?this.page:'intro';this.render()}});
  this.editorState=null;this.editor.open();
 }
 // "Test fight" from the editor: a practice duel with the hero's starting deck; nothing is saved.
 testFight(encKey,heroKey){
  this.editorState=this.editor?.state();this.editor?.destroy();this.editor=null;
  const id=heroKey&&this.C().heroes[heroKey]?heroKey:this.heroId(),h=this.C().heroes[id];
  this.practice=true;this.run={hero:this.heroStats(id),deck:[...(h?.deck||[])].filter(k=>def(k)),relics:h?.relic&&this.C().relics[h.relic]?[String(h.relic)]:[],coins:0,map:makeMap(),pos:{row:0,col:0,type:'duel'},path:[],won:0,boss:null,practice:true};
  this.startFight(this.C().encounters[encKey]?.tier||'easy',encKey);
 }
}
