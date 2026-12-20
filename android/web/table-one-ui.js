// Table One screens (user, 2026-11-29): the King of the Hill mode of the user's Master Duel mod. The rules are in
// table_one.py (commands tableone-*); this module draws the hub, the roster, the run, the custom deck editor and the
// records. It reuses the Locals Gauntlet's screen class (cards, reel, dialogs) and its duel path in mobile.js.
import {GauntletUI,esc,fillT,portraitPath} from './gauntlet-ui.js?v=14';
import {keepNamesIn} from './i18n.js';
import {parseYdk,saveYdk,pickText} from './deck-files.js';
const TYPE_TABS=['All','Monster','Spell','Trap','Extra'];
const CUSTOM={custom_full:{name:'Build your own',deck:'Full format pool',text:'Every legal card of the format, with its copy limits. You face all 400 duelists.'},custom_instant:{name:'Instant draft',deck:'200 random cards',text:'200 different random cards of the format, three copies each; the copy limits still apply. You face all 400 duelists.'}};
const SHOWN=120;

export class TableOneUI extends GauntletUI{
 constructor(options){
  super(options);this.prefix='tableone';this.modeName='Table One';this.screen='tableone';
  this.page='hub';this.format=null;this.selectedChar=null;this.query='';this.rosterQuery='';this.recordsFormat=null;this.pools=new Map();
  // Its own name: the base class keeps this.onInput for the name box and the deck filters.
  this.onT1Input=e=>this.input(e);this.root.addEventListener('input',this.onT1Input);
  // After the base class has stored a toggle, refresh the folded options' summary (queued: the base listener runs first).
  this.onT1Sum=()=>queueMicrotask(()=>{const el=this.root.querySelector('[data-live-sum]');if(el&&this.page==='roster')el.textContent=this.t1OptionsSummary()});this.root.addEventListener('change',this.onT1Sum);
 }
 destroy(){super.destroy();this.root.removeEventListener('input',this.onT1Input);this.root.removeEventListener('change',this.onT1Sum)}
 async open(){
  this.root.innerHTML=`<section class="loading"><h1>TABLE ONE</h1><p>Finding a seat…</p></section>`;
  if(!this.data){this.data=(await this.command('tableone-static')).result;keepNamesIn(this.data)}
  // The formats before any other wait: a redraw meanwhile (an achievement notice after a Gauntlet win) can show the hub,
  // and a tap on New run then needs them (smoke test, 2026-12-20: "Cannot read properties of undefined (reading 'get')").
  this.formats=new Map(this.data.formats.map(f=>[f.id,f]));
  for(const f of this.data.formats)f.byId=new Map(f.characters.map(c=>[c.id,c]));
  if(!this.powers)await this.loadPowers();
  await this.run('state');
  const r=this.view.run;this.format=r?.format||this.format||this.data.formats[0].id;
  this.page=r&&r.phase!=='lost'?'run':'hub';this.render();
 }
 fmt(id=this.format){return this.formats.get(id)}
 // A run's own duelist: a roster character, or Build your own / Instant draft.
 who(run){const f=this.fmt(run.format);return CUSTOM[run.selected]?{...CUSTOM[run.selected],custom:true}:f.byId.get(run.selected)}
 portrait(c){return c?.portrait?`assets/${portraitPath(c.portrait)}`:'assets/cards/64788463.jpg'}
 // The format's copy limits (the deck editor and card tiles); cards outside the pool count as 3 for the tiles.
 // The pool a run's deck uses: the format's, or 'fid:open' (every card 3 times, forbidden ones too) with No banlist on.
 poolKey(r=this.view?.run){return r?(r.no_banlist?r.format+':open':r.format):this.format}
 async loadPool(fid){if(!this.pools.has(fid))this.pools.set(fid,(await this.command('tableone-static',fid)).result.pool);return this.pools.get(fid)}
 limit(id){if(this.page==='deck-edit'&&this.edit)return this.edit.info.limits[String(id)]??3;const p=this.pools.get(this.poolKey());const l=p?.[String(id)];return l===undefined?3:Number(l)}

 render(){
  const r=this.view?.run;
  if(this.page==='deck-edit'&&this.edit)return this.renderDeckEdit();
  if(this.page==='ending'&&r?.ending)return this.renderEnding(r.ending);
  if(this.page==='roster')return this.renderRoster();
  if(this.page==='records')return this.renderRecords();
  if(this.page==='deck'&&r?.custom&&r.phase==='ready')return this.renderDeck();
  if(this.page==='run'&&r)return this.renderRun();
  this.page='hub';return this.renderHub();
 }
 formatTabs(active,action){return `<nav class="g-tabs t1-formats">${this.data.formats.map(f=>`<button data-g="${action}" data-id="${f.id}" class="${f.id===active?'active':''}">${esc(f.name)}</button>`).join('')}</nav>`}
 stat(fid){return this.view.stats?.[fid]||{}}

