// Draft Night screens (user, 2026-11-29): the Quick Draft mode of the user's Master Duel mod. The rules are in
// draft_night.py (commands draftnight-*); this module draws the hub, the draft, the review, the run, the deck editor and
// the records. It reuses the Locals Gauntlet's screen class (cards, reel, dialogs) and its duel path in mobile.js.
import {GauntletUI,esc,portraitPath} from './gauntlet-ui.js?v=13';
const ADAPTIVE_NAME={off:'Off',light:'Light',balanced:'Balanced',strong:'Strong'};  // adaptive offers (draft_night._adapt, 2026-12-18)
import {keepNamesIn} from './i18n.js';
const TYPE_TABS=['All','Monster','Spell','Trap','Extra'];

export class DraftNightUI extends GauntletUI{
 constructor(options){super(options);this.onSpeed=e=>{this.onSpeedToggle(e);this.onRelicsToggle(e);const c=e.target.closest('[data-carry]');if(c){this.carry=c.checked;c.closest('.g-option')?.classList.toggle('on',c.checked)}this.onSettingChange(e)};this.root.addEventListener('change',this.onSpeed);this.onToggle=e=>{const d=e.target;if(d?.dataset?.dnFold)this.dnOpen[d.dataset.dnFold]=d.open};this.root.addEventListener('toggle',this.onToggle,true);this.dnOpen={};this.dnSettings={};this.prefix='draftnight';this.modeName='Draft Night';this.screen='draftnight';this.page='hub';this.cubeId=null;this.recordsCube=null}
 async open(){
  this.root.innerHTML=`<section class="loading"><h1>DRAFT NIGHT</h1><p>Shuffling the cubes…</p></section>`;
  if(!this.data){this.data=(await this.command('draftnight-static')).result;keepNamesIn(this.data)}
  if(!this.powers)await this.loadPowers();
  this.cubes=new Map(this.data.cubes.map(c=>[c.id,c]));
  for(const c of this.data.cubes){c.byId=new Map(c.opponents.map(o=>[o.id,o]));c.cardInfo=new Map(c.cards.map(x=>[x.id,x]))}
  await this.run('state');
  const r=this.view.run;this.cubeId=r?.cube||this.cubeId||this.data.cubes[0].id;
  this.page=r&&!['lost','cleared'].includes(r.phase)?this.pageFor(r):'hub';this.render();
 }
 pageFor(r){return r.phase==='relic'?'relic':r.phase==='draft'?'draft':r.phase==='review'?'review':'run'}
 cube(id=this.cubeId){return this.cubes.get(id)}
 limit(id){return this.page==='deck-edit'&&this.edit?this.edit.info.limits[String(id)]??3:3}
 portrait(o){return `assets/${portraitPath(o.portrait)}`}
 // A cube duelist's deck (user, 2026-12-03: "for draft night clicking on a character shows view/edit deck"): their
 // deck and Speed version with scores; Edit opens the shared deck editor.
 async viewDuelist(id){
  const c=this.cubes.get(this.cubeId),o=c?.byId.get(id);if(!o)return;
  const info=(await this.command('draftnight-deck-edit',{cube:c.id,duelist:id}).catch(e=>{this.dialog('Draft Night',`<p>${esc(String(e?.message||e).split('ValueError:').pop().trim())}</p>`);return null}))?.result;if(!info)return;
  const grid=deck=>[...new Set([...deck.main,...deck.extra])].map(x=>`<button data-col-read="${x}" title="${esc(this.card(x)?.name||x)}"><img loading="lazy" src="assets/cards/${x}.jpg" alt=""></button>`).join('');
  this.dialog(o.name,`<div class="g-col-detail"><div class="g-col-head"><img class="g-col-portrait" src="${this.portrait(o)}" alt=""><div><p><b>${esc(o.deck||'')}</b></p><p class="g-col-scores">Deck score <b>${info.scores.deck}</b> · Speed deck score <b>${info.scores.speed}</b>${info.edited||info.speed_edited?' · <span class="g-ok">edited</span>':''}</p><p>${info.deck.main.length} Main${info.deck.extra.length?' · '+info.deck.extra.length+' Extra':''}. Tap a card to read it.</p></div></div>
   <div class="g-deck-mode">${[['normal','Normal deck'],['speed','Speed duel deck']].map(([m,l])=>`<button data-dn-mode="${m}" class="${m==='normal'?'active':''}">${l}</button>`).join('')}</div>
   <div class="g-col-deck" data-dn-grid>${grid(info.deck)}</div><button class="g-col-edit" data-dn-edit="normal">Edit deck</button></div>`);
  const box=document.querySelector('.g-col-detail');
  box?.addEventListener('click',e=>{const r=e.target.closest('[data-col-read]');if(r)return this.inspect(+r.dataset.colRead);
   const m=e.target.closest('[data-dn-mode]');if(m){box.querySelectorAll('[data-dn-mode]').forEach(b=>b.classList.toggle('active',b===m));box.querySelector('[data-dn-grid]').innerHTML=grid(m.dataset.dnMode==='speed'?info.speed:info.deck);const ed=box.querySelector('[data-dn-edit]');ed.dataset.dnEdit=m.dataset.dnMode;ed.textContent=m.dataset.dnMode==='speed'?'Edit Speed deck':'Edit deck';return}
   const ed=e.target.closest('[data-dn-edit]');if(ed){this.closeDialog();void this.openDeckEdit({cube:c.id,duelist:id},null,ed.dataset.dnEdit,()=>{this.page='hub';this.render()})}});
 }
 // After a deck edit is saved: the cubes come again from the rules.
 async afterDeckSave(){this.data=(await this.command('draftnight-static')).result;keepNamesIn(this.data);this.cubes=new Map(this.data.cubes.map(c=>[c.id,c]));for(const c of this.data.cubes){c.byId=new Map(c.opponents.map(o=>[o.id,o]));c.cardInfo=new Map(c.cards.map(x=>[x.id,x]))}}
 stat(id){return this.view.stats?.[id]||{}}
 live(r){return r&&!['lost','cleared'].includes(r.phase)}

