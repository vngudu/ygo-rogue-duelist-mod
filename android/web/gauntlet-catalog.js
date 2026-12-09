// Locals Gauntlet product catalogue (user, 2026-12-06: "In the start screen of gauntlet, when you tap on best table it
// will open the catalogue of tables products. It shows the main release/breakdown info, banner and real products art.
// Also there will be an edit button to edit the contents' cards, their rarities, focus pools, pull chances by rarity
// or distribution, e.g. card 8 is rare or higher. And to reset to original").
// The rules and the saved edits are in gauntlet.py (gauntlet-product, -product-save, -product-reset); this module adds
// the catalogue's pages to GauntletUI: the list of every table's product, a product's page and its editor.
// Product art: assets/personal/products/<product slug>.jpg (tools/fetch_product_art.py), shown when the file exists.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const RANK={common:0,shortPrint:1,superShortPrint:2,rare:3,super:4,ultra:5,secret:6};
const ORDER=Object.keys(RANK);
const NAME={common:'Common',shortPrint:'Short Print',superShortPrint:'Super Short Print',rare:'Rare',super:'Super Rare',ultra:'Ultra Rare',secret:'Secret Rare'};
const SHORT={common:'C',shortPrint:'SP',superShortPrint:'SSP',rare:'R',super:'SR',ultra:'UR',secret:'ScR'};
const TYPE={coreBooster:'Core booster',elite:'Elite',structureDeck:'Structure deck',starterDeck:'Starter deck',tournamentPack:'Tournament pack',promo:'Side product'};
const KINDS=[['all','All'],['booster','Boosters'],['side','Side products']];
const SEARCH_MAX=24;
export const productSlug=t=>String(t?.product||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const clone=x=>JSON.parse(JSON.stringify(x));
const pct=v=>v>=10?Math.round(v):v>=1?v.toFixed(1):v.toFixed(2);

// Each slot's chance of each rarity in percent, averaged over the focus pools (gauntlet.py slot_odds; no copy limits).
export function slotOdds(p){
 const shared=p.cards.filter(c=>c.shared);
 return p.layout.map(spec=>{
  const tot={},fs=spec.src==='focus'?p.focus:[null],ok=c=>RANK[c.r||'common']>=RANK[spec.min||'common'];
  for(const f of fs){
   const src=f?shared.filter(c=>(c.s||[]).includes(f.sheet)):shared,pool=src.filter(ok),fb=shared.filter(ok);let dist=null;
   if(spec.odds){const present=new Set([...pool,...fb].map(c=>c.r||'common')),w=Object.entries(spec.odds).filter(([k,v])=>present.has(k)&&+v>0),sum=w.reduce((a,[,v])=>a+ +v,0);if(sum)dist=Object.fromEntries(w.map(([k,v])=>[k,+v/sum]))}
   if(!dist){const el=pool.length?pool:fb;dist={};for(const c of el)dist[c.r||'common']=(dist[c.r||'common']||0)+1/el.length}
   for(const [k,v] of Object.entries(dist))tot[k]=(tot[k]||0)+v/fs.length;
  }
  return Object.fromEntries(Object.entries(tot).sort((a,b)=>RANK[a[0]]-RANK[b[0]]).map(([k,v])=>[k,v*100]));
 });
}

const methods={
 // ---- The list of every table's product ----
 openCatalog(){this.page='catalog';this.catKind??='all';this.catQuery??='';this.catScrollBest=true;this.render()},
 tableProduct(t){const r=t.reward||{};return r.choice&&this.data.boosters[r.choice]?{pack:this.data.boosters[r.choice].pack}:r.pool?{side:r.pool}:null},
 renderCatalog(){
  const a=this.view.archive,best=a.best?.[1],q=this.catQuery.trim().toLowerCase(),kind=this.catKind;
  const rows=this.data.tables.filter(t=>{const k=['coreBooster','elite'].includes(t.type)?'booster':'side';return (kind==='all'||kind===k)&&(!q||`${t.label} ${t.product} ${t.set||''} ${t.date||''}`.toLowerCase().includes(q))});
  const body=`<p class="g-lead">Every table's product, in release order: tap one for its release, contents and pull chances. Boosters and side products can be edited.</p>
   <div class="g-filters"><input type="search" data-cat-q placeholder="Search products, sets, years" value="${esc(this.catQuery)}" aria-label="Search products"></div>
   <div class="g-col-show">${KINDS.map(([k,l])=>`<button data-g="cat-kind" data-kind="${k}" class="${k===kind?'active':''}">${l}</button>`).join('')}</div>
   <p class="g-col-count">${rows.length} products${best?` · your best table: <b>${esc(best)}</b>`:''}</p>
   <div class="g-cat-list">${rows.map(t=>`<button class="g-cat-row${t.label===best?' g-cat-best':''}" data-g="cat-open" data-id="${esc(t.id)}">${this.banner(t,'g-cat-thumb')}<span class="g-cat-text"><small>${esc(t.label)} · ${esc(TYPE[t.type]||t.type)}${t.set?` · ${esc(t.set)}`:''}</small><strong>${esc(t.product)}</strong><em>${esc(t.date||'')}</em></span></button>`).join('')||'<p class="muted">No products.</p>'}</div>`;
  this.root.innerHTML=this.shell('Product catalogue','<button data-g="hub">Back</button>',body,'g-catalog-page');
  const input=this.root.querySelector('[data-cat-q]');input?.addEventListener('input',()=>{this.catQuery=input.value;const pos=input.selectionStart;this.renderCatalog();const n=this.root.querySelector('[data-cat-q]');n.focus();try{n.setSelectionRange(pos,pos)}catch{}});
  if(this.catScrollBest){this.catScrollBest=false;this.root.querySelector('.g-cat-best')?.scrollIntoView({block:'center'})}
 },
 banner(t,cls){return t.art||this.data.banners?.[t.id]?`<img class="${cls}" loading="lazy" decoding="async" src="${esc(this.data.banners?.[t.id]||`assets/gauntlet/banners/${t.id}.jpg`)}" alt="">`:`<span class="${cls} g-cat-noart"></span>`},
 productArt(t){return `<img class="g-prod-art" src="assets/personal/products/${productSlug(t)}.jpg" alt="">`},

 // ---- A product's page ----
 async openProduct(id){
  const t=this.data.tables.find(x=>x.id===id),key=t&&this.tableProduct(t);if(!key)return;
  const info=await this.run('product',key);if(!info)return;
  Object.assign(this,{catTable:t,product:info,productEdit:null,prodFilter:{rarity:'',focus:''},page:'product'});this.render();this.root.querySelector('.g-scroll')?.scrollTo(0,0);
 },
 rarityChips(counts,percent=false){return Object.entries(counts).sort((a,b)=>RANK[b[0]]-RANK[a[0]]).map(([k,n])=>`<span class="g-rarity-chip" data-r="${k}">${SHORT[k]} <b>${percent?pct(n)+'%':n}</b></span>`).join('')},
 prodTiles(cards,attr=()=>''){return cards.map((c,i)=>this.cardTile(c.id,{attr:attr(c,i),rarity:c.r&&c.r!=='common'?c.r:''})).join('')},
 renderProduct(){
  const t=this.catTable,p=this.productEdit||this.product,edit=!!this.productEdit;
  const tables=p.tables.map(id=>this.data.tables.find(x=>x.id===id)).filter(Boolean);
  const head=`<div class="g-prod-head">${this.banner(t,'g-prod-banner')}${this.productArt(t)}</div>
   <dl class="g-prod-info"><dt>Product</dt><dd>${esc(t.product)}${t.set?` <small>(${esc(t.set)})</small>`:''}</dd><dt>Released</dt><dd>${esc(t.date||'—')}</dd><dt>Type</dt><dd>${esc(TYPE[t.type]||t.type)}</dd><dt>Tables</dt><dd>${tables.map(x=>esc(x.label)).join(', ')}</dd><dt>Banlist</dt><dd>${esc(t.banlist||'—')}</dd></dl>
   ${t.history?`<p class="g-prod-history">${esc(t.history)}</p>`:''}${p.edited&&!edit?'<p class="g-prod-edited">Edited by you · Edit › Reset restores the original.</p>':''}`;
  const tools=edit?`<button class="primary" data-g="cat-save">Save</button><button data-g="cat-cancel">Cancel</button>${this.product.edited?'<button data-g="cat-reset">Reset to original</button>':''}`:`<button data-g="cat-back">Back</button><button class="primary" data-g="cat-edit">Edit</button>`;
  const body=p.kind==='booster'?this.boosterBody(p,edit):this.sideBody(p,edit);
  this.root.innerHTML=this.shell(esc(t.product),tools,head+body,'g-product-page'+(edit?' g-product-edit':''));
  // No product picture saved: drop the image (the page's security policy allows no inline onerror).
  const art=this.root.querySelector('.g-prod-art');if(art){const gone=()=>art.remove();art.addEventListener('error',gone);if(art.complete&&!art.naturalWidth)gone()}
  this.bindProduct();
 },
 boosterBody(p,edit){
  const counts={};for(const c of p.cards)counts[c.r||'common']=(counts[c.r||'common']||0)+1;
  const elite=this.data.tables.filter(x=>p.tables.includes(x.id)&&x.reward?.kind==='elite').map(x=>`${esc(x.label)} (elite): ${x.reward.boosters} boosters, keep ${x.reward.keep}`);
  const odds=slotOdds(p),f=this.prodFilter,focusOf=new Map(p.focus.map(x=>[x.sheet,x]));
  const shown=p.cards.map((c,i)=>[c,i]).filter(([c])=>(!f.rarity||(c.r||'common')===f.rarity)&&(!f.focus||(f.focus==='-set'?!c.shared:(c.s||[]).includes(f.focus)))).sort((a,b)=>RANK[b[0].r||'common']-RANK[a[0].r||'common']||String(this.card(a[0].id)?.name).localeCompare(String(this.card(b[0].id)?.name)));
  const num=(k,label,min,max)=>`<label class="g-prod-num"><span>${label}</span><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${p[k]}" data-cat-num="${k}"></label>`;
  const reward=edit?`<div class="g-prod-nums">${num('boosters','Boosters',1,12)}${num('keep','Cards kept',1,180)}${num('offers','Focus pools offered',1,p.focus.length)}</div>`
   :`<p>${p.boosters} boosters of ${p.layout.length} cards; keep ${p.keep}. After a win you choose 1 of ${p.offers} offered focus pools (of ${p.focus.length}).${elite.length?`<br><small>${elite.join(' · ')}</small>`:''}</p>`;
  const slotRow=(s,i)=>edit?`<tr><td>${i+1}</td><td><select data-cat-slot="${i}" data-k="src"><option value="set"${s.src==='set'?' selected':''}>Whole set</option><option value="focus"${s.src==='focus'?' selected':''}>Focus pool</option></select></td><td><select data-cat-slot="${i}" data-k="min">${ORDER.map(k=>`<option value="${k}"${(s.min||'common')===k?' selected':''}>${k==='common'?'Any':NAME[k]+(k==='secret'?'':' or higher')}</option>`).join('')}</select></td><td><select data-cat-slot="${i}" data-k="mode"><option value="even"${s.odds?'':' selected'}>Every card alike</option><option value="odds"${s.odds?' selected':''}>Rarity chances</option></select>${s.odds?`<div class="g-slot-odds">${ORDER.filter(k=>RANK[k]>=RANK[s.min||'common']).map(k=>`<label><span class="g-rarity-chip" data-r="${k}">${SHORT[k]}</span><input type="number" min="0" max="1000" step="any" value="${s.odds[k]??0}" data-cat-odds="${i}" data-r="${k}"></label>`).join('')}</div>`:''}<div class="g-slot-res">${this.rarityChips(odds[i],true)}</div></td></tr>`
   :`<tr><td>${i+1}</td><td>${s.src==='focus'?'Focus pool':'Whole set'}${s.min&&s.min!=='common'?`, ${NAME[s.min]}${s.min==='secret'?'':' or higher'}`:''}${s.odds?' · rarity chances':''}</td><td>${this.rarityChips(odds[i],true)}</td></tr>`;
  const layout=`<h3 class="g-sub">Pack layout <small>chance of each rarity per card</small></h3><table class="g-slot-table">${p.layout.map(slotRow).join('')}</table>${edit?`<div class="g-prod-row"><button data-g="cat-slot-add" ${p.layout.length>=15?'disabled':''}>Add card slot</button><button data-g="cat-slot-del" ${p.layout.length<=1?'disabled':''}>Remove last slot</button></div><p class="muted">"Every card alike": each eligible card is as likely as any other, so the rarities come up as often as the set prints them. "Rarity chances": a rarity is picked first by its weight (they need not add up to 100), then a card of that rarity.</p>`:''}`;
  const sizes=new Map(p.focus.map(x=>[x.sheet,p.cards.filter(c=>c.shared&&(c.s||[]).includes(x.sheet)).length]));
  const focus=`<h3 class="g-sub">Focus pools</h3><div class="g-focus-list">${p.focus.map((x,i)=>edit?`<div class="g-focus-edit"><input value="${esc(x.label)}" maxlength="40" data-cat-focus="${i}" aria-label="Focus pool name"><small>${sizes.get(x.sheet)} cards</small><button data-g="cat-focus-del" data-i="${i}" ${p.focus.length<=1?'disabled':''} aria-label="Remove focus pool">✕</button></div>`:`<button class="${f.focus===x.sheet?'active':''}" data-g="cat-filter" data-focus="${esc(x.sheet)}">${esc(x.label)} <small>${sizes.get(x.sheet)}</small></button>`).join('')}${edit?'<button data-g="cat-focus-add">Add focus pool</button>':''}</div>`;
  const jack=p.jackpots.length?`<h3 class="g-sub">Jackpots</h3>${p.jackpots.map(j=>`<p><b>${pct(j.chance*100)}%</b> per booster: ${esc(j.text||'')}</p><div class="g-mini">${j.cards.map(id=>this.cardTile(id)).join('')}</div>`).join('')}`:'';
  const filters=`<div class="g-col-show g-col-rarity"><small>Rarity</small><button data-g="cat-filter" data-rarity="" class="${f.rarity?'':'active'}">All</button>${ORDER.filter(k=>counts[k]).map(k=>`<button data-g="cat-filter" data-rarity="${k}" class="${f.rarity===k?'active':''}">${SHORT[k]}</button>`).join('')}${p.cards.some(c=>!c.shared)?`<button data-g="cat-filter" data-focus="-set" class="${f.focus==='-set'?'active':''}">Not in packs</button>`:''}${f.focus?`<button data-g="cat-filter" data-focus="">Clear pool</button>`:''}</div>`;
  const cards=`<h3 class="g-sub">Cards <small>${p.cards.length} · ${edit?'tap to edit a card · hold to read':'hold to read'}${f.focus&&focusOf.get(f.focus)?` · ${esc(focusOf.get(f.focus).label)}`:''}</small></h3>${edit?this.searchBox():''}${filters}<div class="g-grid">${shown.map(([c,i])=>this.cardTile(c.id,{attr:edit?`data-g="cat-card" data-i="${i}"`:'',rarity:c.r&&c.r!=='common'?c.r:'',badge:c.shared?'':'<b class="g-indeck g-notpack">not in packs</b>'})).join('')||'<p class="muted">No cards.</p>'}</div>`;
  return `<h3 class="g-sub">Contents</h3><div class="g-rarity-chips">${this.rarityChips(counts)}</div>${reward}${layout}${focus}${jack}${cards}`;
 },
 sideBody(p,edit){
  const num=(k,label,min,max)=>`<label class="g-prod-num"><span>${label}</span><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${p[k]}" data-cat-num="${k}"></label>`;
  return `<h3 class="g-sub">Reward</h3>${edit?`<div class="g-prod-nums">${num('grant','Cards offered',1,40)}${num('keep','Cards kept',1,40)}</div>`:`<p>${esc(p.label)}: ${p.grant} cards offered after a win, keep up to ${p.keep}. Fixed promos come first; the rest is drawn from the pool, cards you own fewer of first.</p>`}
   <h3 class="g-sub">Fixed promos <small>${p.fixed.length}</small></h3><div class="g-grid">${p.fixed.map((id,i)=>this.cardTile(id,{attr:edit?`data-g="cat-fixed" data-i="${i}"`:''})).join('')||'<p class="muted">None.</p>'}</div>
   <h3 class="g-sub">Card pool <small>${p.cards.length}${edit?' · tap to edit a card':''}</small></h3>${edit?this.searchBox():''}<div class="g-grid">${p.cards.map((c,i)=>this.cardTile(c.id,{attr:edit?`data-g="cat-card" data-i="${i}"`:'',badge:c.pref?'<b class="g-owned">theme</b>':''})).join('')||'<p class="muted">None.</p>'}</div>`;
 },
 searchBox(){const q=(this.catSearch||'').trim().toLowerCase(),hits=q.length<2?[]:[...this.cards.values()].filter(c=>c.name?.toLowerCase().includes(q)).slice(0,SEARCH_MAX);
  return `<div class="g-filters"><input type="search" data-cat-search placeholder="Add a card: type its name" value="${esc(this.catSearch||'')}" aria-label="Add a card"></div>${hits.length?`<div class="g-cat-hits">${hits.map(c=>`<button data-g="cat-add" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>`:''}`},
 bindProduct(){
  const p=this.productEdit;if(!p)return;
  const keepFocus=(sel,fn)=>{const el=this.root.querySelector(sel);if(!el)return;el.addEventListener('input',()=>{fn(el.value);if(sel==='[data-cat-search]'){const pos=el.selectionStart,sc=this.root.querySelector('.g-scroll')?.scrollTop;this.renderProduct();const s=this.root.querySelector('.g-scroll');if(s)s.scrollTop=sc;const n=this.root.querySelector(sel);n?.focus();try{n.setSelectionRange(pos,pos)}catch{}}})};
  keepFocus('[data-cat-search]',v=>{this.catSearch=v});
  for(const el of this.root.querySelectorAll('[data-cat-num]'))el.addEventListener('change',()=>{p[el.dataset.catNum]=Number(el.value);this.rerender()});
  for(const el of this.root.querySelectorAll('[data-cat-focus]'))el.addEventListener('input',()=>{p.focus[+el.dataset.catFocus].label=el.value});
  for(const el of this.root.querySelectorAll('[data-cat-slot]'))el.addEventListener('change',()=>{const s=p.layout[+el.dataset.catSlot],k=el.dataset.k;
   if(k==='mode'){if(el.value==='odds'){const o=slotOdds({...p,layout:[{...s,odds:null}]})[0];s.odds=Object.fromEntries(Object.entries(o).map(([r,v])=>[r,Math.round(v*10)/10]))}else delete s.odds}else{s[k]=el.value;if(k==='min'&&s.odds)for(const r of Object.keys(s.odds))if(RANK[r]<RANK[s.min])delete s.odds[r]}this.rerender()});
  for(const el of this.root.querySelectorAll('[data-cat-odds]'))el.addEventListener('change',()=>{const s=p.layout[+el.dataset.catOdds];s.odds={...s.odds,[el.dataset.r]:Math.max(0,Number(el.value)||0)};this.rerender()});
 },
 rerender(){const sc=this.root.querySelector('.g-scroll')?.scrollTop;this.renderProduct();const s=this.root.querySelector('.g-scroll');if(s&&sc!=null)s.scrollTop=sc},

 // One card of the product being edited: its rarity, whether packs give it, its focus pools, copies per run.
 editCard(i){
  const p=this.productEdit,c=p.cards[i],name=this.card(c.id)?.name||c.id;
  const body=p.kind==='booster'?`<div class="g-cat-card"><label>Rarity <select data-cc="r">${ORDER.map(k=>`<option value="${k}"${(c.r||'common')===k?' selected':''}>${NAME[k]}</option>`).join('')}</select></label>
    <label class="g-check"><input type="checkbox" data-cc="shared"${c.shared?' checked':''}> In packs (unticked: listed but never pulled)</label>
    <fieldset><legend>Focus pools</legend>${p.focus.map(f=>`<label class="g-check"><input type="checkbox" data-cc-focus="${esc(f.sheet)}"${(c.s||[]).includes(f.sheet)?' checked':''}> ${esc(f.label)}</label>`).join('')}</fieldset>
    <label>Copies per run <select data-cc="max">${[1,2,3].map(n=>`<option value="${n}"${(c.max??2)===n?' selected':''}>${n}</option>`).join('')}</select></label></div>`
   :`<div class="g-cat-card"><label class="g-check"><input type="checkbox" data-cc="pref"${c.pref?' checked':''}> Theme card (offered first once the promos are given)</label>
    <label>Copies per run <select data-cc="max">${[1,2,3].map(n=>`<option value="${n}"${(c.max??2)===n?' selected':''}>${n}</option>`).join('')}</select></label>
    <button data-cc-fixed>Make it a fixed promo</button></div>`;
  this.dialog(esc(name),`<div data-no-i18n>${body}<div class="g-cat-card-actions"><button class="primary" data-cc-done>Done</button><button data-cc-remove>Remove from the product</button></div></div>`);
  const m=document.getElementById('modal');
  m.querySelector('[data-cc-done]')?.addEventListener('click',()=>{
   for(const el of m.querySelectorAll('[data-cc]')){const k=el.dataset.cc;if(el.type==='checkbox'){if(el.checked)c[k]=1;else delete c[k]}else if(k==='max'){const n=Number(el.value);if(n===2)delete c.max;else c.max=n}else c[k]=el.value}
   if(p.kind==='booster')c.s=[...m.querySelectorAll('[data-cc-focus]')].filter(x=>x.checked).map(x=>x.dataset.ccFocus);
   this.closeDialog();this.rerender()});
  m.querySelector('[data-cc-remove]')?.addEventListener('click',()=>{p.cards.splice(i,1);this.closeDialog();this.rerender()});
  m.querySelector('[data-cc-fixed]')?.addEventListener('click',()=>{p.cards.splice(i,1);if(!p.fixed.includes(c.id))p.fixed.push(c.id);this.closeDialog();this.rerender()});
 },
 async catalogClick(a,el){
  const p=this.productEdit;
  if(a==='catalog'){this.openCatalog();return}
  if(a==='cat-kind'){this.catKind=el.dataset.kind;this.renderCatalog();this.root.querySelector('.g-scroll')?.scrollTo(0,0);return}
  if(a==='cat-open'){await this.openProduct(el.dataset.id);return}
  if(a==='cat-back'){this.page='catalog';this.render();this.root.querySelector(`[data-id="${CSS.escape(this.catTable.id)}"]`)?.scrollIntoView({block:'center'});return}
  if(a==='cat-filter'){if('rarity' in el.dataset)this.prodFilter.rarity=el.dataset.rarity;if('focus' in el.dataset)this.prodFilter.focus=this.prodFilter.focus===el.dataset.focus?'':el.dataset.focus;this.rerender();return}
  if(a==='cat-edit'){this.productEdit=clone(this.product);this.prodFilter={rarity:'',focus:''};this.catSearch='';this.rerender();return}
  if(a==='cat-cancel'){this.productEdit=null;this.rerender();return}
  if(!p)return;
  if(a==='cat-card'){this.editCard(+el.dataset.i);return}
  if(a==='cat-fixed'){p.fixed.splice(+el.dataset.i,1);this.rerender();return}
  if(a==='cat-add'){const id=+el.dataset.id;if(p.kind==='booster'){if(p.cards.some(c=>c.id===id&&(c.r||'common')==='common'))return this.toast('That card is already in the set as a Common.');p.cards.push({id,r:'common',s:[],shared:1})}else{if(p.cards.some(c=>c.id===id))return this.toast('That card is already in the pool.');p.cards.push({id})}this.toast(`${this.card(id)?.name||id} added.`);this.rerender();return}
  if(a==='cat-slot-add'){p.layout.push({src:'set',min:'common'});this.rerender();return}
  if(a==='cat-slot-del'){p.layout.pop();this.rerender();return}
  if(a==='cat-focus-add'){let n=p.focus.length+1;const base=`${String(p.pack).toLowerCase()}-pool`;while(p.focus.some(f=>f.id===`${base}-${n}`))n++;p.focus.push({id:`${base}-${n}`,label:`New pool ${n}`,sheet:`${base}-${n}`});this.rerender();return}
  if(a==='cat-focus-del'){const [f]=p.focus.splice(+el.dataset.i,1);for(const c of p.cards)c.s=(c.s||[]).filter(x=>x!==f.sheet);p.offers=Math.min(p.offers,p.focus.length);this.rerender();return}
  if(a==='cat-save'){for(const el of this.root.querySelectorAll('[data-cat-focus]'))p.focus[+el.dataset.catFocus].label=el.value.trim();const info=await this.run('product-save',p);if(!info)return;this.afterProductChange(info,'Saved. Rewards from now on use your edit.');return}
  if(a==='cat-reset'){this.dialog('Reset to original?','<div data-no-i18n><p>Your edit of this product is deleted: its cards, rarities, focus pools and pack layout go back to the original.</p><div class="g-cat-card-actions"><button class="primary" data-cc-reset>Reset</button><button data-cc-keep>Keep my edit</button></div></div>');const m=document.getElementById('modal');
   m.querySelector('[data-cc-keep]')?.addEventListener('click',()=>this.closeDialog());
   m.querySelector('[data-cc-reset]')?.addEventListener('click',async()=>{this.closeDialog();const info=await this.run('product-reset',p.kind==='booster'?{pack:p.pack}:{side:p.side});if(info)this.afterProductChange(info,'Reset to the original.')});return}
 },
 // The screens' copy of the boosters and side products follows the edit (the focus names on the reward screen).
 afterProductChange(info,msg){
  this.product=info;this.productEdit=null;
  if(info.kind==='booster')this.data.boosters[info.choice]={...this.data.boosters[info.choice],focus:info.focus,boosters:info.boosters,keep:info.keep,offers:info.offers};
  else if(this.data.sides?.[info.side])this.data.sides[info.side]={...this.data.sides[info.side],cards:info.cards,fixed:info.fixed,grant:info.grant,keep:info.keep};
  this.collection=null;this.toast(msg);this.rerender();
 },
};

export function installCatalog(cls){Object.assign(cls.prototype,methods)}