 renderHub(){
  const r=this.view.run,f=this.fmt(),st=this.stat(f.id),me=r&&this.who(r);
  const runPanel=r?`<div class="panel t1-current"><img src="${this.portrait(me)}" alt=""><div><small>${r.phase==='lost'?'Last run':'Current run'} · ${esc(this.fmt(r.format).name)}</small><h3>${esc(me?.name)}</h3><p>${esc(me?.deck||'')}</p><p>${r.phase==='lost'?`Ended with a streak of <b>${r.streak}</b>`:`Streak <b>${r.streak}</b> · ${r.left} opponents left`}</p></div>${r.phase!=='lost'?`<button class="primary" data-g="continue">${r.phase==='duel'?'Resume duel':'Continue'}</button>`:r.ending?'<button data-g="ending">Run summary</button>':''}</div>`:'';
  this.root.innerHTML=this.shell('Table One',`<button data-g="records">Records</button><button data-g="exit">Back</button>`,`
   <div class="g-hub">
    <p class="g-lead">Take the first table and hold it. Pick a format and a deck, then beat one random duelist after another. Each win extends your streak; a draw resets it but you keep your seat; a loss ends the run. Every format has 400 duelists with decks of their own.</p>
    ${runPanel}
    ${this.formatTabs(f.id,'format')}
    <div class="g-stats"><div><small>Best streak</small><strong>${st.bestStreak||0}</strong></div><div><small>Wins</small><strong>${st.wins||0}</strong></div><div><small>Losses</small><strong>${st.losses||0}</strong></div><div><small>Draws</small><strong>${st.draws||0}</strong></div><div><small>Duelists</small><strong>${f.characters.length}</strong></div></div>
    <div class="g-actions dn-float"><button class="${r&&r.phase!=='lost'?'':'primary'}" data-g="new">New ${esc(f.name)} run</button></div>
   </div>`);
 }