 render(){
  const r=this.view?.run;
  if(this.page==='deck-edit'&&this.edit)return this.renderDeckEdit();
  if(this.page==='ending'&&r?.ending)return this.renderEnding(r.ending);
  if(this.page==='records')return this.renderRecords();
  if(this.page==='relic'&&r?.phase==='relic')return this.renderRelicRound();
  if(this.page==='draft'&&r?.phase==='draft')return this.renderDraft();
  if(this.page==='review'&&r?.phase==='review')return this.renderReview();
  if(this.page==='deck'&&r?.phase==='ready')return this.renderDeck();
  if(this.page==='run'&&r)return this.renderRun();
  this.page='hub';return this.renderHub();
 }
 cubeTabs(active,action){return `<nav class="g-tabs t1-formats">${this.data.cubes.map(c=>`<button data-g="${action}" data-id="${c.id}" class="${c.id===active?'active':''}">${esc(c.name)}</button>`).join('')}</nav>`}

 renderHub(){
  const r=this.view.run,c=this.cube(),st=this.stat(c.id),live=this.live(r);
  const phase=r&&({draft:`Drafting · round ${r.round}`,review:'Draft complete · build your deck',ready:`${r.beaten.length} beaten · ${r.left} left`,duel:'Duel in progress',lost:`Ended with ${r.beaten.length} beaten`,cleared:`Cleared: all ${r.beaten.length} beaten`})[r.phase];
  const runPanel=r?`<div class="panel t1-current"><img src="assets/cards/42664989.jpg" alt=""><div><small>${live?'Current draft':'Last draft'}</small><h3>${esc(this.cube(r.cube).name)}</h3><p>${esc(phase)}</p></div>${live?`<button class="primary" data-g="continue">${r.phase==='duel'?'Resume duel':'Continue'}</button>`:r.ending?'<button data-g="ending">Run summary</button>':''}</div>`:'';
  const extra=c.extraRounds*this.dnSet(c).keep,mainCards=c.cards.filter(x=>!x.extra).length;
  this.root.innerHTML=this.shell('Draft Night',`<button data-g="records">Records</button><button data-g="exit">Back</button>`,`
   <div class="g-hub">
    <p class="g-lead">Open a cube and draft: every round shows ${this.dnSet(c).offer} cards, you keep ${this.dnSet(c).keep}. After ${this.dnSet(c).rounds*this.dnSet(c).keep} Main Deck picks come the Extra Deck rounds. Build a deck from your picks, then duel the cube's duelists one by one. Every win counts; one loss ends the draft. Settings change the copies, the banlist, the cards per round and the rounds.</p>
    ${runPanel}
    ${this.cubeTabs(c.id,'cube')}
    <div class="g-stats"><div><small>Best streak</small><strong>${st.bestStreak||0}</strong></div><div><small>Drafts</small><strong>${st.drafts||0}</strong></div><div><small>Clears</small><strong>${st.clears||0}</strong></div><div><small>Duelists</small><strong>${c.opponents.length}</strong></div><div><small>Cards</small><strong>${mainCards}${extra?' + '+(c.cards.length-mainCards):''}</strong></div></div>
    <details class="dn-fold" data-dn-fold="opp" ${this.dnOpen.opp?'open':''}><summary>Duelists <small>${c.opponents.length} · tap one to view or edit the deck</small></summary><div class="dn-faces">${c.opponents.map(o=>`<button class="dn-face" data-g="dn-view" data-id="${esc(o.id)}" title="${esc(o.name)} · view or edit the deck"><img loading="lazy" src="${this.portrait(o)}" alt=""></button>`).join('')}</div></details>
    <details class="dn-fold" data-dn-fold="settings" ${this.dnOpen.settings?'open':''}><summary>Settings <small>${esc(this.settingsSummary(c))}</small></summary>
    ${this.settingsMarkup(c)}
    <p class="g-meta">${c.extraRounds?`${c.extraRounds} Extra Deck rounds (up to ${c.extraRounds*this.dnSet(c).keep} cards)`:'No Extra Deck rounds'}</p>
    ${c.rush?'<p class="g-meta"><b>Rush Duel rules:</b> three Monster and Spell & Trap zones, draw until you hold five, any number of Normal Summons, one Legend Monster, Spell and Trap per deck.</p>':''}<label class="g-option dn-speed${this.speed?' on':''}"${c.rush?' style="display:none"':''}><input type="checkbox" data-speed ${this.speed?'checked':''}><span><strong>Speed duel</strong><small>4000 LP, three Monster and Spell & Trap zones, decks from 20 cards. Every duelist plays a 20-card deck made only of their own cards.</small></span></label>
    <label class="g-option dn-speed${this.carry?' on':''}"><input type="checkbox" data-carry ${this.carry?'checked':''}><span><strong>LP carry over</strong><small>The LP you have left after a win start your next duel. A loss or a draw starts the next duel at full LP.</small></span></label>
    <label class="g-option dn-speed${this.relics?' on':''}"><input type="checkbox" data-relics ${this.relics?'checked':''}><span><strong>With relics</strong><small>The first round is a relic draft: three relics, keep one. Every duelist of the cube plays their own relic too.</small></span></label>
    ${this.duelSpeedOption()}
    </details>
    <div class="g-actions dn-float"><button class="${live?'':'primary'}" data-g="new">${esc(this.newLabel(c))}</button></div>
   </div>`);
 }

