// Locals Gauntlet screens (user, 2026-11-28): a separate mode next to the campaign, ported from the user's Master Duel
// mod. The rules are in gauntlet.py (commands gauntlet-*); this module draws the hub, the starter choice, the table map,
// the deck editor and the reward exchange. Duels run through mobile.js (startGauntletDuel), like Free Duels.
import {relicImage} from './ui-art.js';
import {keepNamesIn,t as tr} from './i18n.js';
import {keepScreen} from './screen-keep.js?v=1';
// The shareable summary image (run-card.js, 2026-12-01). A namespace import: an older cached run-card.js without these
// exports must not stop the game loading (see duel-coins.js).
import * as runCard from './run-card.js';
import {assetURL} from './startup-assets.js';
import {parseYdk,saveYdk,pickText} from './deck-files.js';
import {installCatalog} from './gauntlet-catalog.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// A whole sentence translated at once, its values (HTML the caller made safe) put in afterwards. The page translator only
// sees the text between tags, so a sentence with a bold number in it reached it in halves and stayed half English
// (smoke test in German, user, 2026-12-20: "Yes fix"). Also used by Table One and Draft Night.
export const fillT=(text,...v)=>esc(tr(text)).replace(/\{(\d+)\}/g,(m,n)=>v[n]??m);
// A rule's refusal (ValueError in gauntlet.py, table_one.py, draft_night.py) arrives as a full Python traceback; the
// player sees only its message (2026-11-30). Any other error keeps its full text, which helps a bug report.
export const ruleMessage=e=>{const text=String(e?.message||e||''),m=text.match(/(?:^|\n)\s*ValueError:\s*([^\n]+)\s*$/);return m?m[1]:text};
const TYPE_TABS=['All','Monster','Spell','Trap','Extra'];
const LIMIT_LABEL=['Forbidden','Limited','Semi-Limited'];
const TYPE_LABEL={coreBooster:'Core booster',elite:'Elite',structureDeck:'Structure deck',starterDeck:'Starter deck',tournamentPack:'Tournament pack',promo:'Side product'};
const HOLD_MS=450;
// Taps that start the page at the top again: tabs and list filters.
const SCROLL_RESET=new Set(['col-tab','col-show','col-rarity','hub']);
// The reward, retire and shop pages' main buttons float at the bottom (user, 2026-12-09: easy to reach main buttons).
 // Card rarities (phase 1, user 2026-12-06): gauntlet.py RARITY_ORDER, plainest first; Common shows no badge.
const RARITY_RANK={common:0,shortPrint:1,superShortPrint:2,rare:3,super:4,ultra:5,secret:6};
const RARITY_LABEL={shortPrint:'SP',superShortPrint:'SSP',rare:'R',super:'SR',ultra:'UR',secret:'ScR'};
const FOIL_KINDS=new Set(['super','ultra','secret']);
const RARITY_NAME={shortPrint:'Short Print',superShortPrint:'Super Short Print',rare:'Rare',super:'Super Rare',ultra:'Ultra Rare',secret:'Secret Rare'};
// Run settings and presets (user, 2026-12-07; gauntlet.py PRESETS): the setup screen's choices; Classic is the default.
const PRESET_DEFAULT={preset:'classic',length:'full',fee:3,pool:'fixed',losses:3,shop:true};
const PRESET_INFO={classic:['Classic','Every table, a fee of 3 cards, a fixed pool, 3 losses per table and the Duel Points shop.'],quick:['Quick','One table per year and a fee of 1 card.'],relaxed:['Relaxed','Every table, no fee, a growing pool and the Duel Points shop.'],hardcore:['Hardcore','Every table, a fee of 5 cards and a single loss ends the run.'],custom:['Custom','Your own mix of the settings below.']};
const SETTING_CHOICES={length:[['full','Full length'],['year','One per year'],['era','One era']],fee:[[0,'None'],[1,'1 card'],[3,'3 cards'],[5,'5 cards']],pool:[['fixed','Fixed'],['growing','Growing']],losses:[[1,'1'],[3,'3'],[5,'5']],adaptive:[['off','Off'],['light','Light'],['balanced','Balanced'],['strong','Strong']]};
// Adaptive offers (adaptive_cards.py, user 2026-12-18): how often a random card that does not fit your deck becomes one that does.
const ADAPTIVE_TEXT=['Adaptive offers','Booster pulls, staple wheel spins and side rewards lean toward cards that fit your deck: named in its texts, of its archetypes, related to it, already owned or of its main Type. The shop lists those cards first.'];
const ADAPTIVE_NAME={off:'Off',light:'Light',balanced:'Balanced',strong:'Strong'};
const SETTING_TEXT={length:['Run length','Full: every table. One per year: the start, the first core booster of each later year and the final table. One era: the tables up to the end of the starting era.'],fee:['Table fee','Random cards the judge takes from your pool after each win.'],pool:['Pool size','Fixed: every card you keep beyond the fee retires one. Growing: nothing is retired.'],losses:['Losses per table','Losses at one table that end the run.']};
const COL_PAGE=240;  // collection cards drawn at a time ("Show more" adds the next ones)
const TIER_LABEL={entry:'Entry deck',side:'Side deck',elite:'Elite deck'};
// A table node shows its product's name without the product type (user, 2026-11-29): "Starter Deck: Yugi" is "Yugi".
// The type may lead ("Structure Deck: X", "Structure Deck X", "Speed Duel Starter Deck - X") or trail ("X Structure Deck").
// Without a colon only "Structure Deck X": "Duelist Pack Collection Tin" and "Starter Deck 2009 / ..." are names.
const PRODUCT_TYPES=/^(?:Speed Duel Starter Deck|Custom Structure Deck|Structure Deck|Starter Deck|Duelist Pack)\s*[:\-–]\s*|^Structure Deck\s+(?=[A-Z])|\s+Structure Deck$/g;
// A duelist portrait: a Gauntlet portrait id, or "studio/<id>" for a Yu-Gi-Oh Studio portrait (the Rush characters, 2026-11-30).
export const portraitPath=p=>String(p).startsWith('studio/')?`personal/portraits/${p}.png`:`gauntlet/portraits/${p}.jpg`;
export const productName=t=>String(t?.product||t?.set||'').replace(PRODUCT_TYPES,'').trim();

// Table symbols on the Gauntlet map, by product type (filled 24x24, like the Labyrinth Run's).
const tsvg=d=>`<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${d}</svg>`;
const TABLE_ICON={
 coreBooster:tsvg('<path d="M6 2.5h12l-1 2.2 1 2.1v12.4l1 2.3H6l1-2.3V6.8L6 4.7zM12 8.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/>'),
 elite:tsvg('<path d="M3 7.5l4.5 3.5L12 4l4.5 7L21 7.5l-2 10H5zM5 19h14v2H5z"/>'),
 promo:tsvg('<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/>'),
 structureDeck:tsvg('<path d="M4 7.5L12 3.5l8 4v9.5l-8 4-8-4zM12 12.2v6.6l5.8-2.9V9.3zM6.2 9.3v6.6l4.8 2.4v-6.6z"/>'),
 tournamentPack:tsvg('<path d="M7 3h10v2h3v3c0 2.6-1.8 4.6-4.3 4.9A5 5 0 0 1 13 15.7V18h3v3H8v-3h3v-2.3a5 5 0 0 1-2.7-2.8C5.8 12.6 4 10.6 4 8V5h3zM6 7v1c0 1.3.7 2.3 1.7 2.7A9 9 0 0 1 7 7zM18 7h-1c0 1.3-.2 2.6-.7 3.7 1-.4 1.7-1.4 1.7-2.7z"/>'),
 starterDeck:tsvg('<path d="M8.5 4.5h10c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-10C7.7 20.5 7 19.8 7 19V6c0-.8.7-1.5 1.5-1.5zM4 6.5l2-.6v13.4L4.7 19z"/>')
};

const PAGE_KEY='ygo-gauntlet-page-size';
export class GauntletUI{
 constructor({root,content,command,inspect,dialog,closeDialog,toast,onDuel,onExit,sound=()=>{},tickSound=()=>{},stopTick=()=>{},reduced=()=>false}){
  Object.assign(this,{root,content,command,inspect,dialog,closeDialog,toast,onDuel,onExit,sound,tickSound,stopTick,reduced});
  // Table One (table-one-ui.js) reuses this class with its own commands (tableone-*) and title.
  this.prefix='gauntlet';this.modeName='Locals Gauntlet';this.screen='gauntlet';
  this.runOptions={relic:false,carry:false,speed:false,free:false,no_side:false,no_elite:false,no_banlist:false,...PRESET_DEFAULT,adaptive:'balanced',start:'lob-core',start_deck:''};
  this.unkeep=keepScreen(root,()=>this.constructor.name+':'+this.page);
  this.view=null;this.data=null;this.page='hub';this.selectedTable=null;this.deckTab='All';this.picked=new Set();this.busy=false;
  this.cards=new Map([...content.cards,...(content.gauntletCards||[])].map(c=>[c.id,c]));
  this.onClick=e=>this.keepScroll(e);root.addEventListener('click',this.onClick);
  this.onDown=e=>this.holdStart(e);root.addEventListener('pointerdown',this.onDown);
  this.onUp=()=>clearTimeout(this.holdTimer);root.addEventListener('pointerup',this.onUp);root.addEventListener('pointercancel',this.onUp);root.addEventListener('pointerleave',this.onUp);
  this.onInput=e=>{const el=e.target.closest('[data-g-name]');if(el)this.nameDraft=el.value;const f=e.target.closest('input[data-f]');if(f)this.setFilter(f.dataset.f,f.value);const q=e.target.closest('input[data-col-q]');if(q){this.colQuery=q.value;this.refreshFilters()}};root.addEventListener('input',this.onInput);
  this.onChange=e=>{const sp=e.target.closest('select[data-duel-speed]');if(sp){document.dispatchEvent(new CustomEvent('mode-duel-speed',{detail:Number(sp.value)}));return}const f=e.target.closest('select[data-f]');if(f){this.setFilter(f.dataset.f,f.value);return}const gs=e.target.closest('select[data-g-sel]');if(gs){this.runOptions[gs.dataset.gSel]=gs.value;if(gs.dataset.gSel==='start')this.runOptions.start_deck='';const sc=this.root.querySelector('.g-scroll'),top=sc?.scrollTop||0;this.renderSetup();const sc2=this.root.querySelector('.g-scroll');if(sc2)sc2.scrollTop=top;return}const el=e.target.closest('[data-g-option]');if(!el)return;this.runOptions[el.dataset.gOption]=el.checked;el.closest('.g-option')?.classList.toggle('on',el.checked);const sum=this.root.querySelector('[data-options-sum]');if(sum)sum.textContent=this.optionsSummary(this.runOptions)};root.addEventListener('change',this.onChange);
  this.onMenu=e=>{const el=e.target.closest('[data-card]');if(el){e.preventDefault();this.inspect(+el.dataset.card)}};root.addEventListener('contextmenu',this.onMenu);
  // A closed mode never draws again: all modes share #app, and a step still running when the player left (Leave shop
  // waits for the fee and focus wheels, then redraws) put this mode's page over the next one (smoke test, 2026-12-20:
  // the Locals Gauntlet hub appeared over Table One and its run could not go on). Wraps each mode's own render.
  const draw=this.render;this.render=(...a)=>this.closed?undefined:draw.apply(this,a);
 }
 destroy(){this.closed=true;this.unkeep?.();for(const [t,f] of [['input',this.onInput],['change',this.onChange],['click',this.onClick],['pointerdown',this.onDown],['pointerup',this.onUp],['pointercancel',this.onUp],['pointerleave',this.onUp],['contextmenu',this.onMenu]])this.root.removeEventListener(t,f);clearTimeout(this.holdTimer)}
 async open(){
  this.root.innerHTML=`<section class="loading"><h1>LOCALS GAUNTLET</h1><p>Shuffling the tables…</p></section>`;
  if(!this.data){this.data=(await this.command('gauntlet-static')).result;keepNamesIn(this.data)}
  if(!this.powers)await this.loadPowers();
  this.tables=new Map(this.data.tables.map(t=>[t.id,t]));
  await this.run('state');
  const r=this.view.run;this.page=r?.pending?'reward':r?.status==='active'?'map':r?.status==='starter'?'starter':'hub';this.render();
 }
 // Sends gauntlet-<action>; the reply carries the new view. Errors from the rules are shown, never thrown at the page.
 async run(action,value){
  if(this.busy)return null;this.busy=true;
  try{const reply=await this.command(this.prefix+'-'+action,value);this.view=reply[this.prefix];return reply.result}
  catch(e){this.dialog(this.modeName,`<p>${esc(ruleMessage(e))}</p>`);return null}
  finally{this.busy=false}
 }
 card(id){return this.cards.get(Number(id))}
 isExtra(id){return !!(this.card(id)?.data.type&(0x40|0x2000|0x800000|0x4000000))}
 kind(id){const t=this.card(id)?.data.type|0;return t&(0x40|0x2000|0x800000|0x4000000)?'Extra':t&1?'Monster':t&2?'Spell':'Trap'}
 // The banlist the deck builder checks: the one of the table selected on the map (Discord, 2026-12-16: in a Free run
 // "ban list in deckbuilding is locked on this table", the first one); a locked table or none selected: the run's own.
 deckBanlist(){const r=this.view?.run;if(!r||r.options?.no_banlist||!this.tables)return r?.banlist;const t=this.tables.get(this.selectedTable);return t&&r.available&&this.tableState(t)!=='locked'?t.banlist:r.banlist}
 limit(id,banlist=this.deckBanlist()){if(this.page==='deck-edit'&&this.edit)return this.edit.info.limits[String(id)]??3;const l=this.data.banlists[banlist]?.[String(id)];return l===undefined?3:l}
 cardTile(id,{attr='',selected=false,count=null,badge='',rarity=''}={}){
  const c=this.card(id),lim=this.limit(id),rr=RARITY_LABEL[rarity]?rarity:'';
  return `<button class="g-card${selected?' selected':''}${lim<3?' g-lim'+lim:''}${rr?' g-r-'+rr:''}" data-card="${id}" data-ctype="${c?this.kind(id).toLowerCase():''}" ${attr} title="${esc(c?.name||id)}${rr?' · '+RARITY_NAME[rr]:''}"><img loading="lazy" decoding="async" src="assets/cards/${id}.jpg" alt="${esc(c?.name||'')}">${lim<3?`<i class="g-limit">${lim}</i>`:''}${FOIL_KINDS.has(rr)?`<i class="foil" data-foil="${rr}" aria-hidden="true"></i>`:''}${rr?`<i class="g-rarity" data-r="${rr}">${RARITY_LABEL[rr]}</i>`:''}${this.scoreBadge(id)}${count!==null?`<b class="g-count">${count}</b>`:''}${badge}</button>`;
 }
 // Card score (2026-11-29): the card's power, 0-100 (card_play.py powers: card data, CPU duels and this device's duels),
 // in the card's upper left corner on every card of the Gauntlet, Table One and Draft Night screens.
 scoreBadge(id){const v=this.powers?.get(Number(id));return v?`<i class="g-score" data-tier="${v>=60?3:v>=35?2:v>=15?1:0}">${v}</i>`:''}
 // ---- Deck builder filters (2026-11-29), shared by the Gauntlet's, Table One's and Draft Night's deck editors ----
 // Search (name or text), Attribute, Monster type, Level/Rank/Link, minimum score, and the sort: score first by default.
 filters(){return this.filterState??={q:'',attr:'',race:'',level:'',min:'',sort:'score'}}
 setFilter(key,value){this.filters()[key]=value;if(this.pageAt)this.pageAt.deckpool=0;this.refreshFilters()}
 // Redraws the page but keeps the search box's focus and caret and the scroll position.
 refreshFilters(){const el=document.activeElement,key=el?.dataset?.f??(el?.matches?.('[data-col-q]')?'col-q':undefined),pos=el?.selectionStart,scroll=this.root.querySelector('.g-scroll')?.scrollTop;this.render();const s=this.root.querySelector('.g-scroll');if(s&&scroll!=null)s.scrollTop=scroll;if(key){const n=this.root.querySelector(key==='col-q'?'[data-col-q]':`[data-f="${key}"]`);n?.focus();if(pos!=null)try{n.setSelectionRange(pos,pos)}catch{}}}
 power(id){return this.powers?.get(Number(id))||0}
 sortIds(ids){
  const sort=this.filters().sort,k={Monster:0,Spell:1,Trap:2,Extra:3},nm=id=>String(this.card(id)?.name||''),num=(id,f)=>Number(this.card(id)?.[f])||0;
  const by={score:(a,b)=>this.power(b)-this.power(a),name:()=>0,atk:(a,b)=>num(b,'atk')-num(a,'atk'),def:(a,b)=>num(b,'defense')-num(a,'defense'),level:(a,b)=>num(b,'level')-num(a,'level'),kind:(a,b)=>k[this.kind(a)]-k[this.kind(b)]}[sort]||(()=>0);
  return [...ids].sort((a,b)=>by(a,b)||nm(a).localeCompare(nm(b)));
 }
 applyFilters(ids){
  const f=this.filters(),q=f.q.trim().toLowerCase(),monster=id=>['Monster','Extra'].includes(this.kind(id));
  return this.sortIds(ids.filter(id=>{const c=this.card(id);if(!c)return !q&&!f.attr&&!f.race&&!f.level&&!f.min;
   if(q&&!String(c.name).toLowerCase().includes(q)&&!String(c.desc||'').toLowerCase().includes(q))return false;
   if(f.attr&&(!monster(id)||c.attribute!==f.attr))return false;
   if(f.race&&(!monster(id)||c.race!==f.race))return false;
   if(f.level&&(!monster(id)||String(c.level)!==f.level))return false;
   if(f.min&&this.power(id)<Number(f.min))return false;
   return true}));
 }
 filterBar(ids){
  const f=this.filters(),mons=ids.map(id=>this.card(id)).filter(c=>c&&c.data?.type&1);
  const opts=(values,cur,label)=>`<option value="">${label}</option>`+[...values].map(v=>`<option value="${esc(v)}"${String(v)===cur?' selected':''}>${esc(v)}</option>`).join('');
  const attrs=new Set(mons.map(c=>c.attribute).filter(Boolean).sort()),races=new Set(mons.map(c=>c.race).filter(Boolean).sort()),levels=new Set(mons.map(c=>c.level).filter(x=>x>0).sort((a,b)=>a-b));
  const sorts=[['score','Sort: score'],['name','Sort: name'],['atk','Sort: ATK'],['def','Sort: DEF'],['level','Sort: Level'],['kind','Sort: card kind']];
  const active=f.q||f.attr||f.race||f.level||f.min;
  return `<div class="g-filters"><input type="search" data-f="q" placeholder="Search name or text" value="${esc(f.q)}" aria-label="Search name or text">
   <select data-f="attr" aria-label="Attribute">${opts(attrs,f.attr,'Attribute')}</select>
   <select data-f="race" aria-label="Monster type">${opts(races,f.race,'Monster type')}</select>
   <select data-f="level" aria-label="Level, Rank or Link">${opts(levels,f.level,'Level / Rank')}</select>
   <select data-f="min" aria-label="Minimum score">${[['','Any score'],['15','Score 15+'],['35','Score 35+'],['60','Score 60+']].map(([v,l])=>`<option value="${v}"${v===f.min?' selected':''}>${l}</option>`).join('')}</select>
   <select data-f="sort" aria-label="Sort">${sorts.map(([v,l])=>`<option value="${v}"${v===f.sort?' selected':''}>${l}</option>`).join('')}</select>
   ${active?'<button data-g="filters-clear">Clear filters</button>':''}</div>`;
 }
 async loadPowers(){try{const r=await this.command('cardplay-powers');this.powers=new Map(Object.entries(r.result||{}).map(([k,v])=>[Number(k),v]))}catch{this.powers??=new Map()}}
 holdStart(e){const el=e.target.closest('[data-card]');if(!el)return;clearTimeout(this.holdTimer);this.held=false;this.holdTimer=setTimeout(()=>{this.held=true;this.inspect(+el.dataset.card)},HOLD_MS)}