 // ---- Roster: Random, Build your own, Instant draft, and the 400 character decks ----
 // The folded run options' one-line summary (user, 2026-12-09: minimise settings not used often); updated on a toggle.
 t1OptionsSummary(f=this.fmt()){return [[!f.rush&&this.speed,'Speed duel'],[this.carry,'LP carry over'],[this.relics,'Relics'],[this.noBanlist,'No banlist']].filter(([v])=>v).map(([,l])=>l).join(' · ')||'None on'}
 renderRoster(){
  const f=this.fmt(),sel=this.selectedChar||'random';
  if(f.rush)this.speed=false;  // Rush has its own three-zone field
  const q=this.rosterQuery.trim().toLowerCase(),list=this.sortRoster(f.characters.filter(c=>!q||c.name.toLowerCase().includes(q)||c.deck.toLowerCase().includes(q)));
  const special=[['random','Random','A random duelist and deck'],['custom_full',CUSTOM.custom_full.name,CUSTOM.custom_full.deck],['custom_instant',CUSTOM.custom_instant.name,CUSTOM.custom_instant.deck]];
  this.root.innerHTML=this.shell(`Table One · ${esc(f.name)}`,`<button data-g="hub">Back</button>`,`
   <div class="g-map-layout">
    <div class="t1-roster-wrap">
     <div class="t1-special">${special.map(([id,name,deck])=>`<button class="t1-mode${sel===id?' active':''}" data-g="pick-char" data-id="${id}"><strong>${esc(name)}</strong><small>${esc(deck)}</small></button>`).join('')}</div>
     ${f.rush?'<p class="g-meta"><b>Rush Duel rules:</b> three Monster and Spell & Trap zones, draw until you hold five, any number of Normal Summons, one Legend Monster, Spell and Trap per deck.</p>':''}<details class="dn-fold" data-fold="t1-options"><summary>Run options <small data-live-sum>${esc(this.t1OptionsSummary(f))}</small></summary><label class="g-option dn-speed${this.speed?' on':''}"${f.rush?' style="display:none"':''}><input type="checkbox" data-speed ${this.speed?'checked':''}><span><strong>Speed duel</strong><small>4000 LP, three Monster and Spell & Trap zones, decks from 20 cards. Every duelist plays a 20-card deck made only of their own cards.</small></span></label>
     <label class="g-option dn-speed${this.carry?' on':''}"><input type="checkbox" data-carry ${this.carry?'checked':''}><span><strong>LP carry over</strong><small>The LP you have left after a win start your next duel. A loss or a draw starts the next duel at full LP.</small></span></label>
     <label class="g-option dn-speed${this.relics?' on':''}"><input type="checkbox" data-relics ${this.relics?'checked':''}><span><strong>Relics</strong><small>You play one relic, and every opponent plays their own. A duelist comes with their assigned relic; tap it to change.</small></span></label>
     <label class="g-option dn-speed${this.noBanlist?' on':''}"><input type="checkbox" data-nobanlist ${this.noBanlist?'checked':''}><span><strong>No banlist</strong><small>Build your own and Instant draft: every card may be played up to 3 times, and the format's forbidden cards join the pool. Character decks stay as they are.</small></span></label>
     ${this.duelSpeedOption()}</details>
     <div class="t1-roster-tools"><input class="t1-search" type="search" data-t-search="roster" placeholder="Search ${f.characters.length} duelists or decks" value="${esc(this.rosterQuery)}"><select data-t-sort aria-label="Sort duelists">${[['','Sort: roster order'],['name','Sort: name'],['score','Sort: deck score, high first'],['low','Sort: deck score, low first'],['era','Sort: era']].map(([v,l])=>`<option value="${v}"${v===(this.rosterSort||'')?' selected':''}>${l}</option>`).join('')}</select></div>
     <div class="t1-roster">${this.rosterTiles(list,sel)}</div>
    </div>
    <aside class="g-detail panel t1-detail">${this.rosterDetail(sel)}</aside>
   </div>`,'g-map-page t1-roster-page');
 }
 // A duelist's deck score (table_one.scores: card power of the Main Deck), the speed deck's in a speed duel run.
 deckScore(c,fid=this.format,speed=this.speed){const s=this.data.scores?.[fid]?.[c.id];return s?s[speed?1:0]:0}
 sortRoster(list){const s=this.rosterSort,name=(a,b)=>a.name.localeCompare(b.name);
  if(s==='name')return [...list].sort(name);if(s==='score')return [...list].sort((a,b)=>this.deckScore(b)-this.deckScore(a)||name(a,b));
  if(s==='low')return [...list].sort((a,b)=>this.deckScore(a)-this.deckScore(b)||name(a,b));if(s==='era')return [...list].sort((a,b)=>String(a.era).localeCompare(String(b.era))||name(a,b));return list}
 rosterTiles(list,sel){return list.map(c=>`<button class="t1-char${c.id===sel?' active':''}" data-g="pick-char" data-id="${esc(c.id)}" title="${esc(c.deck)}"><img loading="lazy" decoding="async" src="${this.portrait(c)}" alt=""><i class="g-score t1-deck-score" data-tier="${this.tier(this.deckScore(c))}">${this.deckScore(c)}</i><span>${esc(c.name)}</span></button>`).join('')||'<p class="muted">No duelist matches.</p>'}
 tier(v){return v>=40?3:v>=28?2:v>=15?1:0}
 // The relic a run starts with (2026-11-29): the player's pick for that roster entry, else the duelist's assigned relic
 // ('assigned' for Random: the drawn duelist's), 'random' for the custom decks.
 assignedRelic(id,fid=this.format){return this.data.relics?.[fid]?.[id]||null}
 chosenRelic(sel){const p=this.relicPick?.[this.format+':'+sel];if(p!==undefined)return p;return sel==='random'?'assigned':CUSTOM[sel]?'random':this.assignedRelic(sel)}
 renderRelicPicker(){const sel=this.selectedChar||'random',cur=this.chosenRelic(sel),c=this.fmt().byId.get(sel);
  this.root.innerHTML=this.shell('Choose a relic',`<button data-g="roster-back">Back</button>`,`<p class="g-lead">${c?`<b>${esc(c.name)}</b>: the relic for this run.`:'Your relic for this run.'} Every opponent plays their own assigned relic.</p>${this.relicButtons(cur==='assigned'?null:cur,'t1-pick-relic',c?this.assignedRelic(sel):null,'Play without your own relic; opponents still have theirs.')}`,'g-relics-page')}
 // After a deck edit is saved: the roster, scores and speed decks come again from the rules.
 async afterDeckSave(){this.data=(await this.command('tableone-static')).result;keepNamesIn(this.data);this.formats=new Map(this.data.formats.map(f=>[f.id,f]));for(const f of this.data.formats)f.byId=new Map(f.characters.map(c=>[c.id,c]))}
 rosterDetail(sel){
  const f=this.fmt();
  const slot=this.relics?this.chosenRelic(sel):null,slotHtml=!this.relics?'':sel==='random'&&slot==='assigned'?`<button class="g-relic-slot filled" data-g="t1-relics"><span class="g-relic-empty">★</span><span><strong>The duelist's own relic</strong><small>The drawn duelist plays their assigned relic. Tap to choose one instead.</small></span></button>`:this.relicSlot(slot,'t1-relics','Empty: tap to choose a relic.');
  if(sel==='random')return `<h3>Random</h3><p>Fate picks one of the ${f.characters.length} duelists, and you play their deck. You face the other ${f.characters.length-1}.</p>${slotHtml}<button class="primary g-duel" data-g="start" data-id="random">Start with a random deck</button>`;
  if(CUSTOM[sel])return `<h3>${esc(CUSTOM[sel].name)}</h3><p>${esc(CUSTOM[sel].text)}</p><p class="g-meta">Decks: ${this.speed?20:40}–60 Main, up to 15 Extra. You edit the deck between duels.</p>${slotHtml}<button class="primary g-duel" data-g="start" data-id="${sel}">Build a deck</button>`;
  // With Speed duel on, the preview shows the duelist's 20-card speed deck.
  const c=f.byId.get(sel),main=this.speed&&this.data.speedDecks?.[f.id]?.[c.id]||c.main,deck=[...main,...c.extra],uniq=[...new Set(deck)];
  return `<div class="g-opponent"><img src="${this.portrait(c)}" alt=""><div><strong>${esc(c.name)}</strong><small>${esc(c.era)}</small></div></div>${slotHtml}<h3>${esc(c.deck)}</h3>${c.text?`<p class="g-meta">${esc(c.text)}</p>`:''}<p class="g-meta">${main.length+' Main'+(this.speed?' (speed deck)':'')}${c.extra.length?' · '+c.extra.length+' Extra':''} · deck score <b class="t1-score-text">${this.deckScore(c)}</b> · hold a card to read it</p><div class="g-mini">${uniq.map(id=>this.cardTile(id,{count:deck.filter(x=>x===id).length})).join('')}</div><button class="primary g-duel" data-g="start" data-id="${esc(c.id)}">Play ${esc(c.name)}’s deck</button><button class="g-col-edit" data-g="t1-edit-deck" data-id="${esc(c.id)}">${this.speed?'View / edit Speed deck':'View / edit deck'}</button>`;
 }