 // ---- Drafting: five cards, keep three ----
 renderDraft(){
  const r=this.view.run,c=this.cube(r.cube),n=this.picked.size,extra=r.offer_extra;
  const progress=extra?`Extra Deck · ${r.extra.length} / ${c.extraRounds*(r.keep||3)}`:`Main Deck · ${r.main.length} / ${r.main_target||c.mainTarget}`;
  this.root.innerHTML=this.shell(`${esc(c.name)} · Round ${r.round}${r.rounds?` / ${r.rounds}`:''}`,`<button data-g="hub">Back</button>`,`
   <p class="g-deck-head g-deck-sticky"><b>${progress}</b> <span class="muted">Tap ${this.keepN()===1?'one card':`${this.keepN()} cards`} to keep · hold to read</span></p>
   <div class="dn-offer">${r.offer.map(id=>this.cardTile(id,{attr:`data-g="pick" data-index="${id}"`,selected:this.picked.has(id),badge:this.copiesBadge(id)})).join('')}</div>
   ${this.picksMarkup(r)}
   <div class="g-actions dn-float">${extra?'<button data-g="skip">Skip Extra Deck</button>':''}<button class="primary" data-g="keep" ${n===this.keepN()?'':'disabled'}>Keep ${n} / ${this.keepN()}</button></div>`,'dn-draft-page');
 }
 keepN(){const r=this.view?.run;return Math.min(r?.keep||this.data.rules.keep,r?.offer?.length||99)}
 settingsSummary(c){const st=this.dnSet(c),d=this.dnDefaults(c);if(!this.dnChanged(c,st))return `Default · ${st.copies==='single'?'Singleton':'Multi'}${st.banlist?' · banlist':''} · ${st.offer} shown, ${st.keep} kept · ${st.rounds} rounds`;return [st.copies==='single'?'Singleton':'Multi',!st.repeat&&'no reappearing',st.banlist&&'banlist',`${st.offer} shown, ${st.keep} kept`,`${st.rounds} rounds`,st.archetype&&`archetype +${st.archetype}%`,st.adaptive!=='balanced'&&`adaptive: ${ADAPTIVE_NAME[st.adaptive]}`].filter(Boolean).join(' · ')}
 copiesBadge(id){const r=this.view.run,have=[...r.main,...r.extra].filter(x=>x===id).length;return have?`<b class="g-owned">have ${have}</b>`:''}
 picksMarkup(r){const part=(title,ids)=>ids.length?`<h3 class="g-sub">${title} <small>${ids.length}</small></h3><div class="g-mini">${this.sorted([...new Set(ids)]).map(id=>this.cardTile(id,{count:ids.filter(x=>x===id).length})).join('')}</div>`:'';return part('Your Main Deck picks',r.main)+part('Your Extra Deck picks',r.extra)}
 sorted(ids){const k={Monster:0,Spell:1,Trap:2,Extra:3};return [...ids].sort((a,b)=>k[this.kind(a)]-k[this.kind(b)]||String(this.card(a)?.name).localeCompare(String(this.card(b)?.name)))}