 render(){
  const r=this.view?.run;
  if(this.page==='ending'&&this.view.run?.ending)return this.renderEnding(this.view.run.ending);
  if(this.page==='collection')return this.renderCollection();
  if(this.page==='catalog')return this.renderCatalog();
  if(this.page==='product'&&this.product)return this.renderProduct();
  if(this.page==='deck-edit'&&this.edit)return this.renderDeckEdit();
  if(this.page==='setup')return this.renderSetup();
  if(this.page==='portraits')return this.renderPortraits();
  if(this.page==='relics')return this.renderRelics();
  if(this.page==='starter'&&r?.status==='starter')return this.renderStarter();
  if(r?.status==='active'&&r.opening&&['map','starter','reward'].includes(this.page))return this.renderOpening();
  if(this.page==='reward'&&r?.pending)return this.renderReward();
  if(this.page==='deck'&&r?.status==='active')return this.renderDeck();
  if(this.page==='map'&&r?.status==='active')return this.renderMap();
  this.page='hub';return this.renderHub();
 }
 // Translated since 2026-12-16 (user: "Translate into all other languages"): every text has a catalogue entry, so the
 // pattern translator no longer guesses (it once turned "Choose a starter" into "a starter wählen"); names use only
 // their own entries (keepNamesIn in i18n.js).
 // The mode's background (planner, data/mode-overrides.json "backgrounds", 2026-11-29); none keeps the app's own.
 // Duel speed (user, 2026-11-30: "an option for gauntlet, draft night and table one to change duel speed"): one
 // setting for all three modes' duels (mobile.js keeps it in the settings); animations and the CPU's pace.
 duelSpeedOption(){const cur=Number(globalThis.modeDuelSpeed)||1;return `<label class="g-option g-speed-pick"><span><strong>Duel speed</strong><small>How fast animations and the CPU's moves play in these duels.</small></span><select data-duel-speed aria-label="Duel speed">${[[1,'Normal'],[1.5,'Fast'],[2,'Faster'],[3,'Fastest']].map(([v,n])=>`<option value="${v}" ${cur===v?'selected':''}>${n}</option>`).join('')}</select></label>`}
 // Header buttons (user 2026-12-04: "a lot of top navigation bars have the problem of too wide buttons"): Back is the
 // game's 44px X icon as on every other menu page, and Deck N a deck icon with the count as a badge, so the title keeps
 // its room. Text actions (Save, Fill to 40, ...) stay text; on narrow screens they wrap under the title (gauntlet.css).
 compactTools(tools){
  const icon=d=>`<svg class="navigation-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  return String(tools||'')
   .replace(/<button data-g="([\w-]+)">Back<\/button>/g,(m,a)=>`<button class="navigation-icon-button g-back" data-g="${a}" aria-label="Back" title="Back">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button>`)
   .replace(/<button data-g="deck" title="Deck">Deck (\d+)<\/button>/,(m,n)=>`<button class="navigation-icon-button g-deck-btn" data-g="deck" aria-label="Deck (${n} cards)" title="Deck (${n} cards)">${icon('<rect x="8" y="2.5" width="12" height="16" rx="1.8"/><path d="M5 6v13.5A2 2 0 0 0 7 21.5h9"/>')}<span class="g-deck-count">${n}</span></button>`);
 }
 shell(title,tools,body,cls=''){const bg=this.content?.modeArt?.backgrounds?.[this.screen];tools=this.compactTools(tools);return `<section class="page gauntlet-page ${cls}${bg?' g-has-bg':''}${/<button(?![^>]*navigation-icon-button)(?![^>]*g-fav)(?![^>]*data-g="abandon")/.test(tools)?' g-text-tools':''}"${bg?` style="--g-bg:url('${esc(bg)}')"`:''}><header><h2>${title}</h2><div class="tools">${tools}</div></header><div class="scroll g-scroll">${body}</div></section>`}

 // The hub's lead in whole sentences, translated here (Discord Dec 18: "Eine Reise durch ... von Legend of Blue Eyes to
 // Eternity Code: 75 levels, 432 tables. You start ..." showed half English: the page translator only saw the pieces
 // between the product names). The product names stay as written.
 hubLead(){
  const fill=(text,...v)=>esc(tr(text)).replace(/\{(\d+)\}/g,(m,n)=>v[n]??m),goal=this.data.tables.find(t=>t.goal)?.product||'';
  return [fill('A journey through Yu-Gi-Oh! history, from {0} to {1}: {2} levels, {3} tables.','<b>Legend of Blue Eyes</b>',`<b>${esc(goal)}</b>`,this.data.maxLevel,this.data.tables.length),
   fill('You start with a starter deck and {0} boosters of a focus you choose.',this.data.startBoosters||4),
   ...['Each win costs a table fee of random cards; then you exchange cards with the table\'s reward.','Too many losses at one table end the run.','Presets and settings make a run shorter, easier or harder.'].map(x=>esc(tr(x)))].join(' ');
 }
 renderHub(){
  const a=this.view.archive,r=this.view.run,ended=r&&['failed','complete','abandoned'].includes(r.status);
  const best=a.best?.[0]&&typeof a.best[1]==='string'?a.best[1]:'—';
  this.root.innerHTML=this.shell('Locals Gauntlet',`<button data-g="exit">Back</button>`,`
   <div class="g-hub">
    <p class="g-lead" data-no-i18n>${this.hubLead()}</p>
    ${ended?`<div class="g-ended panel"><h3>${r.status==='complete'?'Gauntlet cleared!':'Run over'}</h3><p>${esc(r.ended||'')}</p><p>Reached ${r.progress?.[0]?esc(r.progress[1]):'no table cleared'} · ${r.total_losses} losses</p>${r.ending?'<button data-g="ending">Run summary</button>':''}</div>`:''}
    <div class="g-stats"><div><small>Runs</small><strong>${a.runs}</strong></div><div><small>Cleared</small><strong>${a.wins}</strong></div><button class="g-stat-link" data-g="catalog" title="Product catalogue: every table's product"><small>Best table</small><strong>${best}</strong></button><div><small>Duels won</small><strong>${a.duels_won}</strong></div><button class="g-stat-link" data-g="collection" data-tab="cards" title="Collected and missing cards"><small>Cards owned</small><strong>${this.view.discovered.toLocaleString()} / ${(this.data.totals?.cards||0).toLocaleString()}</strong></button><button class="g-stat-link" data-g="collection" data-tab="duelists" title="Found and missing duelists"><small>Duelists found</small><strong>${(this.view.met||0).toLocaleString()} / ${(this.data.totals?.duelists||0).toLocaleString()}</strong></button></div>
    <div class="g-actions dn-float">${r&&r.status==='active'?`<button class="primary" data-g="continue">Continue run</button>`:''}${r&&r.status==='starter'?`<button class="primary" data-g="continue">Choose your starter</button>`:''}<button class="${r&&['active','starter'].includes(r.status)?'':'primary'}" data-g="new">New run</button></div>
   </div>`);
 }

 // ---- Start screen (2026-11-29): portrait, its relic slot and the run's options ----
 iconSrc(id){id=id||'v-vagabond';return id.startsWith('p-')?`assets/${portraitPath(id.slice(2))}`:`assets/gauntlet/icons/${id}.jpg`}
 iconName(id){return this.view.icons?.find(i=>i.id===id)?.name||''}
 playerName(){return this.view.run?.name||this.view.archive.name||'Vagabond'}
 relicName(key){return key==='random'?'Random relic':this.content.artifacts?.[key]?.[0]||key}
 relicText(key){return key==='random'?'A different relic, picked at random, for every run.':this.content.artifacts?.[key]?.[2]||''}
 relicArt(key){if(key==='random')return 'assets/card-back.jpg';const art=this.content.artifactInfo?.[key]?.art;return art?relicImage(art):''}
 // Relic helpers shared by the three modes (2026-11-29): the picker list, a slot button and a one-line relic label.
 relicKeys(){return (this.content.sandboxRelics||[]).filter(k=>this.content.artifacts?.[k])}
 relicButtons(cur,action,assigned=null,empty='No relic.'){
  const one=k=>`<button class="g-relic${k===cur?' active':''}" data-g="${action}" data-key="${esc(k)}"><img loading="lazy" src="${this.relicArt(k)}" alt=""><span><strong>${esc(this.relicName(k))}${k===assigned?' <em class="g-assigned">Assigned</em>':''}</strong><small>${esc(this.relicText(k))}</small></span></button>`;
  const keys=this.relicKeys(),first=assigned&&keys.includes(assigned)?[assigned]:[];
  return `<div class="g-relics"><button class="g-relic${cur?'':' active'}" data-g="${action}" data-key=""><span class="g-relic-empty">–</span><span><strong>Empty slot</strong><small>${esc(empty)}</small></span></button><button class="g-relic${cur==='random'?' active':''}" data-g="${action}" data-key="random"><span class="g-relic-empty">?</span><span><strong>Random</strong><small>A relic picked at random when the run starts.</small></span></button>${[...first,...keys.filter(k=>k!==assigned)].map(one).join('')}</div>`;
 }
 relicSlot(key,action,hint){return `<button class="g-relic-slot${key?' filled':''}" data-g="${action}" aria-label="Relic slot">${key?`<img src="${this.relicArt(key)}" alt=""><span><strong>${esc(this.relicName(key))}</strong><small>${esc(this.relicText(key))}</small></span>`:`<span class="g-relic-empty">+</span><span><strong>Relic slot</strong><small>${esc(hint||'Empty: tap to choose a relic.')}</small></span>`}</button>`}
 relicLine(key,who='Relic'){return key?`<small class="g-relic-line" title="${esc(this.relicText(key))}"><img src="${this.relicArt(key)}" alt="">${esc(who)}: <b>${esc(this.relicName(key))}</b></small>`:''}
 // The folded Run options' one-line summary (2026-12-09); a toggle updates it in place.
 optionsSummary(o){return [['relic','Relic'],['carry','LP carry over'],['speed','Speed run'],['free','Free run'],['no_side','No side products'],['no_elite','No elite duels'],['no_banlist','No banlist']].filter(([k])=>o[k]).map(([,l])=>l).join(' · ')||'None on'}
 renderSetup(){
  const a=this.view.archive,id=a.portrait,relic=id?a.slots?.[id]:null,o=this.runOptions;if(!relic)o.relic=false;
  const toggle=(key,title,text,disabled=false)=>`<label class="g-option${o[key]?' on':''}${disabled?' disabled':''}"><input type="checkbox" data-g-option="${key}" ${o[key]?'checked':''} ${disabled?'disabled':''}><span><strong>${title}</strong><small>${text}</small></span></label>`;
  this.root.innerHTML=this.shell('New Gauntlet run',`<button data-g="hub">Back</button>`,`
   <div class="g-hub g-setup">
    <div class="panel g-setup-who">
     <button class="g-portrait-pick" data-g="portraits" aria-label="Choose your portrait">${id?`<img src="${this.iconSrc(id)}" alt="">`:'<span class="g-portrait-empty">?</span>'}<small>Change</small></button>
     <label class="g-setup-name"><small>Your name in duels</small><input class="g-name-input" data-g-name maxlength="24" value="${esc(this.nameDraft??a.name??'Vagabond')}" aria-label="Your name in duels"><small class="muted">A duelist's portrait fills in their name.</small></label>
     <button class="g-relic-slot${relic?' filled':''}" data-g="relics" ${id?'':'disabled'} aria-label="Relic slot">${relic?`<img src="${this.relicArt(relic)}" alt=""><span><strong>${esc(this.relicName(relic))}</strong><small>${esc(this.relicText(relic))}</small></span>`:`<span class="g-relic-empty">+</span><span><strong>Relic slot</strong><small>${id?'Empty: tap to choose a relic for this portrait.':'Choose a portrait first.'}</small></span>`}</button>
    </div>
    ${this.setupSettings(o)}
    <details class="dn-fold" data-fold="options"><summary>Run options <small data-options-sum>${esc(this.optionsSummary(o))}</small></summary>
    <div class="g-options">
     ${toggle('relic','Activate relic',(relic==='random'?'A random relic, picked when the run starts, plays in every duel.':relic?`${esc(this.relicName(relic))} plays in every duel of this run.`:'Put a relic in your portrait\'s slot to use it.')+(relic?' Every opponent plays their own relic too.':''),!relic)}
     ${toggle('carry','LP carry over','The LP you have left after a win start your next duel. A loss or a draw starts the next duel at full LP.')}
     ${toggle('speed','Speed run','4000 LP for both duelists, Main Decks from 20 cards, and only three Monster and Spell & Trap zones each.')}
     ${toggle('free','Free run','No table fee and no retiring, cleared tables stay open for new rewards, no loss limit, and you choose every opponent. Sets no records.')}
     ${toggle('no_side','No side products','Leave out the side-product tables (starter and structure decks, tournament packs and promo cards): only the boosters and their elite duels.')}
     ${toggle('no_elite','No elite duels','Leave out the elite tables. The last table left wins the run.')}
     ${toggle('no_banlist','No banlist','Your deck ignores every table banlist: each card may be played up to 3 times. Opponents keep their decks.')}
     ${this.duelSpeedOption()}
    </div></details>
    <div class="g-actions dn-float"><button class="primary" data-g="start-run">Start run</button></div>
   </div>`,'g-setup-page');
 }
 // The run settings (user, 2026-12-07): a preset row, the settings it sets, and the starting point (any core booster,
 // and its starter: the usual starter offers, or the deck of a random or chosen duelist there). Changing a setting by hand makes the preset Custom.
 presetOf(o){return Object.entries(this.data.presets||{}).find(([,v])=>Object.entries(v).every(([k,x])=>o[k]===x))?.[0]||'custom'}
 setupSettings(o){
  const seg=(key,choices=SETTING_CHOICES[key],text=SETTING_TEXT[key])=>`<div class="g-setting"><div><strong>${text[0]}</strong><small>${text[1]}</small></div><div class="g-seg">${choices.map(([v,l])=>`<button class="${o[key]===v?'on':''}" data-g="set-opt" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div></div>`;
  const cores=this.data.tables.filter(t=>t.type==='coreBooster'),st=this.tables.get(o.start)||cores[0],eras=this.data.eras||[[1,'Classic']];
  const eraOf=lv=>eras.filter(([l])=>l<=lv).pop()[1],groups=[];
  for(const t of cores){const e=eraOf(t.level);if(groups.at(-1)?.[0]!==e)groups.push([e,[]]);groups.at(-1)[1].push(t)}
  const startSel=`<select data-g-sel="start" aria-label="Starting point">${groups.map(([e,list])=>`<optgroup label="${esc(e)} era">${list.map(t=>`<option value="${esc(t.id)}" ${t.id===st.id?'selected':''}>Level ${t.level} · ${esc(productName(t))} (${esc(String(t.date||'').slice(0,4))})</option>`).join('')}</optgroup>`).join('')}</select>`;
  const deckSel=`<select data-g-sel="start_deck" aria-label="Starter deck"><option value="" ${!o.start_deck?'selected':''}>Usual starters (choose 1 of ${this.data.starterOffers||3} themes)</option><option value="random" ${o.start_deck==='random'?'selected':''}>A random duelist's deck</option>${st.opponents.map(id=>{const d=this.data.decks[id];return `<option value="${esc(id)}" ${o.start_deck===id?'selected':''}>${esc(d.character||d.name)} · ${esc(d.name)}</option>`}).join('')}</select>`;
  const ch=this.data.boosters[st.reward?.choice];
  return `<h3 class="g-sub">Preset</h3>
    <div class="g-presets">${Object.entries(PRESET_INFO).map(([k,[name,text]])=>`<button class="g-preset${o.preset===k?' on':''}" data-g="preset" data-key="${k}" ${k==='custom'?'disabled':''}><strong>${name}</strong><small>${text}</small></button>`).join('')}</div>
    <details class="dn-fold" data-fold="settings"><summary>Settings <small>${esc([['length','',''],['fee','Fee: ',''],['pool','',' pool'],['losses','',' losses']].map(([k,pre,post])=>{const l=(SETTING_CHOICES[k].find(([v])=>v===o[k])||[])[1];return l?pre+l+(k==='losses'&&l==='1'?' loss':post):''}).filter(Boolean).join(' · ')+(o.shop?' · Shop':'')+(o.adaptive&&o.adaptive!=='off'?' · Adaptive: '+ADAPTIVE_NAME[o.adaptive]:''))}</small></summary>
    <div class="g-settings">${seg('length')}${seg('fee')}${seg('pool')}${seg('losses')}${seg('shop',[[false,'Off'],[true,'On']],['Duel Points shop','Every win pays Duel Points for what you did in the duel. Spend them right after the duel: protect a pool card from the table fee, buy a card of the product, or spin the staple wheel.'])}${seg('adaptive',SETTING_CHOICES.adaptive,ADAPTIVE_TEXT)}</div></details>
    <details class="dn-fold" data-fold="start"><summary>Starting point <small>Level ${st.level} · ${esc(productName(st))}${o.start_deck?' · '+(o.start_deck==='random'?'random deck':esc(this.data.decks[o.start_deck]?.character||'duelist deck')):''}</small></summary>
    <div class="g-settings g-start-point">
     <label class="g-setting"><div><strong>Start at</strong><small>Any core booster. Its tables come first; the ones before it are left out.${o.length==='era'?` One era ends with the ${esc(eraOf(st.level))} era.`:''}</small></div>${startSel}</label>
     <label class="g-setting"><div><strong>Starter deck</strong><small>The usual starter themes, or the deck of one of the ${st.opponents.length} duelists at ${esc(productName(st))} (random or chosen). That duelist does not sit at your first table.</small></div>${deckSel}</label>
     <p class="muted g-start-note">${(f=>fillT((o.start_deck?(o.start_deck==='random'?"You start with a random duelist's deck and {0} boosters of {1}":"You start with {2}'s deck and {0} boosters of {1}"):'You start with your starter deck and {0} boosters of {1}')+(f?' with a focus you choose.':'.'),this.data.startBoosters||4,esc(st.product),esc(this.data.decks[o.start_deck]?.character||'')))(ch?.focus?.length>1)}</p>
    </div></details>`;
 }
 renderPortraits(){
  const a=this.view.archive,list=this.view.icons||[],oc=list.filter(i=>!i.id.startsWith('p-')),won=list.filter(i=>i.id.startsWith('p-'));
  const tile=i=>`<button class="g-icon${a.portrait===i.id?' active':''}" data-g="pick-portrait" data-id="${esc(i.id)}" title="${esc(i.name||'')}"><img loading="lazy" src="${this.iconSrc(i.id)}" alt="">${a.slots?.[i.id]?`<img class="g-icon-relic" src="${this.relicArt(a.slots[i.id])}" alt="" title="${esc(this.relicName(a.slots[i.id]))}">`:''}${i.name?`<span>${esc(i.name)}</span>`:''}</button>`;
  this.root.innerHTML=this.shell('Choose your portrait',`<button data-g="setup">Back</button>`,`
   <p class="g-lead">Every portrait has a relic slot of its own. Beat a duelist in the Gauntlet to unlock their portrait.</p>
   <h3 class="g-sub">Duelists <small>${oc.length}</small></h3><div class="g-icons">${oc.map(tile).join('')}</div>
   <h3 class="g-sub">Unlocked in the Gauntlet <small>${won.length}</small></h3><div class="g-icons">${won.map(tile).join('')||'<p class="muted">None yet: beat a duelist at a table.</p>'}</div>`,'g-portraits-page');
 }
 renderRelics(){
  const a=this.view.archive,id=a.portrait,cur=a.slots?.[id],keys=(this.content.sandboxRelics||[]).filter(k=>this.content.artifacts?.[k]);
  this.root.innerHTML=this.shell('Relic slot',`<button data-g="setup">Back</button>`,`
   <div class="g-relic-head"><img src="${this.iconSrc(id)}" alt=""><p class="g-lead">Choose the relic for this portrait. It plays only in runs with <b>Activate relic</b> on; then every opponent plays their own relic too. <b>Assigned</b> marks the portrait's own relic.</p></div>
   ${this.relicButtons(cur,'pick-relic',this.view.assigned?.[id])}`,'g-relics-page');
 }

 // ---- Ending screen (2026-11-29), shared by the Gauntlet, Table One and Draft Night (run_stats.py ending()) ----
 renderEnding(e){
  const n=x=>typeof x==='string'&&!Number.isFinite(Number(x))?x:Number(x||0).toLocaleString(),st=e.stats||{};  // '–' stays a dash (was NaN)
  const tiles=(list,label)=>list.length?`<div class="g-grid g-end-cards">${list.map(([id,v])=>this.cardTile(id,{badge:`<b class="g-end-tag">${label(v)}</b>`})).join('')}</div>`:'<p class="muted">None.</p>';
  const deck=e.deck||{main:[],extra:[]},all=[...deck.main,...deck.extra];
  const deckTiles=[...new Set(all)].map(id=>this.cardTile(id,{count:all.filter(x=>x===id).length})).join('');
  const bars=(obj)=>{const rows=Object.entries(obj||{}).filter(([,v])=>v>0),max=Math.max(1,...rows.map(([,v])=>v));return rows.length?rows.map(([k,v])=>`<div class="g-end-bar"><span>${esc(k)}</span><i style="width:${(100*v/max).toFixed(1)}%"></i><b>${v}</b></div>`).join(''):'<p class="muted">None.</p>'};
  const stats=[['Duels',st.duels],['Wins',st.wins],['Losses',Math.max(0,(st.duels||0)-(st.wins||0))],['Battle damage',st.battleDamage],['Effect damage',st.effectDamage],['Damage taken',st.damageTaken??'–'],['Attacks',st.attacks],['Summons',st.summons],['Extra Deck summons',st.extraSummons],['Turns per duel',st.avgTurns]];
  // The run as one image like the normal game's end-of-run tablet, ready to copy or download; the details follow.
  const share=runCard.mountModeCard?`<div class="g-end-share"><figure class="run-card"><canvas class="run-card-canvas" width="1080" height="1350" role="img" aria-label="Run summary"></canvas></figure><div class="run-card-share"><button class="primary run-card-copy" data-g="card-copy" disabled>Copy image</button><button class="run-card-copy run-card-save" data-g="card-save" disabled>Download</button><p class="run-card-status" role="status" aria-live="polite"></p></div></div>`:'';
  this.root.innerHTML=this.shell('Run summary',`<button data-g="hub">Back</button>`,`
   <div class="g-hub g-ending">
    ${share}
    <div class="panel g-end-hero"><img src="${this.iconSrc(e.identity?.icon)}" alt=""><div><small>${esc(e.identity?.name||'')}</small><h3>${esc(e.result)}</h3><p>${esc(e.sub||'')}</p><p class="g-chips">${(e.settings||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</p></div></div>
    <div class="g-stats g-end-stats">${stats.map(([k,v])=>`<div><small>${k}</small><strong>${k==='Turns per duel'?v||0:n(v)}</strong></div>`).join('')}</div>
    <details class="dn-fold" data-fold="end-details"><summary>Details <small>duelists beaten, cards, picks and deck</small></summary>
    <h3 class="g-sub">Duelists beaten <small>${(e.beaten||[]).length}</small></h3>
    <div class="dn-faces g-end-beaten">${(e.beaten||[]).map(b=>`<figure><img loading="lazy" src="${this.iconSrc(b.icon)}" alt=""><figcaption>${esc(b.name)}</figcaption></figure>`).join('')||'<p class="muted">None.</p>'}</div>
    <div class="g-end-columns">
     <section><h3 class="g-sub">Most activated</h3>${tiles(e.activated||[],v=>'×'+v)}</section>
     <section><h3 class="g-sub">Score up</h3>${tiles(e.up||[],v=>'+'+v)}</section>
     <section><h3 class="g-sub">Score down</h3>${tiles(e.down||[],v=>'−'+Math.abs(v))}</section>
    </div>
    <div class="g-end-columns">
     <section><h3 class="g-sub">Cards picked <small>${e.picked?.count||0}</small></h3>${bars(e.picked?.kinds)}</section>
     <section><h3 class="g-sub">Monster types picked</h3>${bars(e.picked?.races)}</section>
    </div>
    <h3 class="g-sub">Deck <small>${deck.main.length} Main${deck.extra.length?' · '+deck.extra.length+' Extra':''}</small></h3>
    <div class="g-mini">${deckTiles||'<p class="muted">Empty.</p>'}</div>
    </details>
    <div class="g-actions dn-float"><button class="primary" data-g="hub">Continue</button></div>
   </div>`,'g-ending-page');
  this.ending=e;
  const canvas=this.root.querySelector('.run-card-canvas');
  if(canvas)runCard.mountModeCard(canvas,e,{card:id=>this.card(id),cardImage:id=>`assets/cards/${id}.jpg`,relicImage,iconSrc:id=>this.iconSrc(id),content:this.content,assetURL})
   .then(()=>{if(canvas.isConnected)this.root.querySelectorAll('.run-card-copy').forEach(b=>b.disabled=false)})
   .catch(err=>{console.error(err);const s=this.root.querySelector('.run-card-status');if(s)s.textContent='The run summary image could not be drawn.'});
 }

 // The start (user, 2026-12-07): a starter deck without a reserve, then four boosters of a focus the player picks from
 // the starting point's core booster (gauntlet.py choose_starter, choose_start_focus).
 renderStarter(){
  const r=this.view.run,n=this.data.startBoosters||4,t=this.tables.get(r.options?.start)||this.data.tables[0];
  if(r.starter&&r.start_offers){
   const s=this.data.starters.find(x=>x.id===r.starter),choice=t.reward?.choice,ch=this.data.boosters[choice];
   this.root.innerHTML=this.shell('Choose your boosters','',`<p class="g-lead">${esc(s?.label||r.starter_label||'Your starter')} is your deck. Now open ${n} boosters of ${esc(t.product)}: choose their focus. Each booster: four cards from the whole set, three from the focus, one focus Rare or better.</p><div class="g-focus g-start-focus">${r.start_offers.map(id=>{const f=ch.focus.find(x=>x.id===id),face=this.data.faces?.[choice+':'+id];return `<button class="g-focus-option" data-g="start-focus" data-id="${esc(id)}">${face?`<img src="assets/cards/${face}.jpg" alt="">`:''}<strong>${esc(f?.label||id)}</strong></button>`}).join('')}</div>`,'g-reward-page');
   return;
  }
  this.root.innerHTML=this.shell('Choose a starter',`<button data-g="hub">Back</button>`,`<p class="g-lead">Pick one theme. Its 40-card deck becomes your card pool; then you open ${n} boosters of ${esc(t.product)} with a focus you choose. Hold a card to read it.</p><div class="g-starters">${r.offers.map(id=>{const s=this.data.starters.find(x=>x.id===id),deck=[...s.main,...s.extra],uniq=[...new Set(deck)];return `<article class="g-starter panel"><h3>${esc(s.label)}</h3><p>${esc(s.text)}</p><div class="g-mini">${uniq.map(c=>this.cardTile(c,{count:deck.filter(x=>x===c).length})).join('')}</div><button class="primary" data-g="starter" data-id="${esc(id)}">Start with ${esc(s.label)}</button></article>`}).join('')}</div>`);
 }
 // The opened start boosters, once, before the map.
 renderOpening(){
  const o=this.view.run.opening;
  this.root.innerHTML=this.shell(esc(o.label||'Your boosters'),`<button class="primary" data-g="opening-seen">Continue</button>`,`<p class="g-lead">${o.cards.length} cards from ${esc(o.product||'')} join your pool. Hold a card to read it.</p>${this.raritySummary(o.rarities)}<div class="g-grid g-reveal">${o.cards.map((id,i)=>this.cardTile(id,{attr:`style="--i:${i}"`,rarity:o.rarities?.[i]})).join('')}</div><div class="g-actions dn-float"><button class="primary" data-g="opening-seen">Continue to the map</button></div>`,'g-reward-page');
 }

 tableState(t){const r=this.view.run;if(r.tables[t.id]==='cleared')return 'cleared';if(r.available.includes(t.id))return 'open';return 'locked'}
 renderMap(){
  const r=this.view.run,levels=new Map(),inRun=this.runTables(r);for(const t of inRun){if(!levels.has(t.level))levels.set(t.level,[]);levels.get(t.level).push(t)}
  if(!this.selectedTable||!this.tables.has(this.selectedTable))this.selectedTable=r.retry||r.available[0]||this.data.tables[0].id;
  const t=this.tables.get(this.selectedTable),main=r.deck.main.length;
  // Empty first (2026-12-11, timed in Chrome with 432 tables): writing the page over a drawn map in one step took 6-7 s
  // (drawing an opponent, every redraw on the map); emptying it and then writing takes about 30 ms.
  this.root.replaceChildren();
  this.root.innerHTML=this.shell('Locals Gauntlet',`<span class="g-progress">${r.progress?.[0]?`${r.progress[0]}/${inRun.length}<span class="g-lbl"> cleared</span>`:`<span class="g-lbl">Table </span>${esc(String(inRun[0]?.label||'1-A').replace('Table ',''))}`}</span><button data-g="deck" title="Deck">Deck ${main}</button>${this.favButton()}<button data-g="abandon" title="Abandon" aria-label="Abandon">⚑<span class="g-lbl"> Abandon</span></button><button data-g="hub">Back</button>`,`
   <div class="g-map-layout">
    ${this.zigzagMap(inRun,t,r)}
    ${this.mapDetail(r,inRun)}
   </div>`,'g-map-page');
  this.root.querySelector('.g-node.active')?.scrollIntoView({block:'center'});
  const tk=this.root.querySelector('.g-token');if(tk)setTimeout(()=>{tk.style.left=tk.dataset.x+'%';tk.style.top=tk.dataset.y+'px'},60);
 }

 // The table panel beside the map. A click on a table (user, 2026-12-11: "when you click from node to node. It takes a
 // while to update") swaps only this panel and the highlighted table instead of drawing every table of the run again.
 mapDetail(r,inRun){
  const t=this.tables.get(this.selectedTable),st=this.tableState(t),opp=r.opponents?.[t.id]?this.data.decks[r.opponents[t.id]]:null,losses=r.losses[t.id]||0,free=!!r.options?.free,playable=st==='open'||free&&st==='cleared';
  // The server checks the next table's banlist; a Free run may pick any open table, so the banlist lines are the selected table's.
  const probs=[...(r.problems||[]).filter(p=>!/ under the .* list\.$/.test(p)),...this.deckProblems(r.deck).filter(p=>/ under /.test(p))];r.problems=probs;
  const deckOk=!probs.length,main=r.deck.main.length,extra=r.deck.extra.length;
  // The reward as a card count (user, 2026-11-29: "Reward: 3 to 9 cards"): at least the table fee, at most the keep limit.
  const keepMax=t.reward?.kind==='booster'?this.data.boosters[t.reward.choice].keep:t.reward?.kind==='elite'?t.reward.keep:t.reward?.kind==='side'?this.data.sides[t.reward.pool].keep:0,keepMin=free?0:Math.min(r.options?.fee??this.data.rules.tableFee,keepMax);
  const rewardText=keepMax?(keepMin===keepMax?`${keepMax} cards`:free?`up to ${keepMax} cards`:`${keepMin} to ${keepMax} cards`)+(t.id===inRun[inRun.length-1]?.id?'. Clearing it wins the Gauntlet.':''):'';
  return `<aside class="g-detail panel">
     ${t.art||this.data.banners?.[t.id]?`<img class="g-banner" src="${esc(this.data.banners?.[t.id]||`assets/gauntlet/banners/${t.id}.jpg`)}" alt="${esc(t.product)}">`:''}
     <h3>${esc(t.label)} · ${esc(t.product)}</h3>
     <p class="g-meta">${esc(TYPE_LABEL[t.type]||t.type)} · ${esc(t.date||'')} · Banlist: ${esc(t.banlist)}</p>
     ${t.history?`<p class="g-history">${esc(t.history)}</p>`:''}
     ${opp&&st!=='locked'?`<div class="g-opponent"><img src="assets/gauntlet/portraits/${opp.portrait}.jpg" alt=""><div><strong>${esc(opp.character)}</strong><small>${esc(opp.name)}${opp.concept?' · '+esc(opp.concept):''}</small>${r.options?.relic?this.relicLine(this.data.relics?.[r.opponents[t.id]]):''}<small class="g-score-line">Deck score <b>${(r.options?.speed?this.data.speedScores:this.data.scores)?.[r.opponents[t.id]]??'–'}</b> · yours <b>${r.deck_score??'–'}</b>${r.options?.speed?' · speed decks':''}</small></div></div>`:
      st==='open'?`<div class="g-opponent g-undrawn"><div class="g-pool-faces">${t.opponents.map(id=>`<img src="assets/gauntlet/portraits/${this.data.decks[id].portrait}.jpg" alt="">`).join('')}</div><div><strong>Opponent not drawn</strong><small>${t.opponents.length} duelists sit at this table. Fate picks one.</small></div></div>`:''}
     ${rewardText?`<p class="g-reward"><b>Reward:</b> ${rewardText}</p>`:''}
     <p class="g-losses">${free?`Losses here: ${losses} · no loss limit`:`Losses here: ${losses} / ${r.options?.losses??this.data.rules.losses}`}</p>
     ${free&&playable?this.freePicker(t,r,opp,deckOk,st):st==='cleared'?'<p class="g-done">Cleared.</p>':st==='locked'?`<p class="g-locked">Clear ${esc(this.tables.get(r.available[0])?.label||'the open table')} first.</p>`:
      !opp?`<button class="primary g-duel" data-g="draw">Draw opponent</button>`:
      `${deckOk?'':`<p class="g-problem">${esc(r.problems[0])}</p>`}<button class="primary g-duel" data-g="duel" ${deckOk?'':'disabled'}>Duel ${esc(opp.character)}</button>`}
     <p class="g-deck-line">Deck: ${main} Main${extra?' · '+extra+' Extra':''} · Pool: ${r.pool.length} cards</p>
     ${this.optionChips(r)}
    </aside>`;
 }
 pickTable(id){this.selectedTable=id;const map=this.root.querySelector('.g-map-page .g-map-layout'),side=map?.querySelector('.g-detail');if(!side)return this.renderMap();
  for(const n of map.querySelectorAll('.g-node.active'))n.classList.remove('active');map.querySelector(`.g-node[data-id="${CSS.escape(id)}"]`)?.classList.add('active');
  const r=this.view.run,t=document.createElement('template');t.innerHTML=this.mapDetail(r,this.runTables(r));side.replaceWith(t.content.firstElementChild)}

 // The run's tables as one winding path (user, 2026-12-10: "draw a labyrinth run like map, just with tables and you move
 // along the tables ... connected in a zigzag pattern"). Tables open one after another (gauntlet.py available_tables),
 // so the path is the run's order: rows of 4 (5 on wide screens) from the bottom up, each row running the other way,
 // straight rows (user, 2026-12-10: "the tables still can be aligned straight"). The first table of each level carries the
 // level number. A token with the player's portrait stands at the table being played and walks there from the last one.
 zigzagMap(list,sel,r){
  const C=(window.innerWidth||800)<720?4:5,ROW=104,PAD=64,rows=Math.max(1,Math.ceil(list.length/C)),H=rows*ROW+PAD*2;
  const at=i=>{const row=Math.floor(i/C),k=i%C,col=row%2?C-1-k:k;return {x:(col+.5)/C*100,y:H-PAD-row*ROW}};
  const state=list.map(x=>this.tableState(x));let all='',walked='',ahead='';
  for(let i=1;i<list.length;i++){const a=at(i-1),b=at(i),d=`M${a.x} ${a.y}L${b.x} ${b.y}`;all+=d;if(state[i-1]==='cleared'&&state[i]!=='locked')walked+=d;else if(state[i-1]==='cleared'||state[i]==='open')ahead+=d}
  const nodes=list.map((x,i)=>{const p=at(i),s=state[i],first=!i||list[i-1].level!==x.level;
   return `<button class="g-node g-table ${s} ${esc(x.type)}${x.id===sel.id?' active':''}${r.retry===x.id?' retry':''}" style="left:${p.x}%;top:${p.y}px" data-g="table" data-id="${esc(x.id)}" title="${esc(x.product)}">${first?`<b class="g-node-lv">Lv ${x.level}</b>`:''}${TABLE_ICON[x.type]||TABLE_ICON.promo}<small>${esc(x.label.replace('Table ',''))}</small>${r.losses[x.id]?`<i class="g-loss">${'●'.repeat(r.losses[x.id])}</i>`:''}</button>`}).join('');
  let here=state.findIndex(x=>x==='open');if(here<0)here=Math.max(0,state.lastIndexOf('cleared'));
  const to=at(here),from=this.tokenAt&&this.tokenAt.n===list.length?this.tokenAt:to;this.tokenAt={...to,n:list.length};
  const token=list.length?`<span class="g-token" style="left:${from.x}%;top:${from.y}px" data-x="${to.x}" data-y="${to.y}"><img src="${esc(this.iconSrc(r.portrait||this.view.archive?.portrait))}" alt=""></span>`:'';
  return `<div class="g-zz" style="height:${H}px">${token}<svg class="g-zz-path" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="all" d="${all}"/><path class="ahead" d="${ahead}"/><path class="walked" d="${walked}"/></svg>${nodes}<span class="g-zz-end start" style="top:${H-PAD+40}px">Start</span><span class="g-zz-end goal" style="top:${PAD-58}px">${esc(list[list.length-1]?.product||'')}</span></div>`;
 }

 // Free run (user, 2026-12-02: "opponent will not be randomized but can be selected"): every duelist at the table, the
 // chosen one marked; a cleared table can be played again for new rewards.
 freePicker(t,r,opp,deckOk,st){
  const scores=r.options?.speed?this.data.speedScores:this.data.scores,cur=r.opponents?.[t.id];
  return `${st==='cleared'?`<p class="g-done">Cleared. Play it again for new rewards.</p>`:''}<h4 class="g-free-head">Choose your opponent</h4><div class="g-free-opps">${t.opponents.map(id=>{const d=this.data.decks[id];return `<button class="g-free-opp${id===cur?' active':''}" data-g="pick-opp" data-id="${esc(id)}"><img loading="lazy" src="assets/${portraitPath(d.portrait)}" alt=""><span><strong>${esc(d.character||d.name)}</strong><small>${esc(d.name)} · score ${scores?.[id]??'–'}</small></span></button>`}).join('')}</div>${opp?`${deckOk?'':`<p class="g-problem">${esc(r.problems[0])}</p>`}<button class="primary g-duel" data-g="duel" ${deckOk?'':'disabled'}>Duel ${esc(opp.character)}</button>`:''}`;
 }
 // The run's tables: without side products or elite duels when it leaves them out (gauntlet.py run_chain).
 runTables(r){if(r?.chain)return r.chain.map(id=>this.tables.get(id)).filter(Boolean);const o=r?.options||{};return this.data.tables.filter(t=>!(o.no_side&&!['coreBooster','elite'].includes(t.type))&&!(o.no_elite&&t.type==='elite'))}
 optionChips(r){const o=r.options||{},chips=[];if(!o.free){chips.push(PRESET_INFO[o.preset]?.[0]||'Custom');if(o.length&&o.length!=='full')chips.push(o.length==='year'?'One table per year':'One era');chips.push(o.fee?`Fee ${o.fee}`:'No fee');if(o.pool==='growing')chips.push('Growing pool');chips.push(o.losses===1?'1 loss per table':`${o.losses??3} losses per table`)}if(o.shop)chips.push(`Duel Points ${Number(r.points||0)}`);else if(o.wheel)chips.push('Staple wheel');if(o.adaptive&&o.adaptive!=='off')chips.push(`Adaptive offers: ${ADAPTIVE_NAME[o.adaptive]}`);if(o.start&&o.start!=='lob-core')chips.push(`Start: ${esc(productName(this.tables.get(o.start)))}`);if(o.free)chips.push('Free run');if(o.no_side)chips.push('No side products');if(o.no_elite)chips.push('No elite duels');if(o.no_banlist)chips.push('No banlist');if(o.speed)chips.push('Speed run');if(o.carry)chips.push(`LP ${Number(r.lp??r.full_lp).toLocaleString()} / ${Number(r.full_lp).toLocaleString()}`);if(r.relic)chips.push(`Relic: ${esc(this.relicName(r.relic))}`);return chips.length?`<p class="g-chips">${chips.map(c=>`<span>${c}</span>`).join('')}</p>`:''}
 // ---- Deck editor: the deck is a list of pool cards; tap adds a copy (pool) or removes one (deck) ----
 // Big pools (Discord, 2026-12-16: about 1,000 cards in a growing pool at table 20, "addin' or removin' a card take 2 to
 // 3 min" on a Galaxy S23): the pool is shown in pages like the shop and the Retire screen, and a tap only rewrites the
 // deck part and that card's tile (deckPatch), not the whole page.
 renderDeck(){
  const r=this.view.run,deck=this.deck??={main:[...r.deck.main],extra:[...r.deck.extra]},st=this.deckState(deck,true);
  const pg=this.paged('deckpool',st.poolIds);
  this.root.replaceChildren();
  this.root.innerHTML=this.shell('Gauntlet deck',`<button data-g="deck-auto">Fill to ${r.min_main||40}</button><button data-g="deck-clear">Clear</button><button class="primary" data-g="deck-save">Save</button><button data-g="deck-cancel">Cancel</button>`,`
   ${this.deckHead(deck,st)}
   <nav class="g-tabs">${TYPE_TABS.map(x=>`<button data-g="deck-tab" data-tab="${x}" class="${x===st.tab?'active':''}">${x}</button>`).join('')}</nav>
   <h3 class="g-sub">Deck</h3><div class="g-grid g-deck-grid">${this.deckGrid(st)}</div>
   ${this.filterBar([...st.owned.keys()])}
   <h3 class="g-sub">Pool <small>${st.poolIds.length} shown · tap to add · hold to read</small></h3>${pg.bar}<div class="g-grid g-pool-grid">${pg.items.map(id=>this.poolTile(id,st)).join('')}</div>`,'g-deck-page');
 }
 deckState(deck,withPool=false){
  const r=this.view.run,all=[...deck.main,...deck.extra],owned=new Map(),prot=new Map(),uses=new Map();
  r.pool.forEach((id,i)=>{owned.set(id,(owned.get(id)||0)+1);if(r.protected?.[i])prot.set(id,(prot.get(id)||0)+1)});
  for(const id of all)uses.set(id,(uses.get(id)||0)+1);
  const tab=this.deckTab,show=id=>tab==='All'||this.kind(id)===tab,best=this.deckBest??=this.bestRarity();
  return {owned,prot,uses,tab,best,deckIds:this.sortIds([...uses.keys()].filter(show)),poolIds:withPool?this.applyFilters([...owned.keys()].filter(show)):null};
 }
 deckHead(deck,st){
  const r=this.view.run,problems=this.deckProblems(deck),bl=r.options?.no_banlist?null:this.deckBanlist();
  const kinds={Monster:0,Spell:0,Trap:0};for(const id of deck.main)kinds[this.kind(id)]=(kinds[this.kind(id)]||0)+1;
  const score=deck.main.length?Math.round(deck.main.reduce((s,id)=>s+(r.power?.[id]||0),0)/deck.main.length):0;
  const relic=r.relic?`<b>${esc(this.relicName(r.relic))}</b> – ${esc(this.relicText(r.relic))}`:'none';
  return `<div class="g-deck-top"><p class="g-deck-head g-deck-sticky"><span class="g-nw"><b>${deck.main.length}</b> / ${r.min_main||40}–60 Main</span> · <span class="g-nw"><b>${deck.extra.length}</b> / 15 Extra</span> · <span class="g-nw">Banlist: ${esc(bl||"off")}</span> ${problems.length?`<span class="g-problem">${esc(problems[0])}</span>`:'<span class="g-ok">Ready</span>'}</p>
   <div class="g-analytics"><span><small>Monsters</small><b>${kinds.Monster}</b></span><span><small>Spells</small><b>${kinds.Spell}</b></span><span><small>Traps</small><b>${kinds.Trap}</b></span><span><small>Deck score</small><b>${score}</b></span><span class="g-analytics-relic"><small>Relic</small>${relic}</span></div></div>`;
 }
 deckGrid(st){return st.deckIds.map(id=>this.cardTile(id,{attr:'data-g="deck-remove"',count:st.uses.get(id)||0,rarity:st.best.get(id),badge:this.deckShield(id,st.prot)})).join('')||'<p class="muted">Empty.</p>'}
 poolTile(id,st){const left=st.owned.get(id)-(st.uses.get(id)||0);return this.cardTile(id,{attr:`data-g="deck-add" ${left>0?'':'disabled'}`,count:`${left}/${st.owned.get(id)}`,rarity:st.best.get(id),badge:this.deckShield(id,st.prot)})}
 // After a tap: the head, the deck grid and the tapped card's pool tile; the rest of the pool stays as it is.
 deckPatch(id){
  const root=this.root,top=root.querySelector('.g-deck-page .g-deck-top'),grid=root.querySelector('.g-deck-grid');if(!top||!grid)return this.renderDeck();
  // No scroll position read or restore: reading it lays out the whole pool again (154 ms a tap with 1,100 cards shown).
  const deck=this.deck,st=this.deckState(deck);
  top.outerHTML=this.deckHead(deck,st);grid.innerHTML=this.deckGrid(st);
  const tile=root.querySelector(`.g-pool-grid [data-card="${id}"]`);if(tile){const t=document.createElement('template');t.innerHTML=this.poolTile(id,st);tile.replaceWith(t.content.firstElementChild)}
 }
 deckProblems(deck){
  const r=this.view.run,out=[],min=r.min_main||40;if(deck.main.length<min||deck.main.length>60)out.push(`Main Deck needs ${min}–60 cards (${deck.main.length} now).`);if(deck.extra.length>15)out.push('Extra Deck may hold up to 15 cards.');
  const n=new Map();for(const id of [...deck.main,...deck.extra])n.set(id,(n.get(id)||0)+1);
  const bl=this.deckBanlist();for(const [id,k] of n){const lim=this.limit(id,bl);if(k>lim)out.push(`${this.card(id)?.name}: ${lim?LIMIT_LABEL[lim]+' ('+lim+')':'Forbidden'} under ${bl}.`)}
  return out;
 }
 deckAdd(id){const d=this.deck,part=this.isExtra(id)?d.extra:d.main;if(part===d.extra&&d.extra.length>=15)return this.toast('The Extra Deck holds up to 15 cards.');if(part===d.main&&d.main.length>=60)return this.toast('The Main Deck holds up to 60 cards.');part.push(id);this.deckPatch(id)}
 deckRemove(id){const d=this.deck,part=d.main.includes(id)?d.main:d.extra,i=part.lastIndexOf(id);if(i>=0)part.splice(i,1);this.deckPatch(id)}
 deckAuto(){
  const r=this.view.run,d=this.deck,owned=new Map();for(const id of r.pool)owned.set(id,(owned.get(id)||0)+1);
  const used=id=>d.main.filter(x=>x===id).length+d.extra.filter(x=>x===id).length;
  // Fill to the run's minimum (20 in a speed run): the strongest cards by card power first (the deck score's measure),
  // then higher ATK.
  const target=r.min_main||40,pw=id=>r.power?.[id]||0;
  const order=[...owned.keys()].filter(id=>!this.isExtra(id)).sort((a,b)=>pw(b)-pw(a)||(this.card(b)?.atk||0)-(this.card(a)?.atk||0));
  for(let pass=0;pass<3&&d.main.length<target;pass++)for(const id of order){if(d.main.length>=target)break;if(used(id)<Math.min(owned.get(id),this.limit(id))&&used(id)<=pass)d.main.push(id)}
  this.renderDeck();
 }

 // ---- Reward exchange ----
 // A host beside the exchange screens (user, 2026-12-08): Tour Guide From the Underworld for the Duel Points and the shop,
 // Card Trader for the fee, the reward and retiring. Shown as the card's art.
 // Their portraits are personal files (assets/personal/hosts, user 2026-12-08); without them (the public build) the card art.
 guide(id,name,html,face){
  if(!this.guideFallback){this.guideFallback=e=>{const img=e.target;if(img?.matches?.('.g-guide-art img')){img.parentNode.classList.add('fallback');img.remove()}};this.root.addEventListener('error',this.guideFallback,true)}
  return `<div class="g-guide"><span class="g-guide-art" style="--art:url('assets/cards/${id}.jpg')" role="img" aria-label="${esc(name)}"><img src="assets/personal/hosts/${face}.png" alt=""></span><div class="g-guide-say"><b>${esc(name)}</b>${html}</div></div>`}
 trader(html){return this.guide(48712195,'Card Trader',html,'card-trader')}
 // The deck builder shows one tile per card: a shield in the lower left with the number of protected copies when above 1.
 deckShield(id,prot){const n=prot.get(id)||0;return n?`<b class="g-shield g-shield-deck" title="${n} protected"><svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 3.6v5.2c0 4.1-3 7-7 8.2C4 15.8 1 12.9 1 8.8V3.6z" fill="#f2cf83" stroke="#2a1d05" stroke-width="1.4"/><path d="M8 4v10.2C5.5 13.2 3.8 11.2 3.8 8.6V5.4z" fill="#fff6d8" opacity=".55"/></svg>${n>1?`<small>${n}</small>`:''}</b>`:''}
 shieldBadge(i){return this.view.run.protected?.[i]?'<b class="g-shield" title="Protected"><svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 3.6v5.2c0 4.1-3 7-7 8.2C4 15.8 1 12.9 1 8.8V3.6z" fill="#f2cf83" stroke="#2a1d05" stroke-width="1.4"/><path d="M8 4v10.2C5.5 13.2 3.8 11.2 3.8 8.6V5.4z" fill="#fff6d8" opacity=".55"/></svg></b>':''}
 renderShop(){
  const top=this.root.querySelector('.g-shop-page .g-scroll')?.scrollTop||0;this.renderShopPage();const sc=this.root.querySelector('.g-shop-page .g-scroll');if(sc)sc.scrollTop=top;
 }
 renderShopPage(){
  const r=this.view.run,p=r.pending,t=this.tables.get(p.table),shop=r.shop||{product:[],staples:[],prices:{}},pr=shop.prices||{},pts=Number(r.points||0),sel=this.shopSel||{};
  const o=r.options||{},retires=!o.free&&o.pool!=='growing',gained=[...(p.bought||[]),...(p.spun||[])];
  const lines=(p.points?.lines||[]).map(([k,v])=>`<li><span>${esc(k)}</span><b>+${v}</b></li>`).join('');
  const pool=r.pool,can=n=>pts>=n?'':'disabled';
  const tab=this.shopTab||'spin';
  const tabs=`<div class="g-shop-tabs">${[['spin',`Staple wheel · ${pr.spin}`],['buy','Buy from the product'],['protect',`Protect · from ${pr.protect?.common}`]].map(([k,l])=>`<button class="${tab===k?'on':''}" data-g="shop-tab" data-key="${k}">${l}</button>`).join('')}</div>`;
  let body='';
  if(tab==='spin')body=`<p>Spin for one of the ${shop.staples.length} strongest cards the Gauntlet has given up to ${esc(t.product)}. It joins your pool already protected.</p>${(()=>{const spin=`<button class="primary" data-g="shop-spin" ${shop.staples.length?can(pr.spin):'disabled'}>Spin for ${pr.spin} points</button>`;return `<div class="g-mini has-bar">${shop.staples.map(id=>this.cardTile(id,{badge:this.ownedBadge(id)})).join('')}</div><div class="g-shop-bar">${spin}</div>`})()}`;
  else if(tab==='buy'){const c=shop.product.find(x=>x.id===sel.buy);body=`<p>Cards of ${esc(t.product)}, priced by rarity. A bought card joins your pool protected. Tap to choose, then buy at the bottom · hold to read.</p>${shop.product.some(x=>x.fit>0)?'<p class="g-fit-note"><b class="g-fit">Fits</b> Cards that fit your deck come first.</p>':''}<div class="g-grid has-bar">${[...shop.product].sort((a,b)=>(b.fit||0)-(a.fit||0)).map(x=>this.cardTile(x.id,{attr:`data-g="shop-sel" data-kind="buy" data-id="${x.id}"`,selected:sel.buy===x.id,rarity:x.r,badge:`<b class="g-price${pts<x.price?' short':''}">${x.price}</b>${x.fit>0?'<b class="g-fit">Fits</b>':''}${this.ownedBadge(x.id)}`})).join('')}</div><div class="g-shop-bar">${this.shopAction()}</div>`}
  else{const cost=k=>this.protectCost(k);body=`<p>A protected card is never taken by a table fee for the rest of the run. You can still retire it yourself. The price follows the copy's rarity, a little below buying it. Tap to choose · hold to read.</p>${(pg=>pg.bar+`<div class="g-grid has-bar">${pg.items.map(i=>this.cardTile(pool[i],{attr:r.protected?.[i]?'disabled':`data-g="shop-sel" data-kind="protect" data-index="${i}"`,selected:sel.protect===i,badge:(r.protected?.[i]?this.shieldBadge(i):`<b class="g-price${pts<cost(i)?' short':''}">${cost(i)}</b>`)+this.inDeckBadge(pool[i],i),rarity:r.pool_rarity?.[i]})).join('')}</div>`)(this.paged('protect',this.retireOrder(pool)))}<div class="g-shop-bar">${this.shopAction()}</div>`}
  const say=`<p>${lines?'':fillT('You won!')+' '}${fillT('Your duel earned {0} Duel Points. You have {1} to spend.',`<strong>${p.points?.earned||0}</strong>`,`<strong class="g-points">${pts}</strong>`)}</p>${lines?`<details class="g-tally-box"><summary>How you earned them</summary><ul class="g-tally">${lines}</ul></details>`:''}${gained.length&&retires?`<p class="muted">${gained.length===1?fillT('1 card gained here: retire 1 more after the reward.'):fillT('{0} cards gained here: retire {0} more after the reward.',gained.length)}</p>`:''}<p class="muted">${o.free?fillT('Next: your reward.'):o.fee===1?fillT('Next: the table fee (1 card, never a protected one), then your reward.'):o.fee?fillT('Next: the table fee ({0} cards, never protected ones), then your reward.',o.fee):fillT('Next: the table fee, then your reward.')}</p>`;
  this.root.innerHTML=this.shell(`${esc(t.label)} cleared · Duel Points`,`<span class="g-progress">${pts}<span class="g-lbl"> points</span></span>`,`${this.guide(10802915,'Tour Guide From the Underworld',say,'tour-guide')}${gained.length?`<h3 class="g-sub">Gained</h3><div class="g-mini">${gained.map(id=>this.cardTile(id,{badge:'<b class="g-shield"><svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 15 3.6v5.2c0 4.1-3 7-7 8.2C4 15.8 1 12.9 1 8.8V3.6z" fill="#f2cf83" stroke="#2a1d05" stroke-width="1.4"/><path d="M8 4v10.2C5.5 13.2 3.8 11.2 3.8 8.6V5.4z" fill="#fff6d8" opacity=".55"/></svg></b>'})).join('')}</div>`:''}${tabs}${body.includes('<div class="g-shop-bar">')?body.replace('<div class="g-shop-bar">','<div class="g-shop-bar"><button data-g="shop-done">Continue</button>'):body+'<div class="g-actions dn-float"><button class="primary" data-g="shop-done">Continue</button></div>'}`,'g-reward-page g-shop-page');
 }
 // The shop's main button for the open tab and selection (Buy or Protect), shared by the page and a tap on a card.
 protectCost(i){const r=this.view.run,pr=r.shop?.prices||{};return pr.protect?.[r.pool_rarity?.[i]||'common']??pr.protect?.common}
 shopAction(){const r=this.view.run,shop=r.shop||{product:[]},pts=Number(r.points||0),sel=this.shopSel||{},can=n=>pts>=n?'':'disabled';
  if((this.shopTab||'spin')==='buy'){const c=shop.product.find(x=>x.id===sel.buy);return `<button class="primary" data-g="shop-buy" ${c?can(c.price):'disabled'}>${c?`Buy ${esc(this.card(c.id)?.name||'')} for ${c.price}`:'Choose a card'}</button>`}
  const i=sel.protect,ok=Number.isInteger(i);return `<button class="primary" data-g="shop-protect" ${ok?can(this.protectCost(i)):'disabled'}>${ok?`Protect ${esc(this.card(r.pool[i])?.name||'')} for ${this.protectCost(i)}`:'Choose a card'}</button>`}
 // A tap on a shop card (user, 2026-12-11: "Ill click on a card to buy and it'll take about 5 seconds for the buy button
 // to load"): only the highlight and the button change; redrawing the page meant every tile of a big pool again.
 shopPick(){const page=this.root.querySelector('.g-shop-page'),btn=page?.querySelector('.g-shop-bar [data-g="shop-buy"],.g-shop-bar [data-g="shop-protect"]');if(!btn)return this.renderShop();
  const sel=this.shopSel||{};for(const el of page.querySelectorAll('[data-g="shop-sel"]')){const k=el.dataset.kind,v=k==='buy'?+el.dataset.id:+el.dataset.index;el.classList.toggle('selected',sel[k]===v)}
  const t=document.createElement('template');t.innerHTML=this.shopAction();btn.replaceWith(t.content.firstChild)}
 renderReward(){
  const r=this.view.run,p=r.pending,t=this.tables.get(p.table);
  if(p.stage==='shop')return this.renderShop();
  const fee=!p.fee.length?'':`<div class="g-fee"><h3 class="g-sub">Table fee</h3><p>The judge took ${p.fee.length} random cards from your pool${r.options?.shop?' (never a protected one)':''}:</p><div class="g-mini">${p.fee.map(id=>this.cardTile(id)).join('')}</div></div>`;
  const shopped=[...(p.bought||[]),...(p.spun||[])].length,hello=r.options?.shop?this.trader(`<p>${p.fee.length===1?fillT('Your table fee is 1 card.'):p.fee.length?fillT('Your table fee is {0} cards.',p.fee.length):fillT('No table fee this time.')}${shopped&&p.retire!==0?' '+(shopped===1?fillT('The card you got from the shop counts as kept.'):fillT('The {0} cards you got from the shop count as kept.',shopped)):''}</p>`):'';
  if(p.stage==='focus'){
   const ch=this.data.boosters[p.choice];
   this.root.innerHTML=this.shell(`${esc(t.label)} cleared`,'',`${hello}${fee}<h3 class="g-sub">Choose a reward focus</h3><p>${p.boosters} boosters of ${esc(t.product)} or its set. Each booster: four cards from the whole set, three from the focus, one focus Rare or better.</p><div class="g-focus">${p.offers.map(id=>{const f=ch.focus.find(x=>x.id===id);return `<button class="g-focus-option" data-g="focus" data-id="${esc(id)}"><strong>${esc(f.label)}</strong></button>`}).join('')}</div>`,'g-reward-page');
   return;
  }
  if(p.stage==='wheel'){
   this.root.innerHTML=this.shell(`${esc(t.label)} · Staple wheel`,'',`<h3 class="g-sub">Staple wheel: pick 1 card</h3><p>Three of the strongest cards the Gauntlet has given up to ${esc(t.product)}. Your pick joins your pool. Hold a card to read it.</p><div class="g-grid g-reveal g-wheel-pick">${p.wheel.map((id,i)=>this.cardTile(id,{attr:`data-g="staple" data-index="${i}" style="--i:${i}"`,badge:this.ownedBadge(id)})).join('')}</div>`,'g-reward-page');
   return;
  }
  if(p.stage==='keep'){
   const least=Math.min(p.fee.length,p.keep),n=this.picked.size,key=`${p.table}:${p.cards.join(',')}`,reveal=this.revealed!==key;this.revealed=key;
   this.root.innerHTML=this.shell(`${esc(t.label)} · Reward`,``,`${hello}${fee}<h3 class="g-sub">${esc(p.label||'Reward')}: keep ${least===p.keep?least:least+'–'+p.keep} cards</h3><p>${r.options?.free?fillT('Free run: every card you keep joins your pool, nothing is retired.'):r.options?.pool==='growing'?fillT('Growing pool: every card you keep joins your pool, nothing is retired.'):shopped?fillT('Every card you keep beyond {0} (less the {1} from the shop) means retiring one more card from your pool.',p.fee.length,shopped):fillT('Every card you keep beyond {0} means retiring one more card from your pool.',p.fee.length)} ${fillT('Tap to choose · hold to read.')}</p>${this.raritySummary(p.rarities)}<div class="g-grid${reveal?' g-reveal':''}">${p.cards.map((id,i)=>this.cardTile(id,{attr:`data-g="pick" data-index="${i}" style="--i:${i}"`,selected:this.picked.has(i),badge:this.ownedBadge(id),rarity:p.rarities?.[i]})).join('')}</div><div class="g-actions dn-float"><button class="primary" data-g="keep" ${n>=least&&n<=p.keep?'':'disabled'}>Keep ${n}</button></div>`,'g-reward-page');
   return;
  }
  const n=this.picked.size,pool=r.pool;
  this.root.innerHTML=this.shell(`Retire ${p.retire} card${p.retire===1?"":"s"}`,``,`${(back=>`${r.options?.shop?this.trader(`<p>${back}</p>`):''}<p>${r.options?.shop?'':back+' '}${r.options?.shop?fillT('Cards in your deck are marked, protected ones carry a shield.'):fillT('Cards in your deck are marked.')}</p>`)(p.retire===1?fillT('Your pool returns to its size: choose 1 card to give up.'):fillT('Your pool returns to its size: choose {0} cards to give up.',p.retire))}${(pg=>pg.bar+`<div class="g-grid">${pg.items.map(i=>this.cardTile(pool[i],{attr:`data-g="pick" data-index="${i}"`,selected:this.picked.has(i),badge:this.shieldBadge(i)+this.inDeckBadge(pool[i],i),rarity:r.pool_rarity?.[i]})).join('')}</div>`)(this.paged('retire',this.retireOrder(pool)))}<div class="g-actions dn-float"><button class="primary" data-g="retire" ${n===p.retire?'':'disabled'}>Retire ${n} / ${p.retire}</button></div>`,'g-reward-page');
 }
 // Long pool grids in pages (user, 2026-12-11: "Should the displayed card pool be limited with pagination and a setting, so
 // anyone can decide by themselves?"): the Protect tab of the shop and the Retire screen show 60, 120 (default), 240 or
 // all cards at a time; the choice is kept on this device and applies to both.
 pageSize(){let v='';try{v=localStorage.getItem(PAGE_KEY)||''}catch{}return v==='all'?'all':[60,120,240].includes(+v)?+v:120}
 paged(key,items){const size=this.pageSize(),n=size==='all'?items.length||1:size,pages=Math.max(1,Math.ceil(items.length/n)),at=this.pageAt??={},p=Math.min(Math.max(0,at[key]||0),pages-1);at[key]=p;
  if(items.length<=60)return {items,bar:''};
  const sizes=[60,120,240,'all'].map(v=>`<button data-g="page-size" data-n="${v}" class="${v===size?'on':''}">${v==='all'?'All':v}</button>`).join('');
  const nav=pages>1?`<span class="g-pages"><button data-g="page" data-key="${key}" data-p="${p-1}" ${p?'':'disabled'} aria-label="Previous page">‹</button><b>${p+1} / ${pages}</b><button data-g="page" data-key="${key}" data-p="${p+1}" ${p<pages-1?'':'disabled'} aria-label="Next page">›</button></span>`:'';
  return {items:items.slice(p*n,(p+1)*n),bar:`<div class="g-pager"><span class="g-pager-lbl">Cards per page</span><span class="g-sizes">${sizes}</span>${nav}</div>`}}
 repage(top){if(this.root.querySelector('.g-deck-page')&&this.page==='deck')this.renderDeck();else if(this.root.querySelector('.g-shop-page'))this.renderShop();else this.renderReward();if(top)this.root.querySelector('.g-pager')?.scrollIntoView({block:'nearest'})}
 // A tap on the Retire screen: only that card's highlight and the button change (the page held the whole pool).
 retirePick(p){const btn=this.root.querySelector('.g-reward-page [data-g="retire"]');if(!btn)return false;
  for(const el of this.root.querySelectorAll('.g-reward-page [data-g="pick"]'))el.classList.toggle('selected',this.picked.has(+el.dataset.index));
  const n=this.picked.size;btn.disabled=n!==p.retire;btn.textContent=`Retire ${n} / ${p.retire}`;return true}
 retireOrder(pool){const k={Monster:0,Spell:1,Trap:2,Extra:3},deck=i=>this.inDeckBadge(pool[i],i)?1:0;return pool.map((_,i)=>i).sort((a,b)=>deck(a)-deck(b)||k[this.kind(pool[a])]-k[this.kind(pool[b])]||String(this.card(pool[a])?.name).localeCompare(String(this.card(pool[b])?.name))||a-b)}
 ownedBadge(id){const n=this.view.run.pool.filter(x=>x===id).length;return n?`<b class="g-owned">${fillT('own {0}',n)}</b>`:`<b class="g-new">${fillT('new')}</b>`}
 // Card rarities (phase 1, user 2026-12-06): the best rarity of each card id among the run's pool copies.
 bestRarity(){const r=this.view.run,best=new Map();(r.pool||[]).forEach((id,i)=>{const k=r.pool_rarity?.[i]||'common';if(RARITY_RANK[k]>(RARITY_RANK[best.get(id)]??-1))best.set(id,k)});return best}
 raritySummary(list){const n={};for(const k of list||[])if(k&&k!=='common')n[k]=(n[k]||0)+1;const parts=Object.keys(n).sort((a,b)=>RARITY_RANK[b]-RARITY_RANK[a]).map(k=>`<span class="g-rarity" data-r="${k}">${RARITY_LABEL[k]}</span> ${n[k]>1?'×'+n[k]+' ':''}`);return parts.length?`<p class="g-rarity-sum">Pulled: ${parts.join(' ')}</p>`:''}
 inDeckBadge(id,i){const r=this.view.run,d=[...r.deck.main,...r.deck.extra].filter(x=>x===id).length,before=r.pool.slice(0,i).filter(x=>x===id).length;return before<d?`<b class="g-indeck">${fillT('deck')}</b>`:''}

 // Buttons every mode screen shares; Table One and Draft Night have their own click() and call this too.
 // ---- Collection (user, 2026-12-01): "Cards owned" and "Duelists found" on the hub open the collected and missing
 // cards and duelists; a card shows the tables and focuses (or reward pools) that give it, a duelist the tables they
 // sit at and the deck they play there.
 async loadCollection(){
  if(!this.collection){const r=await this.run('collection');if(!r)return;this.collection=r;}
  this.colOwned=new Set(this.collection.discovered);this.colMet=new Set(this.collection.met.map(String));
  if(this.page==='collection')this.render();
 }
 // Every duelist portrait at the tables, in the order the tables come, with each table and deck it plays there. Each
 // look of a character is its own entry (user, 2026-12-02: "portrait variations of the same character ... as their
 // separate entries in the catalogue"), named by its variant (data/gauntlet-variants.json).
 duelists(){
  if(this._duelists)return this._duelists;const by=new Map(),looks=new Map();
  for(const t of this.data.tables)for(const k of t.opponents){const d=this.data.decks[k];if(!d?.portrait)continue;const n=d.character||d.name,id=String(d.portrait);
   if(!by.has(id)){const e={id,name:n,variant:this.data.variants?.[id]||'',portrait:d.portrait,entries:[]};by.set(id,e);if(!looks.has(n))looks.set(n,[]);looks.get(n).push(e)}
   by.get(id).entries.push({table:t,deck:k})}
  for(const e of by.values())e.looks=looks.get(e.name);
  return this._duelists=[...by.values()];
 }
 renderCollection(){
  const c=this.collection,back='<button data-g="hub">Back</button>';
  if(!c||!this.colOwned){this.root.innerHTML=this.shell('Collection',back,'<p class="muted">Opening your collection…</p>','g-collection-page');return}
  const tab=this.colTab||'cards',show=this.colShow||'all',all=this.duelists();
  const tabs=`<nav class="g-tabs">${[['cards',`Cards ${c.discovered.length.toLocaleString()} / ${c.cards.length.toLocaleString()}`],['duelists',`Duelists ${c.met.length.toLocaleString()} / ${all.length.toLocaleString()}`]].map(([k,l])=>`<button data-g="col-tab" data-tab="${k}" class="${k===tab?'active':''}">${l}</button>`).join('')}</nav>`;
  const shows=`<div class="g-col-show">${[['all','All'],['owned',tab==='cards'?'Collected':'Found'],['missing','Missing']].map(([k,l])=>`<button data-g="col-show" data-show="${k}" class="${k===show?'active':''}">${l}</button>`).join('')}</div>`;
  let body;
  if(tab==='cards'){
   const own=this.colOwned,rar=c.rarity||{},min=RARITY_RANK[this.colRarity]??-1,ids=this.applyFilters(c.cards.filter(id=>(show==='all'||(show==='owned')===own.has(id))&&(min<0||(RARITY_RANK[rar[id]]??0)>=min))),lim=this.colLimit||COL_PAGE;
   const rbar=`<div class="g-col-show g-col-rarity"><small>Best pull</small>${[['','Any'],['rare','R+'],['super','SR+'],['ultra','UR+'],['secret','ScR']].map(([k,l])=>`<button data-g="col-rarity" data-r="${k}" class="${k===(this.colRarity||'')?'active':''}">${l}</button>`).join('')}</div>`;
   body=`${this.filterBar(c.cards)}${rbar}<p class="g-col-count">${ids.length.toLocaleString()} cards · tap a card to see where to get it</p><div class="g-grid">${ids.slice(0,lim).map(id=>this.cardTile(id,{attr:'data-g="col-card"',rarity:own.has(id)?rar[id]:''}).replace('class="g-card',`class="g-card${own.has(id)?'':' g-missing'}`)).join('')||'<p class="muted">No cards.</p>'}</div>${ids.length>lim?`<button class="g-col-more" data-g="col-more">Show more (${(ids.length-lim).toLocaleString()} left)</button>`:''}`;
  }else{
   const met=this.colMet,q=(this.colQuery||'').trim().toLowerCase();
   const list=all.filter(d=>(show==='all'||(show==='owned')===met.has(d.id))&&(!q||`${d.name} ${d.variant}`.toLowerCase().includes(q)));
   body=`<div class="g-filters"><input type="search" data-col-q placeholder="Search duelists" value="${esc(this.colQuery||'')}" aria-label="Search duelists"></div><p class="g-col-count">${list.length.toLocaleString()} duelists · tap one to see their tables and decks</p><div class="g-col-duelists">${list.map(d=>`<button class="g-col-duelist${met.has(d.id)?'':' g-missing'}" data-g="col-duelist" data-id="${esc(d.id)}"><img loading="lazy" decoding="async" src="assets/${portraitPath(d.portrait)}" alt=""><span>${esc(d.name)}</span>${d.variant?`<em>${esc(d.variant)}</em>`:''}<small>${d.entries.length===1?esc(d.entries[0].table.label):`${d.entries.length} tables`}</small></button>`).join('')||'<p class="muted">No duelists.</p>'}</div>`;
  }
  this.root.innerHTML=this.shell('Collection',back,tabs+shows+body,'g-collection-page');
 }
 // ---- Opponent deck editor (user, 2026-12-02: "edit the gauntlet duelists decks in the catalogue. with each correct card
 // pool, banlist and save, import, export ydk"): the deck of one duelist at their table, from the cards the Gauntlet has
 // by that table's date (gauntlet.py deck_pool) and that table's banlist. Saved edits replace the deck in every run.
 // The opponent deck editor is shared by the three modes (2026-12-03): ref names the deck for this mode's rules
 // ({deck} Gauntlet, {format, char} Table One, {cube, duelist} Draft Night); onBack returns to the screen it came from.
 async openDeckEdit(ref,from=null,mode='normal',onBack=null){
  ref=typeof ref==='string'?{deck:ref}:ref;
  const info=await this.run('deck-edit',ref);if(!info)return;
  this.edit={ref,from,onBack,back:this.page,info,mode,decks:this.editDecks(info),tab:'All',limit:COL_PAGE,pool:new Set(info.pool)};
  this.page='deck-edit';this.render();
 }
 // The duelist's key for their duel song (tcg-music.js; the duels use the same keys).
 musicKey(ref){return ref.deck?`gauntlet:${ref.deck}`:ref.format?`table-one:${ref.format}:${ref.char}`:`draft-night:${ref.cube}:${ref.duelist}`}
 editDecks(info){return {normal:{main:[...info.deck.main],extra:[...info.deck.extra]},speed:{main:[...info.speed.main],extra:[...info.speed.extra]}}}
 // The deck score as gauntlet.py deck_score counts it: the mean card power of the Main Deck.
 liveDeckScore(main){return main.length?Math.round(main.reduce((n,c)=>n+this.power(c),0)/main.length):0}
 editSaved(e=this.edit,mode=e.mode){return mode==='speed'?{main:[...e.info.speed.main],extra:[...e.info.speed.extra]}:{main:[...e.info.deck.main],extra:[...e.info.deck.extra]}}
 editProblems(){
  const e=this.edit,deck=e.decks[e.mode],speed=e.mode==='speed',out=[],all=[...deck.main,...deck.extra],n=new Map();
  const [lo,hi]=speed?e.info.speed_main:[40,60];
  if(deck.main.length<lo||deck.main.length>hi)out.push(`${speed?'A Speed ':''}Main Deck needs ${lo}–${hi} cards (${deck.main.length} now).`);
  if(deck.extra.length>15)out.push(`Extra Deck holds up to 15 cards (${deck.extra.length} now).`);
  for(const c of all)n.set(c,(n.get(c)||0)+1);
  for(const [c,k] of n){const name=this.card(c)?.name||c,lim=this.limit(c);if(!e.pool.has(c))out.push(`${name} is not in this card pool.`);else if(k>lim)out.push(lim===0?`${name} is Forbidden here.`:`${name}: at most ${lim}.`)}
  if(deck.main.some(c=>this.isExtra(c)))out.push('An Extra Deck monster is in the Main Deck.');
  return out;
 }
 renderDeckEdit(){
  const e=this.edit,info=e.info,speed=e.mode==='speed',deck=e.decks[e.mode],all=[...deck.main,...deck.extra],used=id=>all.filter(x=>x===id).length;
  const saved=this.editSaved(),base=speed?{main:info.speed_original,extra:info.speed.extra}:info.original;
  const problems=this.editProblems(),changed=JSON.stringify(deck)!==JSON.stringify(saved),original=JSON.stringify(deck)===JSON.stringify(base),edited=speed?info.speed_edited:info.edited;
  const otherChanged=JSON.stringify(e.decks[speed?'normal':'speed'])!==JSON.stringify(this.editSaved(e,speed?'normal':'speed'));
  const deckIds=this.sortIds([...new Set(all)]);
  const tab=e.tab,poolIds=this.applyFilters(info.pool.filter(id=>(tab==='All'||this.kind(id)===tab)&&!(speed&&this.isExtra(id))));
  const live=this.liveDeckScore(deck.main),stored=speed?info.scores.speed:info.scores.deck;
  this.root.innerHTML=this.shell(`Edit deck · ${esc(info.title)}`,`<button data-g="de-import">Import YDK</button><button data-g="de-export">Export YDK</button>${changed?'<button data-g="de-discard" title="Back to the saved deck">Reset</button>':''}${original?'':`<button data-g="de-reset">${speed?'Default speed deck':'Original deck'}</button>`}<button class="primary" data-g="de-save" ${changed&&!problems.length?'':'disabled'}>Save</button><button data-g="de-back">Back</button>`,`
   <div class="g-deck-mode">${[['normal','Normal deck'],['speed','Speed duel deck']].map(([k,l])=>`<button data-g="de-mode" data-mode="${k}" class="${k===e.mode?'active':''}">${l}</button>`).join('')}${otherChanged?`<small class="g-problem">The ${speed?'normal':'Speed'} deck has unsaved changes.</small>`:''}</div>
   <p class="g-deck-head"><b>${esc(info.subtitle||'')}</b> · ${esc(info.context||'')}${edited?' · <span class="g-ok">edited</span>':''}</p>
   ${globalThis.tcgMusic?.editorRow(this.musicKey(e.ref),info.title)||''}
   <p class="g-deck-head g-deck-sticky"><span class="g-deck-score">Deck score <b>${live}</b>${changed&&live!==stored?` <small>(saved ${stored})</small>`:''}</span> · <span class="g-nw"><b>${deck.main.length}</b> / ${speed?info.speed_main.join('–'):'40–60'} Main</span> · <span class="g-nw"><b>${deck.extra.length}</b> / 15 Extra</span> · ${problems.length?`<span class="g-problem">${esc(problems[0])}</span>`:changed?'<span class="g-ok">Ready to save</span>':'<span class="g-ok">Saved</span>'}</p>
   ${speed?'<p class="muted g-deck-note">Speed duels: 4000 LP and three zones each. The Extra Deck is the normal deck\'s; change it there.</p>':''}
   <h3 class="g-sub">Deck <small>tap to remove · hold to read</small></h3><div class="g-grid">${deckIds.map(id=>this.cardTile(id,{attr:speed&&this.isExtra(id)?'disabled':'data-g="de-remove"',count:used(id)})).join('')||'<p class="muted">Empty.</p>'}</div>
   <nav class="g-tabs">${TYPE_TABS.filter(x=>!(speed&&x==='Extra')).map(x=>`<button data-g="de-tab" data-tab="${x}" class="${x===tab?'active':''}">${x}</button>`).join('')}</nav>${this.filterBar(info.pool)}
   <h3 class="g-sub">Card pool <small>${poolIds.length.toLocaleString()} ${esc(info.pool_note||'cards')} · tap to add</small></h3>
   <div class="g-grid">${poolIds.slice(0,e.limit).map(id=>{const lim=this.limit(id),left=lim-used(id);return this.cardTile(id,{attr:`data-g="de-add" ${left>0?'':'disabled'}`,count:`${Math.max(0,left)}/${lim}`})}).join('')}</div>${poolIds.length>e.limit?`<button class="g-col-more" data-g="de-more">Show more (${(poolIds.length-e.limit).toLocaleString()} left)</button>`:''}`,'g-deck-page g-deck-edit-page');
 }
 // After a save: the Gauntlet updates its decks and scores; Table One and Draft Night reload their data (their own).
 async afterDeckSave(e,info){
  if(!e.ref.deck)return;
  this.data.decks[e.ref.deck]={...this.data.decks[e.ref.deck],...info.deck};
  (this.data.scores||={})[e.ref.deck]=info.scores.deck;(this.data.speedScores||={})[e.ref.deck]=info.scores.speed;this.speedLists?.delete(e.ref.deck);
 }
 async deckEditAction(a,el){
  const e=this.edit;if(!e)return;const speed=e.mode==='speed',d=e.decks[e.mode];
  const dirty=()=>JSON.stringify(e.decks)!==JSON.stringify(this.editDecks(e.info));
  if(a==='de-back'){if(dirty()&&!await askConfirm('Leave without saving your changes?'))return;this.edit=null;if(e.onBack)return e.onBack();this.page='collection';this.colTab='duelists';this.render();if(e.from)this.showDuelist(e.from);return}
  if(a==='de-mode'){e.mode=el.dataset.mode;e.tab='All';e.limit=COL_PAGE;this.render();return}
  if(a==='de-tab'){e.tab=el.dataset.tab;e.limit=COL_PAGE;this.render();return}
  if(a==='de-more'){e.limit+=COL_PAGE;this.render();return}
  if(a==='de-add'){const id=+el.dataset.card,x=this.isExtra(id);if(speed&&x)return;const part=x?d.extra:d.main,max=speed?e.info.speed_main[1]:60;if([...d.main,...d.extra].filter(c=>c===id).length>=this.limit(id))return;if(part===d.extra&&d.extra.length>=15)return this.toast('The Extra Deck holds up to 15 cards.');if(part===d.main&&d.main.length>=max)return this.toast(`The Main Deck holds up to ${max} cards.`);part.push(id);this.render();return}
  if(a==='de-remove'){const id=+el.dataset.card;if(speed&&this.isExtra(id))return;const part=d.main.includes(id)?d.main:d.extra,i=part.lastIndexOf(id);if(i>=0)part.splice(i,1);this.render();return}
  // Reset: back to the deck as saved (the unsaved changes go). "Original deck" / "Default speed deck": the deck before any edit.
  if(a==='de-discard'){e.decks[e.mode]=this.editSaved();this.render();this.toast('Back to the saved deck.');return}
  if(a==='de-reset'){e.decks[e.mode]=speed?{main:[...e.info.speed_original],extra:[...e.info.speed.extra]}:{main:[...e.info.original.main],extra:[...e.info.original.extra]};this.render();this.toast(speed?'The default Speed deck is back. Save to keep it.':'The original deck is back. Save to keep it.');return}
  if(a==='de-export'){try{this.toast(await saveYdk(d,`${e.info.title} ${e.info.subtitle||''}${speed?' (Speed)':''}`.trim()))}catch(err){this.toast(err.message)}return}
  if(a==='de-import'){const text=await pickText();if(text==null)return;try{const y=parseYdk(text,c=>this.isExtra(c));const keep=c=>e.pool.has(c),out=[...y.main,...y.extra].filter(c=>!keep(c)).length;
   e.decks[e.mode]=speed?{main:y.main.filter(keep).slice(0,e.info.speed_main[1]),extra:[...d.extra]}:{main:y.main.filter(keep),extra:y.extra.filter(keep)};
   this.render();this.toast(`Imported${speed?' as the Speed Main Deck (the Extra Deck stays)':''}.${out?` ${out} cards are not in this card pool and were left out.`:' Save to keep it.'}`)}catch(err){this.dialog('Import YDK',`<p>${esc(err.message)}</p>`)}return}
  if(a==='de-save'){
   const other=speed?'normal':'speed',keepOther=e.decks[other],otherDirty=JSON.stringify(keepOther)!==JSON.stringify(this.editDecks(e.info)[other]);
   const info=speed?await this.run('deck-speed-save',{...e.ref,main:d.main}):await this.run('deck-edit-save',{...e.ref,...d});if(!info)return;
   // A saved normal deck can change the default Speed version; unsaved changes to the other version stay.
   e.info=info;e.decks=this.editDecks(info);if(otherDirty)e.decks[other]=keepOther;
   await this.afterDeckSave(e,info);
   this.render();this.toast(speed?'Speed deck saved. Speed duels use it from now on.':'Deck saved. It is used from now on.');return}
 }
 tableLine(t){return `<strong>${esc(t.label)}</strong> <span>${esc(t.product||productName(t))}</span>${TYPE_LABEL[t.type]?` <em>${esc(TYPE_LABEL[t.type])}</em>`:''}`}
 // Opens a detail window; taps on its cards open the card text over it (Close comes back here).
 detailDialog(title,html){
  this.dialog(title,`<div class="g-col-detail">${html}</div>`);
  const box=document.querySelector('.g-col-detail');
  // The full-body pictures are personal files (tools/import_gauntlet_variants.py): without them, the small portrait.
  box?.querySelectorAll('img[data-fallback]').forEach(img=>img.addEventListener('error',()=>{img.src=img.dataset.fallback;img.removeAttribute('data-fallback');img.className='g-col-portrait'},{once:true}));
  box?.addEventListener('click',e=>{const el=e.target.closest('[data-col-read]');if(el)this.inspect(+el.dataset.colRead)});
 }
 async showCardSources(id){
  const rows=await this.run('sources',id);if(!rows)return;
  const c=this.card(id),own=this.colOwned?.has(id),order=new Map(this.data.tables.map((t,i)=>[t.id,i]));
  const sorted=[...rows].sort((a,b)=>(order.get(a[0])??-1)-(order.get(b[0])??-1));
  const items=sorted.map(([tid,label])=>{const t=this.tables.get(tid);return `<li>${t?this.tableLine(t):'<strong>Starter deck</strong> <span>Chosen at the start of a run</span>'}<small>${esc(t?label:label.replace(/^Starter: /,''))}</small></li>`}).join('');
  this.detailDialog(c?.name||String(id),`<div class="g-col-head"><button class="g-col-art" data-col-read="${id}" title="Read card"><img src="assets/cards/${id}.jpg" alt=""></button><div><p class="g-col-state ${own?'on':''}">${own?'Collected':'Not collected yet'}</p><p>${esc(this.kind(id))}${c?.attribute?` · ${esc(c.attribute)}`:''}${c?.race?` · ${esc(c.race)}`:''}</p><button data-col-read="${id}">Read card</button></div></div><h4>Where to get it <small>${sorted.length} ${sorted.length===1?'place':'places'}</small></h4><ul class="g-col-sources">${items||'<li>No table gives this card.</li>'}</ul>`);
 }
 // One tile per card with its copies in the deck (user, 2026-12-09: "we are missing the info how many times the card is in the deck").
 colDeckCards(list){const n=new Map();for(const id of list)n.set(id,(n.get(id)||0)+1);return [...n].map(([id,c])=>`<button data-col-read="${id}" title="${esc(this.card(id)?.name||id)}${c>1?` ×${c}`:''}"><img loading="lazy" src="assets/cards/${id}.jpg" alt="">${c>1?`<b class="g-col-n">×${c}</b>`:''}</button>`).join('')}
 // A table entry's Normal / Speed switch: the Speed version comes from the rules (deck-edit), once per deck.
 async colMode(btn){
  const k=btn.dataset.deck,mode=btn.dataset.colMode,sec=btn.closest('.g-col-entry');if(!sec)return;
  sec.querySelectorAll('[data-col-mode]').forEach(b=>b.classList.toggle('active',b===btn));
  const edit=sec.querySelector('[data-col-edit]');if(edit){edit.dataset.mode=mode;edit.textContent=mode==='speed'?'Edit Speed deck':'Edit deck'}
  const dk=this.data.decks[k];let main=dk.main,extra=dk.extra;
  if(mode==='speed'){this.speedLists??=new Map();if(!this.speedLists.has(k)){const r=await this.command('gauntlet-deck-edit',k).catch(()=>null);if(r?.result)this.speedLists.set(k,r.result.speed)}const sp=this.speedLists.get(k);if(!sp)return;main=sp.main;extra=sp.extra}
  const grid=sec.querySelector('.g-col-deck');if(grid)grid.innerHTML=this.colDeckCards([...main,...extra]);
 }
 showDuelist(id){
  const d=this.duelists().find(x=>x.id===String(id));if(!d)return;const met=this.colMet?.has(d.id);
  const entries=d.entries.map(({table:t,deck:k})=>{const dk=this.data.decks[k],ids=[...(dk.main||[]),...(dk.extra||[])];
   return `<section class="g-col-entry" data-entry="${esc(k)}"><p class="g-col-table">${this.tableLine(t)}</p><h4>${esc(dk.name)}</h4><p class="g-col-concept">${esc(dk.concept||'')}${dk.tier?` · ${esc(TIER_LABEL[dk.tier]||dk.tier)}`:''} · ${(dk.main||[]).length} cards${(dk.extra||[]).length?` + ${(dk.extra||[]).length} Extra`:''}</p><p class="g-col-scores">Deck score <b>${this.data.scores?.[k]??'–'}</b> · Speed deck score <b>${this.data.speedScores?.[k]??'–'}</b></p><div class="g-deck-mode g-col-mode">${[['normal','Normal deck'],['speed','Speed duel deck']].map(([m,l])=>`<button data-col-mode="${m}" data-deck="${esc(k)}" class="${m==='normal'?'active':''}">${l}</button>`).join('')}</div><div class="g-col-deck">${this.colDeckCards(ids)}</div><button class="g-col-edit" data-col-edit="${esc(k)}" data-mode="normal">Edit deck</button></section>`}).join('');
  // The character's other looks, each opening its own entry.
  const looks=d.looks.length>1?`<h4>Looks <small>${d.looks.filter(x=>this.colMet?.has(x.id)).length} / ${d.looks.length} found</small></h4><div class="g-col-looks">${d.looks.map(x=>`<button class="g-col-look${x===d?' active':''}${this.colMet?.has(x.id)?'':' g-missing'}" data-col-look="${esc(x.id)}" title="${esc(x.variant||'Base look')}"><img loading="lazy" src="assets/${portraitPath(x.portrait)}" alt=""><small>${esc(x.variant||'Base')}</small></button>`).join('')}</div>`:'';
  this.detailDialog(d.name+(d.variant?` (${d.variant})`:''),`<div class="g-col-head">${/^\d+$/.test(d.id)?`<img class="g-col-figure" src="assets/personal/gauntlet-binder/${d.id}.webp" data-fallback="assets/${portraitPath(d.portrait)}" alt="">`:`<img class="g-col-portrait" src="assets/${portraitPath(d.portrait)}" alt="">`}<div><p class="g-col-state ${met?'on':''}">${met?'Found':'Not found yet'}</p><p>${d.entries.length===1?'Plays at 1 table':`Plays at ${d.entries.length} tables`}. Tap a card to read it.</p></div></div>${looks}${entries}`);
  document.querySelector('.g-col-detail')?.addEventListener('click',e=>{const el=e.target.closest('[data-col-look]');if(el&&el.dataset.colLook!==d.id)this.showDuelist(el.dataset.colLook);const ed=e.target.closest('[data-col-edit]');if(ed){this.closeDialog();void this.openDeckEdit(ed.dataset.colEdit,d.id,ed.dataset.mode||'normal')}const md=e.target.closest('[data-col-mode]');if(md)void this.colMode(md)});
 }
 // A tap that redraws the same screen keeps its scroll position (user, 2026-12-02: "during deck building: if I tap on a
 // card to add it to the deck or generally, it jumps back to the top of the page"): the screens redraw the whole page,
 // scroll area included. Gauntlet, Table One and Draft Night (their click() overrides run through here). Tabs and
 // list filters start at the top.
 async keepScroll(e){
  const tapped=e.target.closest('[data-g]'),a=tapped?.dataset.g,page=this.page,old=this.root.querySelector('.g-scroll'),top=old?.scrollTop||0,doc=document.scrollingElement,docTop=doc?.scrollTop||0;
  // The tapped card stays under the finger when the section above it grows or shrinks (a card added to the deck).
  const key=['index','card','id'].find(k=>tapped?.dataset[k]!=null),sel=key?`[data-g="${a}"][data-${key}="${CSS.escape(tapped.dataset[key])}"]`:null,y=sel?tapped.getBoundingClientRect().top:0;
  await this.click(e);
  if(this.page!==page||SCROLL_RESET.has(a))return;
  const now=this.root.querySelector('.g-scroll');
  if(now&&now!==old&&top){now.scrollTop=top;const same=sel&&this.root.querySelector(sel);if(same)now.scrollTop+=same.getBoundingClientRect().top-y}
  if(doc&&docTop&&doc.scrollTop!==docTop)doc.scrollTop=docTop;
 }
 // Narrow screens show the icon alone (.g-lbl hides): the header has no room for wide labels (user, 2026-12-04).
 favButton(){return '<button class="g-fav" data-g="favorites" title="Cosmetics" aria-label="Cosmetics">\u2605<span class="g-lbl"> Cosmetics</span></button>'}
 shared(a){
  if(a==='favorites'){document.dispatchEvent(new CustomEvent('cosmetic-favorites'));return true}
  if(a==='card-copy'||a==='card-save'){const status=this.root.querySelector('.run-card-status'),canvas=this.root.querySelector('.run-card-canvas'),name=runCard.modeCardName(this.ending||{});
   (a==='card-save'?runCard.saveRunCard:runCard.copyRunCard)(canvas,name).then(m=>{if(status)status.textContent=m}).catch(err=>{if(status)status.textContent=err?.message||String(err)});return true}
  return false;
 }
 async click(e){
  const el=e.target.closest('[data-g]');if(!el||el.disabled)return;
  if(this.held){this.held=false;return}
  const a=el.dataset.g,r=this.view?.run;
  if(a==='exit'){this.destroy();this.onExit();return}
  if(a==='hub'){this.page='hub';this.render();return}
  if(this.shared(a))return;
  if(a==='catalog'||a.startsWith('cat-')){await this.catalogClick(a,el);return}
  if(a==='collection'){this.collection=null;this.colTab=el.dataset.tab||'cards';this.colShow='all';this.colLimit=COL_PAGE;this.page='collection';this.render();await this.loadCollection();return}
  if(a==='col-tab'){this.colTab=el.dataset.tab;this.colLimit=COL_PAGE;this.render();return}
  if(a==='col-rarity'){this.colRarity=el.dataset.r||'';this.colLimit=COL_PAGE;this.render();return}
  if(a==='col-show'){this.colShow=el.dataset.show;this.colLimit=COL_PAGE;this.render();return}
  if(a==='col-more'){const sc=this.root.querySelector('.g-scroll')?.scrollTop;this.colLimit=(this.colLimit||COL_PAGE)+COL_PAGE;this.render();const n=this.root.querySelector('.g-scroll');if(n&&sc!=null)n.scrollTop=sc;return}
  if(a==='col-card'){await this.showCardSources(+el.dataset.card);return}
  if(a.startsWith('de-')){await this.deckEditAction(a,el);return}
  if(a==='col-duelist'){this.showDuelist(el.dataset.id);return}
  if(a==='continue'){this.page=r?.pending?'reward':r?.status==='starter'?'starter':'map';this.render();return}
  if(a==='new'){if(r&&['active','starter'].includes(r.status)&&!await askConfirm('Start a new run? The current one ends.'))return;this.page='setup';this.render();return}
  if(a==='setup'){this.page='setup';this.render();return}
  if(a==='portraits'){this.page='portraits';this.render();return}
  if(a==='relics'){if(this.view.archive.portrait){this.page='relics';this.render()}return}
  if(a==='pick-portrait'){await this.run('portrait',el.dataset.id);if(this.iconName(el.dataset.id))this.nameDraft=null;this.page='setup';this.render();return}
  if(a==='pick-relic'){await this.run('slot',{icon:this.view.archive.portrait,relic:el.dataset.key||null});this.runOptions.relic=!!el.dataset.key;this.page='setup';this.render();return}
  if(a==='preset'){Object.assign(this.runOptions,this.data.presets[el.dataset.key],{preset:el.dataset.key});this.renderSetup();return}
  if(a==='set-opt'){const k=el.dataset.key,v=el.dataset.val;this.runOptions[k]=k==='fee'||k==='losses'?Number(v):k==='shop'?v==='true':v;this.runOptions.preset=this.presetOf(this.runOptions);this.renderSetup();return}
  if(a==='start-run'){const name=(this.nameDraft??this.view.archive.name??'').trim();if(!name){this.toast('Enter a name.');return}await this.run('new',{...this.runOptions,name});this.nameDraft=null;if(this.view.run?.status==='starter'){await this.starterWheel();this.page='starter';this.render()}return}
  if(a==='starter'){await this.run('starter',el.dataset.id);this.render();return}
  if(a==='start-focus'){await this.run('start-focus',el.dataset.id);if(this.view.run?.status==='active'){this.page='map';this.selectedTable=null;this.render()}return}
  if(a==='opening-seen'){await this.run('opening-seen');this.page='map';this.selectedTable=null;this.render();return}
  if(a==='staple'){await this.run('staple',{index:+el.dataset.index});this.picked=new Set();this.afterExchange();return}
  if(a==='table'){this.pickTable(el.dataset.id);return}
  if(a==='ending'){this.page='ending';this.render();return}
  if(a==='abandon'){if(!await askConfirm('Abandon this run? It counts as a finished run.'))return;await this.run('abandon');this.page=this.view.run?.ending?'ending':'hub';this.render();return}
  if(a==='deck'){this.deck=null;this.deckBest=null;this.deckTab='All';(this.pageAt??={}).deckpool=0;this.page='deck';this.render();return}
  if(a==='deck-tab'){this.deckTab=el.dataset.tab;(this.pageAt??={}).deckpool=0;this.renderDeck();return}
  if(a==='filters-clear'){this.filterState={...this.filters(),q:'',attr:'',race:'',level:'',min:''};this.render();return}
  if(a==='deck-add'){this.deckAdd(+el.dataset.card);return}
  if(a==='deck-remove'){this.deckRemove(+el.dataset.card);return}
  if(a==='deck-auto'){this.deckAuto();return}
  if(a==='deck-clear'){this.deck={main:[],extra:[]};this.renderDeck();return}
  if(a==='deck-cancel'){this.deck=null;this.page='map';this.render();return}
  if(a==='deck-save'){const d=this.deck;await this.run('deck',d);if(JSON.stringify(this.view.run.deck)===JSON.stringify({main:d.main,extra:d.extra})){this.deck=null;this.page='map';this.render();this.toast('Deck saved.')}return}
  if(a==='draw'){await this.drawOpponent(this.selectedTable);return}
  if(a==='pick-opp'){await this.run('draw',{table:this.selectedTable,opponent:el.dataset.id});this.renderMap();return}
  if(a==='duel'){await this.startDuel();return}
  if(a==='focus'){await this.run('focus',el.dataset.id);this.picked=new Set();this.render();return}
  if(a==='page-size'){try{localStorage.setItem(PAGE_KEY,el.dataset.n)}catch{}this.pageAt={};this.repage();return}
  if(a==='page'){(this.pageAt??={})[el.dataset.key]=+el.dataset.p;this.repage(true);return}
  if(a==='shop-tab'){this.shopTab=el.dataset.key;this.shopSel={};this.renderShop();return}
  if(a==='shop-sel'){const k=el.dataset.kind,v=k==='buy'?+el.dataset.id:+el.dataset.index;this.shopSel=this.shopSel?.[k]===v?{}:{[k]:v};this.shopPick();return}
  if(a==='shop-protect'){const i=this.shopSel?.protect;if(!Number.isInteger(i))return;await this.run('shop-protect',{index:i});this.shopSel={};this.sound('specialsummon',.2);this.renderShop();return}
  if(a==='shop-buy'){const id=this.shopSel?.buy;if(!id)return;await this.run('shop-buy',{card:id});this.shopSel={};this.sound('specialsummon',.2);this.renderShop();return}
  if(a==='shop-spin'){const res=await this.run('shop-spin');if(!res?.wheel)return;const items=res.wheel.length>12?[res.card,...res.wheel.filter(x=>x!==res.card).sort(()=>Math.random()-.5).slice(0,11)].sort(()=>Math.random()-.5):res.wheel;
   await this.playWheels('THE STAPLE WHEEL',[{items:items.map(x=>({img:`assets/cards/${x}.jpg`})),land:items.indexOf(res.card),caption:this.card(res.card)?.name||''}]).catch(()=>{});this.renderShop();return}
  if(a==='shop-done'){const left=Number(r.points||0),cheap=Math.min(r.shop?.prices?.protect?.common??60,r.shop?.prices?.spin??70);if(left>=cheap&&!await this.confirmShop(left))return;await this.run('shop-done');this.shopSel={};this.shopTab=null;if(this.view.run?.pending){this.render();await this.feeWheel();await this.focusWheel();this.render()}else this.afterExchange();return}
  if(a==='pick'){const i=+el.dataset.index,p=r.pending,max=p.stage==='keep'?p.keep:p.retire;if(p.stage==='retire'&&!this.picked.has(i)&&r.protected?.[i]&&this.picked.size<max)this.toast(`${this.card(r.pool[i])?.name||'This card'} is protected. Retiring it gives up the card and its protection.`);if(this.picked.has(i))this.picked.delete(i);else if(this.picked.size<max)this.picked.add(i);else return this.toast(p.stage==='keep'?`You can keep up to ${max}.`:`Retire exactly ${max}.`);if(p.stage==='retire'&&this.retirePick(p))return;this.renderReward();return}
  if(a==='keep'){const p=r.pending;await this.run('keep',{indexes:[...this.picked]});this.picked=new Set();this.afterExchange();return}
  if(a==='retire'){await this.run('retire',{indexes:[...this.picked]});this.picked=new Set();this.afterExchange();return}
 }
 // Leaving the shop with points left: a short check, the points stay for later duels.
 confirmShop(left){return new Promise(res=>{this.dialog('Leave the shop?',`<div><p>You still have ${left} Duel Points. They stay with your run for later duels.</p><div class="g-intro-actions"><button data-g-stay>Stay</button><button class="primary" data-g-go>Continue</button></div></div>`,false);
  const go=document.querySelector('[data-g-go]'),stay=document.querySelector('[data-g-stay]');if(!go)return res(true);go.addEventListener('click',()=>{this.closeDialog();res(true)},{once:true});stay?.addEventListener('click',()=>{this.closeDialog();res(false)},{once:true})})}
 afterExchange(){const r=this.view.run;if(r.pending){this.render();return}if(r.status==='complete'){this.page=r.ending?'ending':'hub';this.render();this.dialog('Gauntlet cleared!',`<p>You beat the last table of your run. Your run is complete.</p>`);return}this.page='map';this.selectedTable=null;this.render();this.toast('Pool updated. Check your deck before the next table.')}

 // The boss draw's reel ("FATE IS TURNING", encounter-reveal.js) over this table's duelists. The rules picked the
 // opponent already (gauntlet-draw, from the run's seed); the reel only shows it. Same classes as the boss reel.
 async drawOpponent(tid){
  const t=this.tables.get(tid),id=await this.run('draw',tid);if(!id)return;
  const decks=t.opponents.map(x=>this.data.decks[x]),landed=this.data.decks[id];
  await this.playReel(decks,landed);
  this.renderMap();
 }
 async playReel(decks,landed){
  const reduced=this.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const overlay=document.createElement('section');overlay.className='encounter-cinematic boss-reel g-reel';overlay.setAttribute('role','status');overlay.dataset.noI18n='';
  overlay.innerHTML=`<div class="encounter-aura"></div><div class="cinematic-copy"><h1>FATE IS TURNING</h1></div><div class="cinematic-reels"><div class="cinematic-window slot-window"><img alt=""><strong></strong><small class="g-reel-deck"></small></div></div><div class="cinematic-line"></div>`;
  const win=overlay.querySelector('.slot-window'),img=win.querySelector('img'),name=win.querySelector('strong'),deck=win.querySelector('.g-reel-deck');
  const show=d=>{img.src=`assets/gauntlet/portraits/${d.portrait}.jpg`;name.textContent=d.character;deck.textContent=''};
  const others=decks.filter(d=>d!==landed),animations=[];let shown=null,spin,timer;
  document.body.append(overlay);
  try{
   if(reduced){show(landed)}
   else{
    this.sound('diceroll',.18,1450);let tick=0;
    // Random faces each tick, never the same twice in a row and never the one it lands on (like the boss reel).
    const face=()=>{const pool=others.length?others:decks;let pick;for(let n=0;n<4;n++){pick=pool[Math.floor(Math.random()*pool.length)];if(pick!==shown)break}return shown=pick};
    show(face());
    await new Promise(res=>{spin=setInterval(()=>{tick++;show(face());animations.push(img.animate([{transform:'translateY(-45%)'},{transform:'translateY(45%)'}],{duration:90}));if(tick%3===0)this.tickSound()},90);timer=setTimeout(res,1450)});
    clearInterval(spin);show(landed);
   }
   overlay.classList.add('landed');deck.textContent=landed.name+(landed.concept?' · '+landed.concept:'');this.sound('specialsummon',.3);
   if(!reduced)animations.push(overlay.animate([{opacity:0},{opacity:1,offset:.08}],{duration:600,fill:'both'}));
   await new Promise(res=>{const done=()=>{clearTimeout(timer);overlay.removeEventListener('click',done);res()};overlay.addEventListener('click',done);timer=setTimeout(done,reduced?900:1600)});
  }finally{this.stopTick();clearInterval(spin);clearTimeout(timer);animations.forEach(a=>a.cancel());overlay.remove()}
 }
 // ---- Randomizer wheels (2026-11-29): show what the rules already picked at random (starter offers, reward packs).
 // All wheels spin at once and stop one after another, like the campaign's boss reward slots. wheels: [{items:[{img,
 // label}], land, caption}]. Tap skips ahead.
 async playWheels(title,wheels){
  const reduced=this.reduced()||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const overlay=document.createElement('section');overlay.className='g-wheel-overlay';overlay.setAttribute('role','status');overlay.dataset.noI18n='';overlay.style.setProperty('--wheels',wheels.length);
  overlay.innerHTML=`<h1>${esc(title)}</h1><div class="g-wheel-row">${wheels.map(w=>`<div class="g-wheel-unit"><div class="g-wheel-box"><i class="g-wheel-pointer" aria-hidden="true"></i><div class="g-wheel" style="--n:${w.items.length}">${w.items.map((x,i)=>`<div class="g-wheel-slot" style="--a:${i*360/w.items.length}deg"><img src="${esc(x.img)}" alt=""></div>`).join('')}</div></div><p class="g-wheel-caption" aria-live="polite"></p></div>`).join('')}</div><small class="g-wheel-hint">Tap to skip</small>`;
  const units=[...overlay.querySelectorAll('.g-wheel-unit')];let skip=false,tick;const onTap=()=>{skip=true};overlay.addEventListener('click',onTap);
  document.body.append(overlay);
  const wait=ms=>new Promise(res=>{const t0=performance.now(),f=()=>skip||performance.now()-t0>=ms?res():requestAnimationFrame(f);f()});
  const finish=(u,w)=>{u.querySelectorAll('.g-wheel-slot')[w.land].classList.add('landed');u.querySelector('.g-wheel-caption').textContent=w.caption};
  try{
   const targets=wheels.map((w,k)=>{const step=360/w.items.length;return 360*(3+k)+((360-w.land*step)%360+360)%360+(Math.random()-.5)*step*.5});
   if(reduced){units.forEach((u,k)=>{const el=u.querySelector('.g-wheel');el.style.transition='none';el.style.transform=`rotate(${targets[k]}deg)`;finish(u,wheels[k])});await wait(900)}
   else{
    this.sound('diceroll',.16,1600);let gap=60;const ticker=()=>{this.tickSound();gap*=1.15;tick=setTimeout(ticker,gap)};tick=setTimeout(ticker,gap);
    // Each wheel turns a little longer than the one before it, so they stop left to right.
    // A wheel shows its result when its turn has really ended (transitionend), not on a timer: a busy or background
    // page runs the turn late, and the result then lit up a card the pointer had not reached (2026-11-29).
    const stops=units.map((u,k)=>new Promise(res=>{const el=u.querySelector('.g-wheel'),ms=2000+k*450;let done=false;
     // Snap to the exact end first: if the page could not animate (hidden, throttled), the wheel still ends on its result.
     const stop=()=>{if(done)return;done=true;clearTimeout(fallback);el.removeEventListener('transitionend',stop);el.style.transition='none';el.style.transform=`rotate(${targets[k]}deg)`;if(!skip){finish(u,wheels[k]);this.sound('specialsummon',.22)}res()};
     const fallback=setTimeout(stop,ms+1500);el.addEventListener('transitionend',stop);
     el.style.transition=`transform ${ms}ms cubic-bezier(.12,.75,.18,1)`;el.getBoundingClientRect();el.style.transform=`rotate(${targets[k]}deg)`}));
    await Promise.race([Promise.all(stops),wait(60000)]);clearTimeout(tick);this.stopTick();
    if(skip)units.forEach((u,k)=>{const el=u.querySelector('.g-wheel');el.style.transition='none';el.style.transform=`rotate(${targets[k]}deg)`;finish(u,wheels[k])});
    await wait(skip?300:1100);
   }
  }finally{clearTimeout(tick);this.stopTick();overlay.removeEventListener('click',onTap);overlay.remove()}
 }
 // A starter theme's face on the wheel: its most distinctive card (in the fewest other starters; the themes share their
 // basic monsters), monsters and higher ATK first.
 starterFace(s){
  const shared=id=>this.data.starters.filter(x=>x.main.includes(id)||x.extra.includes(id)).length;
  const ids=[...new Set([...s.extra,...s.main])];
  return ids.sort((a,b)=>shared(a)-shared(b)||(this.kind(b)==='Monster'||this.kind(b)==='Extra')-(this.kind(a)==='Monster'||this.kind(a)==='Extra')||(this.card(b)?.atk||0)-(this.card(a)?.atk||0))[0];
 }
 async starterWheel(){
  const r=this.view.run;
  // A duelist's deck as the starter (start_deck): a wheel over the starting table's duelists when it was drawn at random.
  if(r.starter_deck){
   if(r.options?.start_deck!=='random')return;
   const ops=this.tables.get(r.options.start)?.opponents||[],land=ops.indexOf(r.starter_deck);if(land<0)return;
   await this.playWheels('DRAWING YOUR STARTER DECK',[{items:ops.map(id=>({img:`assets/gauntlet/portraits/${this.data.decks[id].portrait}.jpg`,label:this.data.decks[id].character})),land,caption:r.starter_label}]).catch(()=>{});return;
  }
  const offers=r.offers,all=this.data.starters,items=all.map(s=>({img:`assets/cards/${this.data.starterFaces?.[s.id]||this.starterFace(s)}.jpg`,label:s.label}));
  await this.playWheels('CHOOSING YOUR STARTERS',offers.map(id=>{const land=all.findIndex(s=>s.id===id);return {items,land,caption:all[land].label}})).catch(()=>{});
 }
 // The table fee (2026-11-29): one wheel per card the judge takes, over cards of your pool, landing on the card taken.
 async feeWheel(){
  const r=this.view.run,p=r?.pending;if(!p?.fee?.length||this.feeShown===p.table+p.fee.join())return;this.feeShown=p.table+p.fee.join();
  const pool=[...new Set([...r.pool,...p.fee])];
  await this.playWheels('THE JUDGE TAKES THE TABLE FEE',p.fee.map(id=>{const others=pool.filter(x=>x!==id).sort(()=>Math.random()-.5).slice(0,7),items=[...others,id].sort(()=>Math.random()-.5);
   return {items:items.map(x=>({img:`assets/cards/${x}.jpg`})),land:items.indexOf(id),caption:this.card(id)?.name||''}})).catch(()=>{});
 }
 // The reward focus: the offered focuses were drawn from all of the booster's focuses, so one wheel per offer over all of
 // them. Not when every focus is offered or there is only one (nothing was drawn).
 async focusWheel(){
  const p=this.view.run?.pending;if(p?.stage!=='focus'||this.focusShown===p.table)return;this.focusShown=p.table;
  const all=this.data.boosters[p.choice]?.focus||[];if(all.length<=1||all.length<=p.offers.length)return;
  const items=all.map(f=>({img:`assets/cards/${this.data.faces?.[p.choice+':'+f.id]}.jpg`,label:f.label}));
  await this.playWheels('DRAWING THE REWARD FOCUS',p.offers.map(id=>{const land=all.findIndex(f=>f.id===id);return {items,land,caption:all[land]?.label||''}})).catch(()=>{});
 }
 async startDuel(){
  const r=this.view.run,t=this.tables.get(this.selectedTable),opp=this.data.decks[r.opponents[t.id]];
  const setup=await this.run('begin',t.id);if(!setup)return;
  const line=setup.retry&&opp.retry?.length?opp.retry[(setup.retry-1)%opp.retry.length]:opp.intro;
  this.dialog(`${esc(t.label)} · ${esc(opp.character)}`,`<div><div class="g-intro"><img src="assets/gauntlet/portraits/${opp.portrait}.jpg" alt=""><div><h3>${esc(opp.name)}</h3>${line?`<p>“${esc(line)}”</p>`:''}<small>${esc(opp.concept||'')}</small></div></div><div class="g-intro-actions"><button class="primary" data-g-start>Duel!</button></div></div>`,false);
  const start=document.querySelector('[data-g-start]');
  await new Promise(res=>start?start.addEventListener('click',res,{once:true}):res());
  this.closeDialog();
  const me=this.view.run.portrait||this.view.archive.portrait;
  this.onDuel({setup,table:t,opponent:opp,musicKey:`gauntlet:${r.opponents[t.id]}`,foils:Object.fromEntries(this.bestRarity()),self:{name:this.playerName(),sprite:this.iconSrc(me).replace(/^assets\//,'')}});
 }
 // The duel could not start: gauntlet-begin marked the table active, so a draw keeps it open and nothing is lost.
 async duelFailed(){await this.run('finish',{winner:-1})}
 // mobile.js calls this when the duel ends (winner 0: player, 1: CPU, else draw) and shows the result here.
 async duelFinished(winner,lp=null,played=null,extra=null){
  const before=this.view.run,t=this.tables.get(before.active);
  const res=await this.run('finish',{winner,lp,played,...(extra||{})});
  this.loadPowers();
  const r=this.view.run;
  // Not recorded (run() already showed why): back to the map without a result dialog.
  if(!res){this.page=r?.status==='active'?'map':'hub';this.render();return}
  if(res?.result==='win'){this.page='reward';this.picked=new Set();this.shopSel={};this.shopTab=null;this.render();if(this.view.run?.pending?.stage==='shop')return;await this.feeWheel();await this.focusWheel();this.render();return}
  if(r?.status==='failed'){await this.loadPowers();this.page='ending';this.render();return}
  this.page='map';this.selectedTable=t?.id;this.render();
  this.dialog(res?.result==='draw'?'Tie':'Defeat',res?.result==='draw'?'<p>Nothing changes. The table stays open.</p>':`<p>${this.view.run?.options?.free?`Loss ${res?.losses} at ${esc(t?.label)}. Free run: there is no loss limit.`:`Loss ${res?.losses} of ${this.view.run?.options?.losses??this.data.rules.losses} at ${esc(t?.label)}. The same opponent waits for your retry.`}</p>`);
 }
}
// The product catalogue and its editor (gauntlet-catalog.js, 2026-12-06).
installCatalog(GauntletUI);