 // ---- The run ----
 renderRun(){
  const r=this.view.run,f=this.fmt(r.format),me=this.who(r),opp=r.phase==='duel'&&r.opponent?f.byId.get(r.opponent):null,deck=r.play_deck||(r.custom?r.deck:me),ok=!r.problems?.length;
  const st=this.stat(r.format),best=st.characters?.[r.selected]?.bestStreak||0;
  const action=r.phase==='lost'?`<p class="g-problem">This run is over.</p>${r.ending?'<button class="g-duel" data-g="ending">Run summary</button>':''}<button class="primary g-duel" data-g="new">New ${esc(f.name)} run</button>`:
   opp?`<div class="g-opponent"><img src="${this.portrait(opp)}" alt=""><div><strong>${esc(opp.name)}</strong><small>${esc(opp.deck)}</small>${r.relics?this.relicLine(this.assignedRelic(opp.id,r.format)):''}</div></div><button class="primary g-duel" data-g="duel">Resume duel</button>`:
   `${ok?'':`<p class="g-problem">${esc(r.problems[0])}</p>`}<button class="primary g-duel" data-g="duel" ${ok?'':'disabled'}>Next duel</button>`;
  this.root.innerHTML=this.shell(`Table One · ${esc(f.name)}`,`${r.custom&&r.phase==='ready'?'<button data-g="deck">Edit deck</button>':'<button data-g="view-deck">View deck</button>'}${this.favButton()}${r.phase==='ready'?'<button data-g="abandon" title="End run" aria-label="End run">⚑<span class="g-lbl"> End run</span></button>':''}<button data-g="hub">Back</button>`,`
   <div class="g-hub">
    <div class="panel t1-current t1-seat"><img src="${this.portrait(me)}" alt=""><div><small>${esc(f.name)} · ${me.custom?'Custom deck':esc(me.era||'')}</small><h3>${esc(me.name)}</h3><p>${esc(me.deck||'')}</p><p class="g-deck-line">Deck: ${deck.main.length} Main${deck.extra.length?' · '+deck.extra.length+' Extra':''}</p>${r.speed||r.carry?`<p class="g-chips">${r.speed?'<span>Speed duel</span>':''}${r.carry?`<span>LP ${Number(r.lp).toLocaleString()} / ${Number(r.full_lp).toLocaleString()}</span>`:''}</p>`:''}${this.relicLine(r.relic,'Your relic')}</div><div class="t1-streak"><small>Streak</small><strong>${r.streak}</strong><small>Best ${Math.max(best,r.streak)}</small></div></div>
    <div class="g-stats"><div><small>Wins</small><strong>${r.wins}</strong></div><div><small>Draws</small><strong>${r.draws}</strong></div><div><small>Opponents left</small><strong>${r.left}</strong></div></div>
    <div class="panel t1-next g-float-panel">${action}</div>
   </div>`);
 }
 viewDeck(){
  const r=this.view.run,me=this.who(r),d=r.play_deck||(r.custom?r.deck:me),all=[...d.main,...d.extra];
  const part=(title,ids)=>ids.length?`<h3 class="g-sub">${title} (${ids.length})</h3><div class="g-mini">${[...new Set(ids)].map(id=>this.cardTile(id,{count:ids.filter(x=>x===id).length})).join('')}</div>`:'';
  this.dialog(esc(me.deck||me.name),`<div class="t1-deck-view">${part('Main Deck',d.main)}${part('Extra Deck',d.extra)}${all.length?'':'<p>Empty.</p>'}</div>`);
 }