 renderReview(){
  const r=this.view.run,c=this.cube(r.cube);
  this.root.innerHTML=this.shell(`${esc(c.name)} · Draft complete`,`<button data-g="hub">Back</button>`,`<p class="g-lead">You drafted ${r.main.length} Main Deck cards${r.extra.length?` and ${r.extra.length} Extra Deck cards`:''}. Your deck starts with all of them; trim it to ${r.min_main||40}–${r.deck_max||r.main_target||c.mainTarget} Main Deck cards whenever you like between duels.</p>${this.picksMarkup(r)}<div class="g-actions dn-float"><button class="primary" data-g="confirm">Build my deck</button></div>`,'dn-draft-page');
 }

 // ---- The run ----
 renderRun(){
  const r=this.view.run,c=this.cube(r.cube),opp=r.phase==='duel'&&r.opponent?c.byId.get(r.opponent):null,d=r.deck||{main:[],extra:[]},ok=!r.problems?.length,best=this.stat(r.cube).bestStreak||0;
  const action=r.phase==='lost'?`<p class="g-problem">This draft is over.</p>${r.ending?'<button class="g-duel" data-g="ending">Run summary</button>':''}<button class="primary g-duel" data-g="new">New ${esc(c.name)} draft</button>`:
   r.phase==='cleared'?`<p class="g-ok">You beat every duelist of ${esc(c.name)}!</p><button class="primary g-duel" data-g="new">New ${esc(c.name)} draft</button>`:
   opp?`<div class="g-opponent"><img src="${this.portrait(opp)}" alt=""><div><strong>${esc(opp.name)}</strong><small>${esc(opp.deck)}</small>${r.relics?this.relicLine(c.relics?.[opp.id]):''}</div></div><button class="primary g-duel" data-g="duel">Resume duel</button>`:
   `${ok?'':`<p class="g-problem">${esc(r.problems[0])}</p>`}<button class="primary g-duel" data-g="duel" ${ok?'':'disabled'}>Next duel</button>`;
  const speedChip=(r.speed||r.carry?`<p class="g-chips">${r.speed?'<span>Speed duel</span>':''}${r.carry?`<span>LP ${Number(r.lp).toLocaleString()} / ${Number(r.full_lp).toLocaleString()}</span>`:''}</p>`:'')+this.relicLine(r.relic,'Your relic');
  this.root.innerHTML=this.shell(`Draft Night · ${esc(c.name)}`,`${r.phase==='ready'?'<button data-g="deck">Edit deck</button>':'<button data-g="view-deck">View deck</button>'}${this.favButton()}${r.phase==='ready'?'<button data-g="abandon" title="End draft" aria-label="End draft">⚑<span class="g-lbl"> End draft</span></button>':''}<button data-g="hub">Back</button>`,`
   <div class="g-hub">
    <div class="panel t1-current t1-seat"><img src="assets/cards/42664989.jpg" alt=""><div><small>Your draft</small><h3>${esc(c.name)}</h3><p class="g-deck-line">Deck: ${d.main.length} Main${d.extra.length?' · '+d.extra.length+' Extra':''} · Picks: ${r.main.length}${r.extra.length?' + '+r.extra.length:''}</p></div><div class="t1-streak"><small>Beaten</small><strong>${r.beaten.length}</strong><small>Best ${Math.max(best,r.beaten.length)}</small></div></div>
    <div class="g-stats"><div><small>Duelists left</small><strong>${r.left}</strong></div><div><small>Duels</small><strong>${r.duels}</strong></div></div>
    ${speedChip}
    <div class="panel t1-next g-float-panel">${action}</div>
    ${r.beaten.length?`<h3 class="g-sub">Beaten</h3><div class="dn-faces dn-beaten">${r.beaten.map(id=>{const o=c.byId.get(id);return `<img src="${this.portrait(o)}" alt="" title="${esc(o.name)}">`}).join('')}</div>`:''}
   </div>`);
 }
 viewDeck(){const r=this.view.run,d=r.deck||{main:r.main,extra:r.extra};const part=(title,ids)=>ids.length?`<h3 class="g-sub">${title} (${ids.length})</h3><div class="g-mini">${this.sorted([...new Set(ids)]).map(id=>this.cardTile(id,{count:ids.filter(x=>x===id).length})).join('')}</div>`:'';this.dialog('Your deck',`<div class="t1-deck-view">${part('Main Deck',d.main)}${part('Extra Deck',d.extra)}</div>`)}

 // ---- Deck editor: the deck is a selection of your drafted cards ----
 renderDeck(){
  const r=this.view.run,c=this.cube(r.cube),deck=this.deck??={main:[...r.deck.main],extra:[...r.deck.extra]},all=[...deck.main,...deck.extra];
  const owned=new Map();for(const id of [...r.main,...r.extra])owned.set(id,(owned.get(id)||0)+1);
  const used=id=>all.filter(x=>x===id).length,tab=this.deckTab,show=id=>tab==='All'||this.kind(id)===tab;
  const problems=this.deckProblems(deck);
  this.root.innerHTML=this.shell(`${esc(c.name)} deck`,`<button data-g="deck-all">Use all picks</button><button class="primary" data-g="deck-save">Save</button><button data-g="deck-cancel">Cancel</button>`,`
   <p class="g-deck-head g-deck-sticky"><span class="g-nw"><b>${deck.main.length}</b> / ${r.min_main||40}–${r.main_target||c.mainTarget} Main</span> · <span class="g-nw"><b>${deck.extra.length}</b> Extra</span> ${problems.length?`<span class="g-problem">${esc(problems[0])}</span>`:'<span class="g-ok">Ready</span>'}</p>
   <nav class="g-tabs">${TYPE_TABS.map(x=>`<button data-g="deck-tab" data-tab="${x}" class="${x===tab?'active':''}">${x}</button>`).join('')}</nav>
   <h3 class="g-sub">Deck <small>tap to take out</small></h3><div class="g-grid">${this.sortIds([...new Set(all)].filter(show)).map(id=>this.cardTile(id,{attr:'data-g="deck-remove"',count:used(id)})).join('')||'<p class="muted">Empty.</p>'}</div>
   ${this.filterBar([...owned.keys()])}
   <h3 class="g-sub">Picks not in the deck <small>tap to add · hold to read</small></h3><div class="g-grid">${this.applyFilters([...owned.keys()].filter(id=>show(id)&&owned.get(id)>used(id))).map(id=>this.cardTile(id,{attr:'data-g="deck-add"',count:`${owned.get(id)-used(id)}`})).join('')||'<p class="muted">Every pick is in your deck.</p>'}</div>`,'g-deck-page');
 }
 deckProblems(deck){const c=this.cube(this.view.run.cube),min=this.view.run.min_main||40,out=[];const max=this.view.run.main_target||c.mainTarget;if(deck.main.length<min||deck.main.length>max)out.push(`Main Deck needs ${min}–${max} cards (${deck.main.length} now).`);return out}
 deckAdd(id){const d=this.deck,r=this.view.run,part=this.isExtra(id)?'extra':'main',have=r[part].filter(x=>x===id).length;if(d[part].filter(x=>x===id).length>=Math.min(3,have))return;if(part==='main'&&d.main.length>=this.cube(r.cube).mainTarget)return this.toast(`The Main Deck holds up to ${this.cube(r.cube).mainTarget} cards.`);d[part].push(id);this.renderDeck()}
 deckRemove(id){const d=this.deck,part=d.main.includes(id)?d.main:d.extra,i=part.lastIndexOf(id);if(i>=0)part.splice(i,1);this.renderDeck()}

 // ---- Records: your results against every duelist of a cube ----
 renderRecords(){
  const id=this.recordsCube||this.cubeId,c=this.cube(id),st=this.stat(id),recs=st.duelists||{};
  const rows=c.opponents.map(o=>({o,...(recs[o.id]||{})})).sort((a,b)=>((b.wins||0)+(b.losses||0)+(b.draws||0)>0)-((a.wins||0)+(a.losses||0)+(a.draws||0)>0)||(b.wins||0)-(a.wins||0)||(a.losses||0)-(b.losses||0)||a.o.name.localeCompare(b.o.name));
  this.root.innerHTML=this.shell('Draft Night records',`<button data-g="hub">Back</button>`,`
   ${this.cubeTabs(id,'records-cube')}
   <div class="g-stats"><div><small>Best streak</small><strong>${st.bestStreak||0}</strong></div><div><small>Drafts</small><strong>${st.drafts||0}</strong></div><div><small>Clears</small><strong>${st.clears||0}</strong></div></div>
   <table class="t1-records"><thead><tr><th scope="col">Duelist</th><th scope="col">W</th><th scope="col">L</th><th scope="col">D</th></tr></thead><tbody>${rows.map(x=>`<tr><th scope="row"><img loading="lazy" src="${this.portrait(x.o)}" alt=""><span><b>${esc(x.o.name)}</b><small>${esc(x.o.deck)}</small></span></th><td>${x.wins||0}</td><td>${x.losses||0}</td><td>${x.draws||0}</td></tr>`).join('')}</tbody></table>`);
 }