 // ---- Custom deck editor: the whole format pool (Build your own) or the 200 drafted cards (Instant draft) ----
 owned(id){const r=this.view.run,lim=this.limit(id);if(r.selected==='custom_instant')return r.pool.includes(id)?Math.min(3,lim):0;return this.pools.get(this.poolKey(r))?.[String(id)]===undefined?0:lim}
 poolIds(){const r=this.view.run;return r.selected==='custom_instant'?r.pool:Object.keys(this.pools.get(this.poolKey(r))||{}).map(Number)}
 renderDeck(){
  const r=this.view.run,f=this.fmt(r.format),deck=this.deck??={main:[...r.deck.main],extra:[...r.deck.extra]};
  const problems=this.deckProblems(deck),instant=r.selected==='custom_instant';
  this.root.innerHTML=this.shell(`${esc(f.name)} deck`,`${instant?`<button data-g="deck-auto">Fill to ${r.min_main||40}</button>`:`<select class="t1-copy" data-g-copy aria-label="Copy a duelist's deck"><option value="">Copy a duelist’s deck…</option>${f.characters.map(c=>`<option value="${esc(c.id)}">${esc(c.name)} – ${esc(c.deck)}</option>`).join('')}</select>`}${instant?'':'<button data-g="t1-decks">Saved decks</button><button data-g="t1-import">Import YDK</button><button data-g="t1-export">Export YDK</button>'}<button data-g="deck-clear">Clear</button><button class="primary" data-g="deck-save">Save</button><button data-g="deck-cancel">Cancel</button>`,`
   <p class="g-deck-head g-deck-sticky"><span class="g-nw"><b>${deck.main.length}</b> / ${r.min_main||40}–60 Main</span> · <span class="g-nw"><b>${deck.extra.length}</b> / 15 Extra</span> · <span class="g-nw">${r.no_banlist?"No banlist":esc(f.name)+" limits"}</span> ${problems.length?`<span class="g-problem">${esc(problems[0])}</span>`:'<span class="g-ok">Ready</span>'}</p>
   <h3 class="g-sub">Deck</h3><div class="g-grid">${this.deckTiles(deck)}</div>
   <nav class="g-tabs">${TYPE_TABS.map(x=>`<button data-g="deck-tab" data-tab="${x}" class="${x===this.deckTab?'active':''}">${x}</button>`).join('')}</nav>${this.filterBar(this.poolIds())}
   <div class="t1-pool">${this.poolMarkup(deck)}</div>`,'g-deck-page');
 }
 // ---- Saved decks of the full-pool editor (user, 2026-12-02: "save under, load from saved decks, delete, import, export
 // ydk"): per format, in the Table One save (table_one.py saved_decks). A loaded or imported deck keeps only what this
 // format allows (its pool and copy limits).
 fitDeck(y){
  const out={main:[],extra:[]},n=new Map();let dropped=0;
  for(const c of [...(y.main||[]),...(y.extra||[])]){const k=(n.get(c)||0)+1;if(k>this.owned(c)){dropped++;continue}n.set(c,k);(this.isExtra(c)?out.extra:out.main).push(c)}
  return {deck:{main:out.main.slice(0,60),extra:out.extra.slice(0,15)},dropped};
 }
 async savedDeckAction(a){
  const r=this.view.run,fid=r.format;
  if(a==='t1-export'){try{this.toast(await saveYdk(this.deck,`${this.fmt(fid).name} deck`))}catch(e){this.toast(e.message)}return}
  if(a==='t1-import'){const text=await pickText();if(text==null)return;try{const {deck,dropped}=this.fitDeck(parseYdk(text,c=>this.isExtra(c)));this.deck=deck;this.renderDeck();this.toast(dropped?`Imported. ${dropped} cards this format does not allow were left out.`:'Imported. Save to use it.')}catch(e){this.dialog('Import YDK',`<p>${esc(e.message)}</p>`)}return}
  if(a==='t1-decks')return this.savedDecksDialog();
 }
 async savedDecksDialog(){
  const fid=this.view.run.format,rows=(await this.command('tableone-decks',{format:fid})).result||[];
  const row=d=>`<li class="t1-saved"><span><strong data-no-i18n>${esc(d.name)}</strong><small>${d.main.length} Main · ${d.extra.length} Extra · ${new Date(d.at*1000).toLocaleDateString()}</small></span><button data-t1-load="${esc(d.name)}">Load</button><button data-t1-del="${esc(d.name)}">Delete</button></li>`;
  this.dialog('Saved decks',`<div class="t1-saved-decks"><label class="t1-save-as"><input data-t1-name maxlength="40" placeholder="Deck name" aria-label="Deck name"><button class="primary" data-t1-store>Save current deck</button></label><ul>${rows.map(row).join('')||'<li class="muted">No saved decks for this format yet.</li>'}</ul></div>`);
  const box=document.querySelector('.t1-saved-decks');if(!box)return;
  box.addEventListener('click',async e=>{
   const store=e.target.closest('[data-t1-store]'),load=e.target.closest('[data-t1-load]'),del=e.target.closest('[data-t1-del]');
   try{
    if(store){const name=box.querySelector('[data-t1-name]').value.trim();if(!name)return this.toast('Name the deck first.');if(rows.some(x=>x.name.toLowerCase()===name.toLowerCase())&&!await askConfirm(`Replace the saved deck "${name}"?`))return;await this.command('tableone-deck-store',{format:fid,name,...this.deck});this.toast(`Saved as "${name}".`);return this.savedDecksDialog()}
    if(load){const d=rows.find(x=>x.name===load.dataset.t1Load);if(!d)return;const {deck,dropped}=this.fitDeck(d);this.deck=deck;this.closeDialog();this.renderDeck();this.toast(dropped?`Loaded "${d.name}". ${dropped} cards no longer allowed were left out.`:`Loaded "${d.name}". Save to use it.`);return}
    if(del){if(!await askConfirm(`Delete the saved deck "${del.dataset.t1Del}"?`))return;await this.command('tableone-deck-delete',{format:fid,name:del.dataset.t1Del});return this.savedDecksDialog()}
   }catch(err){this.toast(String(err?.message||err).split('ValueError:').pop().trim())}
  });
 }
 deckTiles(deck){const all=[...deck.main,...deck.extra],ids=this.sortIds([...new Set(all)]);return ids.map(id=>this.cardTile(id,{attr:'data-g="deck-remove"',count:all.filter(x=>x===id).length})).join('')||'<p class="muted">Empty. Tap cards below to add them.</p>'}
 sorted(ids){const k={Monster:0,Spell:1,Trap:2,Extra:3};return [...ids].sort((a,b)=>k[this.kind(a)]-k[this.kind(b)]||String(this.card(a)?.name).localeCompare(String(this.card(b)?.name)))}
 poolMarkup(deck){
  const all=[...deck.main,...deck.extra],tab=this.deckTab;
  const ids=this.applyFilters(this.poolIds().filter(id=>tab==='All'||this.kind(id)===tab));
  const used=id=>all.filter(x=>x===id).length;
  return `<h3 class="g-sub">Pool <small>${ids.length>SHOWN?`showing ${SHOWN} of ${ids.length} · search to narrow`:`${ids.length} cards`} · tap to add · hold to read</small></h3><div class="g-grid">${ids.slice(0,SHOWN).map(id=>{const left=this.owned(id)-used(id);return this.cardTile(id,{attr:`data-g="deck-add" ${left>0?'':'disabled'}`,count:`${Math.max(0,left)}/${this.owned(id)}`})}).join('')}</div>`;
 }
 deckProblems(deck){
  const min=this.view.run?.min_main||40,out=[];if(deck.main.length<min||deck.main.length>60)out.push(`Main Deck needs ${min}–60 cards (${deck.main.length} now).`);if(deck.extra.length>15)out.push('Extra Deck may hold up to 15 cards.');
  const n=new Map();for(const id of [...deck.main,...deck.extra])n.set(id,(n.get(id)||0)+1);
  for(const [id,k] of n){const max=this.owned(id);if(k>max)out.push(max?`${this.card(id)?.name}: at most ${max}.`:`${this.card(id)?.name}: not in this pool.`)}
  return out;
 }
 deckAdd(id){const d=this.deck,part=this.isExtra(id)?d.extra:d.main,n=[...d.main,...d.extra].filter(x=>x===id).length;if(n>=this.owned(id))return;if(part===d.extra&&d.extra.length>=15)return this.toast('The Extra Deck holds up to 15 cards.');if(part===d.main&&d.main.length>=60)return this.toast('The Main Deck holds up to 60 cards.');part.push(id);this.refreshDeck()}
 deckRemove(id){const d=this.deck,part=d.main.includes(id)?d.main:d.extra,i=part.lastIndexOf(id);if(i>=0)part.splice(i,1);this.refreshDeck()}
 // Redraws the deck parts but keeps the search box (and its focus) as it is.
 refreshDeck(){const d=this.deck,head=this.root.querySelector('.g-deck-head'),grid=this.root.querySelector('.g-deck-page .g-grid'),pool=this.root.querySelector('.t1-pool');if(!head||!grid||!pool)return this.renderDeck();const problems=this.deckProblems(d);head.innerHTML=`<b>${d.main.length}</b> / 40–60 Main · <b>${d.extra.length}</b> / 15 Extra · ${esc(this.fmt(this.view.run.format).name)} limits ${problems.length?`<span class="g-problem">${esc(problems[0])}</span>`:'<span class="g-ok">Ready</span>'}`;grid.innerHTML=this.deckTiles(d);pool.innerHTML=this.poolMarkup(d)}
 // Instant draft: a playable start, not a good deck. About 18 monsters (Level 4 or lower by ATK, at most 4 higher ones)
 // and Spells and Traps for the rest, up to the copies the pool allows; the player edits from there.
 deckAuto(){
  const d=this.deck,used=id=>[...d.main,...d.extra].filter(x=>x===id).length,main=this.poolIds().filter(id=>!this.isExtra(id));
  const monsters=main.filter(id=>this.kind(id)==='Monster'),byAtk=(a,b)=>(this.card(b)?.atk||0)-(this.card(a)?.atk||0);
  const low=monsters.filter(id=>(this.card(id)?.level||0)<=4).sort(byAtk),high=monsters.filter(id=>(this.card(id)?.level||0)>4).sort(byAtk);
  const target=this.view.run?.min_main||40,scale=target/40;
  const fill=(ids,cap)=>{const start=d.main.length;for(let pass=0;pass<3;pass++)for(const id of ids){if(d.main.length>=target||d.main.length-start>=cap)return;if(used(id)<this.owned(id)&&used(id)<=pass)d.main.push(id)}};
  const monstersIn=()=>d.main.filter(id=>this.kind(id)==='Monster').length;
  fill(low,Math.max(0,Math.round(14*scale)-monstersIn()));fill(high,Math.max(0,Math.min(Math.round(4*scale),Math.round(18*scale)-monstersIn())));fill(main.filter(id=>this.kind(id)!=='Monster'),target);fill(low,target);fill(high,target);
  this.refreshDeck();
 }
 copyDeck(cid){const c=this.fmt(this.view.run.format).byId.get(cid);if(!c)return;const d={main:[],extra:[]};for(const id of [...c.main,...c.extra]){const n=[...d.main,...d.extra].filter(x=>x===id).length;if(n<this.owned(id))(this.isExtra(id)?d.extra:d.main).push(id)}this.deck=d;this.renderDeck();this.toast(`${c.name}’s deck copied.`)}