 destroy(){super.destroy();this.root.removeEventListener('change',this.onSpeed);this.root.removeEventListener('toggle',this.onToggle,true)}
 // ---- Draft settings (user, 2026-12-09: "restructure draft night, make it customizable"). The rules are in
 // draft_night.py (clean_settings, rounds_range); this mirrors them for the hub. The defaults are the draft as it was. ----
 dnDefaults(c,speed=!!this.speed&&!c.rush){const keep=this.data.rules.keep;return {copies:c.defaultCopies||'multi',repeat:true,banlist:!!c.banlist,offer:this.data.rules.offer,keep,rounds:Math.ceil((speed?(this.data.speedMain||24):c.mainTarget)/keep),archetype:0,adaptive:'balanced'}}
 dnSet(c=this.cube()){const speed=!!this.speed&&!c.rush,d=this.dnDefaults(c,speed),own=this.dnSettings[c.id]||{},st={...d,...own};st.keep=Math.min(st.keep,st.offer);if(!own.roundsSet)st.rounds=Math.ceil((speed?(this.data.speedMain||24):c.mainTarget)/st.keep);const [lo,hi]=this.dnRange(c,st,speed);st.min=lo;st.max=hi;st.rounds=Math.max(lo,Math.min(hi,st.rounds));return st}
 dnLimit(c,st,id){let n=st.copies==='single'?1:3;if(st.banlist)n=Math.min(n,c.banlist?.limits?.[String(id)]??3);return n}
 dnRange(c,st,speed){const bad=new Set(speed?this.data.speedUnplayable||[]:[]),main=c.cards.filter(x=>!x.extra&&!bad.has(x.id)&&this.dnLimit(c,st,x.id)>0);const lo=Math.ceil((speed?20:this.data.rules.minMain)/st.keep);let hi=st.repeat?Math.floor(main.reduce((t,x)=>t+this.dnLimit(c,st,x.id),0)/st.keep):Math.floor(main.length/st.offer);hi=Math.max(0,Math.min(hi-1,Math.ceil(90/st.keep)));return [lo,hi]}
 dnChanged(c,st){const d=this.dnDefaults(c);return ['copies','repeat','banlist','offer','keep','archetype','adaptive'].some(k=>st[k]!==d[k])||!!this.dnSettings[c.id]?.roundsSet}
 settingsMarkup(c){
  const st=this.dnSet(c),bl=c.banlist,on=(k,label,text,attr='')=>`<label class="g-option dn-speed${st[k]?' on':''}"><input type="checkbox" data-dns="${k}" ${st[k]?'checked':''} ${attr}><span><strong>${label}</strong><small>${text}</small></span></label>`;
  const num=(k,label,min,max,step=1,unit='')=>`<label class="dn-num"><span>${label}</span><input type="number" data-dns="${k}" min="${min}" max="${max}" step="${step}" value="${st[k]}" inputmode="numeric">${unit?`<i>${unit}</i>`:''}</label>`;
  const bad=st.max<st.min,picks=st.rounds*st.keep;
  return `<div class="dn-seg" role="group" aria-label="Copies">${[['single','Singleton','each card once'],['multi','Multi','up to 3 of a card']].map(([k,l,t])=>`<button data-g="dns-copies" data-v="${k}" class="${st.copies===k?'active':''}"><b>${l}</b><small>${t}</small></button>`).join('')}</div>
   ${on('repeat','Cards reappear','A card already offered can be offered again, picked or not, until its copies are drafted. Off: every card is offered at most once.')}
   ${on('banlist',`Banlist${bl?.name?` · ${esc(bl.name)}`:''}`,bl?.name?`Cards are drafted only up to their limit on the ${esc(bl.name)} list (${Object.values(bl.limits||{}).filter(n=>n===0).length} Forbidden, ${Object.values(bl.limits||{}).filter(n=>n===1).length} Limited, ${Object.values(bl.limits||{}).filter(n=>n===2).length} Semi-Limited in this cube).`:'This cube has no banlist.','')}
   <div class="dn-nums">${num('offer','Cards shown',2,10)}${num('keep','Cards kept',1,st.offer)}${num('rounds','Main Deck rounds',st.min,Math.max(st.min,st.max))}${num('archetype','Archetype bonus',0,300,25,'%')}</div>
   <p class="g-meta">${bad?'<b class="g-problem">Too few cards for these settings: allow more copies, reappearing cards or fewer cards shown.</b>':`${st.rounds} rounds × ${st.keep} = ${picks} Main Deck picks (rounds ${st.min}–${st.max} possible) · deck ${this.speed&&!c.rush?20:this.data.rules.minMain}–${this.speed&&!c.rush?picks:Math.min(60,picks)} cards.`} Archetype bonus: cards of an archetype you already picked are offered ${st.archetype}% more often. Offers always group cards of similar strength.</p>
   <div class="g-setting"><div><strong>Adaptive offers</strong><small>An offered card that does not fit your picks so far may give way to one that does, of the same kind and similar strength: named in your cards' texts, of their archetypes, related to them, a card you picked or of their main Type.</small></div><div class="g-seg">${[['off','Off'],['light','Light'],['balanced','Balanced'],['strong','Strong']].map(([v,l])=>`<button class="${st.adaptive===v?'on':''}" data-g="dns-adaptive" data-v="${v}">${l}</button>`).join('')}</div></div>
   ${this.dnChanged(c,st)?'<button data-g="dns-reset">Reset to the defaults</button>':''}`;
 }
 onSettingChange(e){const el=e.target.closest('[data-dns]');if(!el)return;const c=this.cube(),own=this.dnSettings[c.id]||={};const k=el.dataset.dns;
  if(el.type==='checkbox')own[k]=el.checked;else{const v=Math.round(Number(el.value));if(!Number.isFinite(v))return;own[k]=v;if(k==='rounds')own.roundsSet=true;if(k==='offer'&&own.keep>v)own.keep=v}
  this.hubKeepScroll()}
 // Re-render the hub where it was (user, 2026-12-09: a tap in the settings jumped to the top of the page).
 hubKeepScroll(){const at=[...this.root.querySelectorAll('*')].filter(e=>e.scrollTop>0).map(e=>[e.tagName+'.'+[...e.classList].join('.'),e.scrollTop]),win=window.scrollY;
  this.renderHub();for(const [sel,top] of at){const el=this.root.querySelector(sel.replace(/\.$/,''));if(el)el.scrollTop=top}if(win)window.scrollTo(0,win)}
 // The hub's speed duel toggle (2026-11-29).
 onSpeedToggle(e){const el=e.target.closest('[data-speed]');if(!el)return;this.speed=el.checked;el.closest('.g-option')?.classList.toggle('on',el.checked);const b=this.root.querySelector('[data-g="new"]');if(b)b.textContent=this.newLabel(this.cube())}
 newLabel(c){const x=[this.speed&&!c.rush&&'speed duel',this.relics&&'relics'].filter(Boolean);return `New ${c.name} draft${x.length?` (${x.join(', ')})`:''}`}
 onRelicsToggle(e){const el=e.target.closest('[data-relics]');if(!el)return;this.relics=el.checked;el.closest('.g-option')?.classList.toggle('on',el.checked);const b=this.root.querySelector('[data-g="new"]');if(b)b.textContent=this.newLabel(this.cube())}
 // The relic round (2026-11-29): three relics, keep one; then the card rounds start.
 renderRelicRound(){const r=this.view.run,c=this.cube(r.cube);
  this.root.innerHTML=this.shell(`${esc(c.name)} · Relic round`,`<button data-g="hub">Back</button>`,`<p class="g-lead">Choose the relic you play in every duel of this draft. Every duelist of the cube plays their own relic too.</p><div class="g-relics">${r.relic_offer.map(k=>`<button class="g-relic" data-g="dn-relic" data-key="${esc(k)}"><img src="${this.relicArt(k)}" alt=""><span><strong>${esc(this.relicName(k))}</strong><small>${esc(this.relicText(k))}</small></span></button>`).join('')}</div>`,'g-relics-page')}
 async click(e){
  const el=e.target.closest('[data-g]');if(!el||el.disabled)return;
  if(this.held){this.held=false;return}
  const a=el.dataset.g,r=this.view?.run;
  if(a==='exit'){this.destroy();this.onExit();return}
  if(this.shared(a))return;
  if(a.startsWith('de-')){await this.deckEditAction(a,el);return}
  if(a==='dn-view'){await this.viewDuelist(el.dataset.id);return}
  if(a==='hub'){this.picked=new Set();this.page='hub';this.render();return}
  if(a==='cube'){this.cubeId=el.dataset.id;this.renderHub();return}
  if(a==='records'){this.recordsCube=this.cubeId;this.page='records';this.render();return}
  if(a==='records-cube'){this.recordsCube=el.dataset.id;this.renderRecords();return}
  if(a==='continue'){this.page=this.pageFor(r);this.render();return}
  if(a==='new'){
   if(r?.phase==='duel')return this.dialog(this.modeName,'<p>Finish your pending duel first.</p>');
   if(this.page==='run'&&r)this.cubeId=r.cube;
   if(this.live(r)&&!await askConfirm('Start a new draft? The current one ends.'))return;
   const st=this.dnSet(),own=this.dnSettings[this.cubeId]||{};if(st.max<st.min)return this.toast('Too few cards for these settings.');
   const settings={copies:st.copies,repeat:st.repeat,banlist:st.banlist,offer:st.offer,keep:st.keep,archetype:st.archetype,adaptive:st.adaptive,...(own.roundsSet?{rounds:st.rounds}:{})};
   await this.run('new',{cube:this.cubeId,speed:!!this.speed&&!this.cube().rush,relics:!!this.relics,carry:!!this.carry,settings});if(['draft','relic'].includes(this.view.run?.phase)){this.picked=new Set();this.page=this.pageFor(this.view.run);this.render()}return}
  if(a==='dns-adaptive'){(this.dnSettings[this.cubeId]||={}).adaptive=el.dataset.v;this.hubKeepScroll();return}
  if(a==='dns-copies'){(this.dnSettings[this.cubeId]||={}).copies=el.dataset.v;this.hubKeepScroll();return}
  if(a==='dns-reset'){delete this.dnSettings[this.cubeId];this.hubKeepScroll();return}
  if(a==='dn-relic'){await this.run('relic',el.dataset.key);this.page=this.pageFor(this.view.run);this.render();return}
  if(a==='pick'){const id=+el.dataset.index,k=this.keepN();if(this.picked.has(id))this.picked.delete(id);else if(this.picked.size<k)this.picked.add(id);else return this.toast(`Keep exactly ${k}. Tap a chosen card to put it back.`);this.renderDraft();return}
  if(a==='keep'){const cards=[...this.picked];this.picked=new Set();await this.run('pick',cards);this.page=this.pageFor(this.view.run);this.render();return}
  if(a==='skip'){if(!await askConfirm('Skip the remaining Extra Deck rounds?'))return;this.picked=new Set();await this.run('skip');this.page=this.pageFor(this.view.run);this.render();return}
  if(a==='confirm'){await this.run('confirm');this.page='run';this.render();return}
  if(a==='ending'){this.page='ending';this.render();return}
  if(a==='abandon'){if(!await askConfirm('End this draft? Your records stay.'))return;await this.run('abandon');this.page=this.view.run?.ending?'ending':'hub';this.render();return}
  if(a==='view-deck'){this.viewDeck();return}
  if(a==='deck'){this.deck=null;this.deckTab='All';this.page='deck';this.render();return}
  if(a==='deck-tab'){this.deckTab=el.dataset.tab;this.renderDeck();return}
  if(a==='filters-clear'){this.filterState={...this.filters(),q:'',attr:'',race:'',level:'',min:''};this.render();return}
  if(a==='deck-add'){this.deckAdd(+el.dataset.card);return}
  if(a==='deck-remove'){this.deckRemove(+el.dataset.card);return}
  if(a==='deck-all'){this.deck={main:[...r.main],extra:[...r.extra]};this.renderDeck();return}
  if(a==='deck-cancel'){this.deck=null;this.page='run';this.render();return}
  if(a==='deck-save'){const d=this.deck;await this.run('deck',d);if(JSON.stringify(this.view.run.deck)===JSON.stringify({main:d.main,extra:d.extra})){this.deck=null;this.page='run';this.render();this.toast('Deck saved.')}return}
  if(a==='duel'){await this.startDuel();return}
 }

 // Draws the next duelist (the rules pick one not yet beaten; the reel only shows it), introduces them, starts the duel.
 async startDuel(){
  const before=this.view.run,c=this.cube(before.cube);
  const setup=await this.run('begin');if(!setup)return;
  const opp=c.byId.get(setup.opponent),face=o=>({portrait:o.portrait,character:o.name,name:o.deck,concept:''});
  if(before.phase!=='duel'){const left=c.opponents.filter(o=>o.id!==opp.id&&!before.beaten.includes(o.id)).sort(()=>Math.random()-.5).slice(0,14);await this.playReel([...left,opp].map(face),face(opp)).catch(()=>{})}
  this.dialog(`${esc(c.name)} · Duel ${this.view.run.duels}`,`<div><div class="g-intro"><img src="${this.portrait(opp)}" alt=""><div><h3>${esc(opp.name)}</h3><p>${esc(opp.deck)}</p><div class="g-mini dn-signature">${opp.signature.map(id=>this.cardTile(id)).join('')}</div><small>${this.view.run.beaten.length?`Beaten so far: ${this.view.run.beaten.length}`:'Your first duel with this draft'}</small></div></div><div class="g-intro-actions"><button class="primary" data-g-start>Duel!</button></div></div>`,false);
  const start=document.querySelector('[data-g-start]');
  await new Promise(res=>start?start.addEventListener('click',res,{once:true}):res());
  this.closeDialog();
  this.onDuel({setup,table:{id:'draftnight',label:`Draft Night · ${c.name}`},opponent:{character:opp.name,name:opp.deck,portrait:opp.portrait,char:opp.char},musicKey:`draft-night:${c.id}:${opp.id}`,self:(r=>r?{name:r.name,sprite:this.iconSrc(r.icon).replace(/^assets\//,'')}:null)(this.view.run.identity),ui:this});
 }
 // The duel could not start: the duelist stays drawn (phase 'duel'), so Resume duel faces them again.
 async duelFailed(){await this.run('state');this.page='run'}
 async duelFinished(winner,lp=null,played=null){
  const before=this.view.run,best=this.stat(before.cube).bestStreak||0;
  const res=await this.run('finish',{winner,lp,played});
  await this.loadPowers();
  this.page=this.view.run?.ending?'ending':'run';this.render();if(!res)return;
  const opp=this.cube(before.cube).byId.get(res.opponent)?.name||'your opponent';
  if(res.result==='cleared')this.dialog('Cube cleared!',`<p>You beat ${esc(opp)} and with them every duelist of ${esc(this.cube(before.cube).name)}: ${res.streak} in a row.</p>`);
  else if(res.result==='win')this.dialog('Victory',`<p>You beat ${esc(opp)}. Duelists beaten with this draft: <b>${res.streak}</b>.${res.streak>best?' A new best for this cube!':''}</p>`);
  else if(res.result==='draw')this.dialog('Tie',`<p>Nothing changes: your deck and the duelists left stay as they are.</p>`);
  else this.dialog('Defeat',`<p>${esc(opp)} ends your draft after <b>${res.streak}</b> wins. Your records are saved.</p>`);
 }
}