 // ---- Records: every duelist's results in a format, best streak first ----
 renderRecords(){
  const fid=this.recordsFormat||this.format,f=this.fmt(fid),st=this.stat(fid),chars=st.characters||{};
  const rows=Object.entries(chars).map(([id,x])=>({id,c:CUSTOM[id]||f.byId.get(id),...x})).filter(x=>x.c).sort((a,b)=>(b.bestStreak||0)-(a.bestStreak||0)||(b.wins||0)-(a.wins||0));
  this.root.innerHTML=this.shell('Table One records',`<button data-g="hub">Back</button>`,`
   ${this.formatTabs(fid,'records-format')}
   <div class="g-stats"><div><small>Best streak</small><strong>${st.bestStreak||0}</strong></div><div><small>Wins</small><strong>${st.wins||0}</strong></div><div><small>Losses</small><strong>${st.losses||0}</strong></div><div><small>Draws</small><strong>${st.draws||0}</strong></div></div>
   ${rows.length?`<table class="t1-records"><thead><tr><th scope="col">Duelist</th><th scope="col">Best streak</th><th scope="col">W</th><th scope="col">L</th><th scope="col">D</th></tr></thead><tbody>${rows.map(x=>`<tr><th scope="row"><img loading="lazy" src="${this.portrait(x.c)}" alt=""><span><b>${esc(x.c.name)}</b><small>${esc(x.c.deck||'')}</small></span></th><td>${x.bestStreak||0}</td><td>${x.wins||0}</td><td>${x.losses||0}</td><td>${x.draws||0}</td></tr>`).join('')}</tbody></table>`:`<p class="muted">No ${esc(f.name)} duels yet.</p>`}`);
 }

 input(e){
  const copy=e.target.closest('[data-g-copy]');if(copy){if(copy.value)this.copyDeck(copy.value);return}
  if(e.target.closest('[data-nobanlist]')){this.noBanlist=e.target.checked;e.target.closest('.g-option')?.classList.toggle('on',this.noBanlist);return}
  if(e.target.closest('[data-carry]')){this.carry=e.target.checked;e.target.closest('.g-option')?.classList.toggle('on',this.carry);return}
  if(e.target.closest('[data-relics]')){this.relics=e.target.checked;const sc=this.root.querySelector('.g-scroll')?.scrollTop;this.renderRoster();const s=this.root.querySelector('.g-scroll');if(s&&sc!=null)s.scrollTop=sc;return}
  if(e.target.closest('[data-speed]')){this.speed=e.target.checked;const sc=this.root.querySelector('.g-scroll')?.scrollTop;this.renderRoster();const s=this.root.querySelector('.g-scroll');if(s&&sc!=null)s.scrollTop=sc;return}
  if(e.target.closest('[data-t-sort]')){this.rosterSort=e.target.value;this.renderRoster();return}
  const el=e.target.closest('[data-t-search]');if(!el)return;
  if(el.dataset.tSearch==='roster'){this.rosterQuery=el.value;const f=this.fmt(),q=el.value.trim().toLowerCase();this.root.querySelector('.t1-roster').innerHTML=this.rosterTiles(f.characters.filter(c=>!q||c.name.toLowerCase().includes(q)||c.deck.toLowerCase().includes(q)),this.selectedChar);return}
 }
 async click(e){
  const el=e.target.closest('[data-g]');if(!el||el.disabled)return;
  if(this.held){this.held=false;return}
  const a=el.dataset.g,r=this.view?.run;
  if(a==='exit'){this.destroy();this.onExit();return}
  if(this.shared(a))return;
  if(a.startsWith('de-')){await this.deckEditAction(a,el);return}
  // Edit a roster duelist's deck (the shared editor, user 2026-12-03), back to the roster afterwards.
  if(a==='t1-edit-deck'){const f=this.fmt(),sel=el.dataset.id;await this.openDeckEdit({format:f.id,char:sel},null,this.speed?'speed':'normal',()=>{this.page='roster';this.selectedChar=sel;this.render()});return}
  if(a.startsWith('t1-')){await this.savedDeckAction(a);return}
  if(a==='hub'){this.page='hub';this.render();return}
  if(a==='format'){this.format=el.dataset.id;this.renderHub();return}
  if(a==='records'){this.recordsFormat=this.format;this.page='records';this.render();return}
  if(a==='records-format'){this.recordsFormat=el.dataset.id;this.renderRecords();return}
  if(a==='continue'){this.page='run';this.render();return}
  if(a==='new'){if(r?.phase==='duel')return this.dialog(this.modeName,'<p>Finish your pending duel first.</p>');if(r&&r.phase!=='lost'&&!await askConfirm('Start a new run? The current one ends.'))return;if(this.page==='run'&&r)this.format=r.format;this.selectedChar='random';this.rosterQuery='';this.page='roster';this.render();return}
  if(a==='pick-char'){this.selectedChar=el.dataset.id;this.root.querySelectorAll('.t1-char.active,.t1-mode.active').forEach(x=>x.classList.remove('active'));el.classList.add('active');const detail=this.root.querySelector('.t1-detail');detail.innerHTML=this.rosterDetail(this.selectedChar);if(matchMedia('(max-width:760px)').matches)detail.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(a==='t1-relics'){this.renderRelicPicker();return}
  if(a==='t1-pick-relic'){(this.relicPick??={})[this.format+':'+(this.selectedChar||'random')]=el.dataset.key||'';this.renderRoster();return}
  if(a==='roster-back'){this.renderRoster();return}
  if(a==='start'){
   const chosen=el.dataset.id;if(CUSTOM[chosen])await this.loadPool(this.format);
   const relic=this.relics?this.chosenRelic(chosen):null;
   await this.run('new',{format:this.format,character:chosen,speed:!!this.speed,relic:relic||null,relics:!!this.relics,carry:!!this.carry,no_banlist:!!this.noBanlist});const run=this.view.run;if(!run||run.phase!=='ready')return;
   await this.loadPool(this.poolKey(run));this.deck=null;this.query='';this.deckTab='All';this.page=run.custom?'deck':'run';this.render();
   if(chosen==='random')this.toast(`You play ${this.who(run).name}: ${this.who(run).deck}.`);return}
  if(a==='ending'){this.page='ending';this.render();return}
  if(a==='abandon'){if(!await askConfirm('End this run? Your records stay.'))return;await this.run('abandon');this.page=this.view.run?.ending?'ending':'hub';this.render();return}
  if(a==='view-deck'){this.viewDeck();return}
  if(a==='deck'){await this.loadPool(this.poolKey(r));this.deck=null;this.query='';this.deckTab='All';this.page='deck';this.render();return}
  if(a==='deck-tab'){this.deckTab=el.dataset.tab;this.renderDeck();return}
  if(a==='filters-clear'){this.filterState={...this.filters(),q:'',attr:'',race:'',level:'',min:''};this.render();return}
  if(a==='deck-add'){this.deckAdd(+el.dataset.card);return}
  if(a==='deck-remove'){this.deckRemove(+el.dataset.card);return}
  if(a==='deck-auto'){this.deckAuto();return}
  if(a==='deck-clear'){this.deck={main:[],extra:[]};this.refreshDeck();return}
  if(a==='deck-cancel'){this.deck=null;this.page='run';this.render();return}
  if(a==='deck-save'){const d=this.deck;await this.run('deck',d);if(JSON.stringify(this.view.run.deck)===JSON.stringify({main:d.main,extra:d.extra})){this.deck=null;this.page='run';this.render();this.toast('Deck saved.')}return}
  if(a==='duel'){await this.startDuel();return}
 }

 // Draws the next opponent (the rules pick it; the reel only shows it), shows who it is, then starts the duel.
 async startDuel(){
  const before=this.view.run,f=this.fmt(before.format);await this.loadPool(this.poolKey(before));
  const setup=await this.run('begin');if(!setup)return;
  const opp=f.byId.get(setup.opponent),face=c=>({portrait:c.portrait,character:c.name,name:c.deck,concept:''});
  if(before.phase!=='duel'){const others=f.characters.filter(c=>c.id!==opp.id&&c.id!==before.selected).sort(()=>Math.random()-.5).slice(0,14);await this.playReel([...others,opp].map(face),face(opp)).catch(()=>{})}
  const me=this.who(this.view.run);
  this.dialog(`${esc(f.name)} · Duel ${this.view.run.duels}`,`<div><div class="g-intro"><img src="${this.portrait(opp)}" alt=""><div><h3>${esc(opp.name)}</h3><p>${esc(opp.deck)}</p><small>${esc(opp.era)}${this.view.run.streak?` · your streak: ${this.view.run.streak}`:''}</small></div></div><div class="g-intro-actions"><button class="primary" data-g-start>Duel!</button></div></div>`,false);
  const start=document.querySelector('[data-g-start]');
  await new Promise(res=>start?start.addEventListener('click',res,{once:true}):res());
  this.closeDialog();
  this.onDuel({setup,table:{id:'tableone',label:`Table One · ${f.name}`},opponent:{character:opp.name,name:opp.deck,portrait:opp.portrait,char:opp.char},musicKey:`table-one:${f.id}:${opp.id}`,self:me.custom?(r=>r?{name:r.name,sprite:this.iconSrc(r.icon).replace(/^assets\//,'')}:null)(this.view.run.identity):{name:me.name,portrait:me.portrait},ui:this});
 }
 // The duel could not start: the opponent stays drawn (phase 'duel'), so Resume duel faces the same deck.
 async duelFailed(){await this.run('state');this.page='run'}
 async duelFinished(winner,lp=null,played=null){
  const before=this.view.run,best=this.stat(before.format).bestStreak||0;
  const res=await this.run('finish',{winner,lp,played});
  await this.loadPowers();
  this.page=this.view.run?.ending?'ending':'run';this.render();if(!res)return;
  const opp=this.fmt(before.format).byId.get(res.opponent)?.name||'your opponent';
  if(res.result==='win')this.dialog('Victory',`<p>You beat ${esc(opp)}. Streak: <b>${res.streak}</b>.${res.streak>best?` <span>${fillT('A new best for this format!')}</span>`:''}</p>`);
  else if(res.result==='draw')this.dialog('Tie',`<p>Your streak resets, but you keep your seat.</p>`);
  else this.dialog('Defeat',`<p>${esc(opp)} takes Table One. Your run ends with a streak of <b>${res.streak}</b>. Your records are saved.</p>`);
 }
}
