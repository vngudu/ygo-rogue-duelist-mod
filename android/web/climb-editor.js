// Labyrinth Run editor (user, 2026-12-08: "Give me a full Editor for the cards and characters, opponents, relics.
// That is capable of creating every effect and replace Art."). Every card, hero, opponent, encounter, relic, power and
// event of climb-content.js can be changed, copied, deleted or made new. Effects are built from the engine's op language
// (climb-engine.js) with nested effects, conditions, triggers and values that scale (X, stacks, per card in hand...).
// Art is any card from the database (its art square) or an uploaded picture (cropped to a square, kept as a data URL).
// The pack is saved apart from the profile (backend 'climb-content-save'); export/import shares it as JSON.
import {DEFAULT_CONTENT} from './climb-content.js';
import {setContent,content,def,describeFor,relicText,opsText,condText,round50,PER,itemText} from './climb-engine.js';

const SECTIONS=[['cards','Cards'],['heroes','Heroes'],['enemies','Opponents'],['encounters','Encounters'],['relics','Relics'],['powers','Powers'],['events','Events'],['items','Consumables']];
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const get=(o,p)=>p.reduce((a,k)=>a==null?a:a[k],o);
function put(o,p,v){
 let a=o;for(let i=0;i<p.length-1;i++){const k=p[i];if(a[k]==null||typeof a[k]!=='object')a[k]=/^\d+$/.test(p[i+1])?[]:{};a=a[k]}
 const last=p[p.length-1];if(v===undefined&&!Array.isArray(a))delete a[last];else a[last]=v;
 // Empty objects left behind (keywords, trap, mods...) are dropped.
 for(let i=p.length-1;i>0;i--){const parent=get(o,p.slice(0,i-1)),k=p[i-1],x=parent?.[k];if(x&&typeof x==='object'&&!Array.isArray(x)&&!Object.keys(x).length&&!['ops','moves'].includes(k))delete parent[k];else break}
}
// The top-level fields that differ between two entries (shown on an import's change).
const diffKeys=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]));
// Every string inside a value (ids an entry refers to).
function strings(v,out){if(typeof v==='string')out.add(v);else if(v&&typeof v==='object')for(const x of Object.values(v))strings(x,out);return out}
const opt=(list,v)=>list.map(([k,l])=>`<option value="${k}" ${String(v??'')===String(k)?'selected':''}>${l}</option>`).join('');

const TARGETS=[['target','The chosen enemy (on an enemy: you)'],['foes','All opponents'],['randomFoe','A random opponent'],['self','Itself'],['allies','Its whole side'],['attacker','The attacker (triggers only)']];
// Effects inside a duel. f: [key, field type, label].
const OPS={
 damage:{label:'Deal damage',f:[['pct','pct','% of ATK'],['flat','value','+ flat'],['times','value','Hits'],['target','target'],['lifesteal','bool','Heal the unblocked damage'],['noAttack','bool','Not an attack (no ATK mods, no traps)']],def:{pct:.25,target:'target'}},
 block:{label:'Gain block',f:[['pct','pct','% of DEF'],['flat','value','+ flat'],['target','target']],def:{pct:.25,target:'self'}},
 draw:{label:'Draw cards',f:[['n','value','Cards']],def:{n:1}},
 energy:{label:'Gain or lose energy',f:[['n','value','Energy (negative loses)']],def:{n:1}},
 heal:{label:'Heal LP',f:[['n','value','LP'],['pct','pct','or % of max LP'],['target','target']],def:{n:500,target:'self'}},
 loseLp:{label:'Lose LP (ignores block)',f:[['n','value','LP'],['target','target']],def:{n:500,target:'self'}},
 maxLp:{label:'Change max LP',f:[['n','value','Amount'],['target','target']],def:{n:500,target:'self'}},
 atk:{label:'Change ATK',f:[['n','value','Amount'],['temp','bool','This turn only'],['target','target']],def:{n:300,target:'self'}},
 def:{label:'Change DEF',f:[['n','value','Amount'],['temp','bool','This turn only'],['target','target']],def:{n:300,target:'self'}},
 apply:{label:'Apply a power',f:[['power','power'],['n','value','Stacks'],['target','target']],def:{power:'weak',n:1,target:'target'}},
 removePower:{label:'Remove powers',f:[['power','powerGroup'],['target','target']],def:{power:'debuffs',target:'self'}},
 multiplyPower:{label:'Multiply a power',f:[['power','power'],['x','num','× by'],['target','target']],def:{power:'poison',x:2,target:'target'}},
 multiplyBlock:{label:'Multiply block',f:[['x','num','× by'],['target','target']],def:{x:2,target:'self'}},
 addCard:{label:'Create a card',f:[['card','card'],['n','value','Copies'],['to','select:hand=Hand|draw=Deck|discard=Graveyard','Into'],['top','bool','On top of the deck'],['up','bool','Upgraded'],['costZero','bool','Costs 0 this turn']],def:{card:'38033121',n:1,to:'hand'}},
 randomCard:{label:'Create random cards',f:[['filter','filter'],['n','value','Cards'],['to','select:hand=Hand|draw=Deck|discard=Graveyard','Into'],['up','bool','Upgraded'],['costZero','bool','Costs 0 this turn']],def:{n:1,filter:{type:'spell'}}},
 discover:{label:'Choose 1 of N random cards',f:[['filter','filter'],['n','int','Choices'],['up','bool','Upgraded'],['costZero','bool','Costs 0 this turn']],def:{n:3}},
 discard:{label:'Discard cards',f:[['n','value','Cards'],['all','bool','All'],['choose','bool','You choose'],['upTo','bool','Up to (may pick fewer)'],['filter','filter']],def:{n:1,choose:true}},
 exhaust:{label:'Banish cards from hand',f:[['n','value','Cards'],['all','bool','All'],['choose','bool','You choose'],['upTo','bool','Up to (may pick fewer)'],['filter','filter']],def:{n:1,choose:true}},
 upgrade:{label:'Upgrade cards for this duel',f:[['n','value','Cards'],['all','bool','All'],['choose','bool','You choose'],['from','select:hand=Hand|deck=Every pile','From']],def:{n:1,choose:true}},
 discardHand:{label:'Discard your hand',f:[]},
 exhaustHand:{label:'Banish your hand',f:[['filter','filter']]},
 fetch:{label:'Put cards into your hand',f:[['from','select:discard=Graveyard|draw=Deck|exhaust=Banished','From'],['n','value','Cards'],['choose','bool','You choose'],['filter','filter']],def:{from:'discard',n:1,choose:true}},
 scry:{label:'Look at the top cards (send any to GY)',f:[['n','value','Cards']],def:{n:3}},
 playTop:{label:'Play the top card(s) of the deck',f:[['n','value','Cards'],['exhaust','bool','Banish them']],def:{n:1}},
 setCost:{label:'Change card costs',f:[['cost','value','New cost'],['which','select:random=A random card in hand|all=Every card in hand','Which'],['duration','select:turn=This turn|combat=This duel','How long']],def:{cost:0,which:'random',duration:'turn'}},
 retainHand:{label:'Keep your hand this turn',f:[]},
 repeat:{label:'Repeat effects',f:[['times','value','Times'],['ops','ops','Effects']],def:{times:2,ops:[]}},
 if:{label:'If … then … otherwise',f:[['cond','cond'],['ops','ops','Then'],['else','ops','Otherwise']],def:{cond:{is:'killed'},ops:[],else:[]}},
 coins:{label:'Gain coins',f:[['n','value','Coins']],def:{n:25}},
 summon:{label:'Summon an opponent',f:[['enemy','enemy'],['n','int','How many']],def:{enemy:'54652250',n:1}},
 escape:{label:'Flee (opponents)',f:[]},
 endTurn:{label:'End your turn',f:[]},
 reflect:{label:'Reflect the attack (traps)',f:[]},
 negateTurn:{label:'Negate every attack this enemy turn',f:[]},
 win:{label:'Win the duel at once',f:[]},
 item:{label:'Gain consumables',f:[['item','itemOrRandom'],['n','int','How many']],def:{n:1}}
};
// Effects on the climb itself: events, relic pickups, rest sites and shops.
const RUN_OPS={
 coins:{label:'Coins',f:[['n','int','Coins (negative pays)']],def:{n:50}},
 heal:{label:'Heal',f:[['n','int','LP'],['pct','pct','or % of max LP']],def:{n:1000}},
 loseLp:{label:'Lose LP',f:[['n','int','LP']],def:{n:500}},
 maxLp:{label:'Max LP',f:[['n','int','Amount']],def:{n:500}},
 atk:{label:'ATK for the climb',f:[['n','int','Amount']],def:{n:100}},
 def:{label:'DEF for the climb',f:[['n','int','Amount']],def:{n:100}},
 energy:{label:'Energy per turn',f:[['n','int','Amount']],def:{n:1}},
 draw:{label:'Cards drawn per turn',f:[['n','int','Amount']],def:{n:1}},
 relic:{label:'Gain a relic',f:[['relic','relicOrRandom']],def:{}},
 item:{label:'Gain consumables',f:[['item','itemOrRandom'],['n','int','How many']],def:{n:1}},
 addCard:{label:'Add a card to the deck',f:[['card','card'],['n','int','Copies'],['up','bool','Upgraded']],def:{card:'84970821',n:1}},
 card:{label:'Choose a card reward',f:[['filter','filter']],def:{}},
 upgradeCard:{label:'Upgrade cards',f:[['random','int','Random cards (empty: you choose 1)'],['all','bool','All']],def:{}},
 removeCard:{label:'Remove a card (you choose)',f:[]},
 fight:{label:'Start a duel',f:[['tier','select:easy=Easy|hard=Hard|elite=Strong|boss=Boss','Tier'],['encounter','encounter']],def:{tier:'hard'}}
};
const CONDS={
 killed:{label:'It destroyed the target',f:[]},myTurn:{label:'It is your turn',f:[]},
 turn:{label:'Turn number',f:[['n','int','On turn'],['every','int','or every N turns']],def:{n:1}},
 chance:{label:'Random chance',f:[['p','pct','Chance']],def:{p:.5}},
 has:{label:'Has a power',f:[['who','select:self=Self|target=Target','Who'],['power','power'],['min','int','At least']],def:{who:'target',power:'vuln'}},
 lpBelow:{label:'LP at or below',f:[['who','select:self=Self|target=Target','Who'],['pct','pct','Of max LP']],def:{pct:.5}},
 handSize:{label:'Hand size',f:[['min','int','At least'],['max','int','At most']],def:{max:3}},
 energy:{label:'Energy left',f:[['min','int','At least']],def:{min:1}},
 cardsThisTurn:{label:'Cards played this turn',f:[['min','int','At least']],def:{min:3}},
 spellsThisTurn:{label:'Spells played this turn',f:[['min','int','At least']],def:{min:3}},
 hitsThisTurn:{label:'Hits made this turn',f:[['min','int','At least']],def:{min:3}},
 targetAttacking:{label:'The target intends to attack',f:[]},
 relic:{label:'You own a relic',f:[['relic','relic']],def:{}},
 noBlock:{label:'Has no block',f:[['who','select:self=Self|target=Target','Who']],def:{}},
 holding:{label:'Cards with a tag in hand',f:[['tag','text','Tag (empty: any card)'],['min','int','At least'],['distinct','bool','Different cards only']],def:{tag:'',min:3}},
 not:{label:'NOT …',f:[['cond','cond']],def:{cond:{is:'killed'}}}
};
const ON_FIGHT=[['combatStart','Start of each duel'],['turnStart','Start of its turn'],['turnEnd','End of its turn'],['victory','A duel is won'],['spellPlayed','A Spell is played'],['cardPlayed','A card is played'],['powerPlayed','A Power is played'],['trapSet','A trap is Set'],['trapTriggered','A trap activates'],['attacked','It is attacked'],['damaged','It loses LP'],['hit','It deals damage'],['kill','It destroys an enemy'],['death','It is destroyed'],['exhausted','A card is banished'],['discarded','A card is discarded'],['drawn','A card is drawn'],['itemUsed','A consumable is used'],['shuffled','The deck is shuffled'],['foeSpell','Its opponent plays a Spell'],['foeCard','Its opponent plays a card']];
const ON_RUN=[['pickup','On pickup'],['rest','Entering a rest site'],['shop','Entering a shop']];
const RUN_ONS=new Set(ON_RUN.map(x=>x[0]));
const MODS_RELIC=[['energy','int','Energy per turn +'],['draw','int','Cards per turn +'],['coinMult','num','Duel coins ×'],['restHealMult','num','Rest healing ×'],['shopDiscount','pct','Shop discount'],['cardChoices','int','Card reward choices +'],['itemSlots','int','Consumable slots +']];
const MODS_POWER=[['dealt','num','Attack damage dealt ×'],['taken','num','Attack damage taken ×'],['blockMult','num','Block gained ×'],['atkPerStack','num','ATK per stack'],['defPerStack','num','DEF per stack'],['dealtFlatPerStack','num','Damage per stack'],['drawPerStack','num','Draw per stack'],['energyPerStack','num','Energy per stack'],['cap','int','Damage capped at'],['noAttack','bool','Cannot attack'],['keepBlock','bool','Keeps block'],['buffer','bool','Prevents LP loss (per stack)'],['shield','bool','Blocks an attack (per stack)'],['freeCards','bool','Cards cost 0 (per stack)'],['noDraw','bool','Cannot draw'],['artifact','bool','Negates debuffs (per stack)']];
const KEYWORDS=[['exhaust','Banish after use'],['ethereal','Fleeting'],['innate','Opening'],['retain','Kept'],['tagOut','Tag-out (back to hand)'],['unplayable','Can’t be played']];
const TEMPLATES={
 cards:()=>({name:'New card',type:'spell',cost:1,rarity:'common',art:null,ops:[{op:'damage',pct:.25,target:'target'}],up:{ops:[{op:'damage',pct:.35,target:'target'}]}}),
 heroes:()=>({name:'New hero',art:null,lp:7000,atk:2000,def:2000,energy:3,draw:5,coins:100,deck:clone(Object.values(content().heroes)[0]?.deck||[])}),
 enemies:()=>({name:'New opponent',art:null,atk:1500,def:1500,lp:[4000,4400],moves:{a:{ops:[{op:'damage',pct:.6,target:'target'}]},b:{ops:[{op:'block',pct:.5}]}},ai:{mode:'cycle',order:['a','b']}}),
 encounters:()=>({tier:'easy',enemies:[]}),
 relics:()=>({name:'New relic',rarity:'common',art:null,triggers:[{on:'combatStart',ops:[{op:'block',flat:500}]}]}),
 powers:()=>({name:'New power',decay:'turnEnd',text:'',triggers:[]}),
 items:()=>({name:'New consumable',rarity:'common',art:null,ops:[{op:'heal',n:1000}]}),
 events:()=>({name:'New event',art:null,text:'',options:[{label:'Take 50 coins',ops:[{op:'coins',n:50}]},{label:'Leave',ops:[]}]})
};

export class ClimbEditor{
 constructor({root,custom,restore,image,cardDb,cardList,esc,toast,dialog,closeDialog,save,test,onClose,pc=false}){
  Object.assign(this,{root,image,cardDb,cardList,esc,toast,dialog,closeDialog,saveFn:save,testFn:test,onClose,pc});
  this.pack=clone(restore?.pack||custom||{});this.pack.removed||={};
  this.tab=restore?.tab||'cards';this.id=restore?.id??null;this.dirty=!!restore?.dirty;this.query='';this.cur=null;
  this.onClick=e=>{const el=e.target.closest('[data-ed]');if(!el||!this.root.contains(el))return;e.preventDefault();e.stopPropagation();void this.act(el.dataset.ed,el)};
  this.onInput=e=>{const el=e.target;if(el.dataset.search!=null){this.query=el.value;this.root.querySelector('.ed-list').innerHTML=this.listItems();this.markOpen();return}if(el.dataset.path!=null)this.input(el,e.type)};
 }
 state(){return {pack:this.pack,tab:this.tab,id:this.id,dirty:this.dirty}}
 // Phones (user, 2026-12-08): the preview folds away so the form starts at the top; the open state survives re-renders.
 onToggle=e=>{if(e.target?.classList?.contains('ed-preview'))this.pvOpen=e.target.open};
 open(){this.pvOpen??=!matchMedia('(max-width:760px)').matches;this.root.addEventListener('toggle',this.onToggle,true);this.root.addEventListener('click',this.onClick,true);this.root.addEventListener('input',this.onInput);this.root.addEventListener('change',this.onInput);setContent(this.pack);if(this.id!=null)this.load(this.id);this.render()}
 destroy(){this.root.removeEventListener('toggle',this.onToggle,true);this.root.removeEventListener('click',this.onClick,true);this.root.removeEventListener('input',this.onInput);this.root.removeEventListener('change',this.onInput)}
 C(){return content()}
 artUrl(a){return typeof a==='string'&&a.startsWith('data:')?a:a!=null&&a!==''?this.image(a):'assets/card-back.jpg'}
 art(a,cls=''){return `<span class="cl-art ${cls} ${typeof a==='string'&&a.startsWith('data:')?'own':''}" style="background-image:url('${this.artUrl(a)}')"></span>`}
 artOf(s,id,x){return x?.art??(/^\d+$/.test(id)?Number(id):null)}
 status(s,id){const b=DEFAULT_CONTENT[s][id]!=null,c=this.pack[s]?.[id]!=null;return b&&c?'edited':c?'custom':'built-in'}
 heroForText(){const h=Object.values(this.C().heroes)[0]||{};return {atk:h.atk??2500,def:h.def??2100}}
 nameOf(s,id){const x=this.C()[s][id]||DEFAULT_CONTENT[s][id]||{};if(s==='encounters')return (x.enemies||[]).map(e=>this.enemyName(e)).join(' + ')||id;if(s==='enemies')return this.enemyName(id);return x.name||id}
 enemyName(id){const e=this.C().enemies[id];return e?.name||this.cardDb(this.artOf('enemies',id,e))?.name||id}

 // ---- Changes: the item being edited is written into the pack, the content refreshed for previews. ----
 load(id){const x=this.C()[this.tab][id];this.id=id;this.cur=clone(x||TEMPLATES[this.tab]());if(this.tab==='enemies'&&typeof this.cur.lp==='number')this.cur.lp=[this.cur.lp,this.cur.lp]}
 commit(rerender){
  (this.pack[this.tab]||={})[this.id]=clone(this.cur);this.dirty=true;
  try{setContent(this.pack)}catch(e){console.error(e)}
  if(rerender)this.render();else this.refreshPreview();
 }
 input(el,type){
  const t=el.dataset.type,p=el.dataset.path.split('/').filter(x=>x!=='');let v=el.value;
  const structural=['sel','sels','vmode','optype','cond','on','cost'].includes(t);
  if(type==='input'&&structural)return;if(type==='change'&&!structural&&t!=='bool')return;
  switch(t){
   case 'text':v=v===''?undefined:v;break;
   case 'int':v=v===''?undefined:Math.round(+v);break;case 'num':v=v===''?undefined:+v;break;case 'pct':v=v===''?undefined:Math.round(+v*100)/10000;break;
   case 'bool':v=el.checked?true:el.dataset.keep!=null?false:undefined;break;
   case 'sel':case 'sels':case 'on':v=v===''?undefined:v;break;
   case 'cost':v=v===''?undefined:v==='X'?'X':+v;break;
   case 'list':v=v.split(',').map(s=>s.trim()).filter(Boolean);if(!v.length)v=undefined;break;
   case 'vnum':{const cur=get(this.cur,p),n=+v||0;v=cur&&typeof cur==='object'?{...cur,n}:typeof cur==='string'&&cur.startsWith('X')?(n?`X${n>0?'+':''}${n}`:'X'):(v===''?undefined:n);break}
   case 'vmode':v=v==='num'?0:v==='X'?'X':v==='Xp'?'X+1':v==='stacks'?'stacks':{per:v.slice(4),n:100};break;
   case 'optype':{const set=el.dataset.kind==='run'?RUN_OPS:OPS;v={op:v,...clone(set[v]?.def||{})};break}
   case 'cond':v=v?{is:v,...clone(CONDS[v]?.def||{})}:undefined;break;
  }
  put(this.cur,p,v);this.commit(structural);
 }

 // ---- Rendering ----
 // PC (user, 2026-12-09: "Also build an Editor for PC"): on a wide screen the list stays on the left and the entry
 // being edited opens beside it, with its preview always shown. pc: the stand-alone page (labyrinth-editor.html), which
 // has no test fight and nothing to close back to.
 wide(){return this.pc||matchMedia('(min-width:1100px)').matches}
 render(){
  const wide=this.wide(),q=sel=>this.root.querySelector(sel)?.scrollTop||0;
  const scroll=q('.ed-body'),side=q('.ed-side'),main=this.shownId===this.id?q('.ed-main'):0;this.shownId=this.id;
  const tabs=SECTIONS.map(([k,l])=>`<button class="${k===this.tab?'on':''}" data-ed="tab" data-id="${k}">${l}</button>`).join('');
  const tools=`<button class="primary" data-ed="save" ${this.dirty?'':'disabled'}>${this.dirty?'Save':'Saved'}</button>${this.pc?'':'<button data-ed="test">Test fight</button>'}<button data-ed="export">Export</button><button data-ed="import">Import</button>${this.pc?'':'<button data-ed="close" aria-label="Close">✕</button>'}`;
  if(wide)this.pvOpen=true;
  const body=wide?`<div class="ed-body ed-split"><aside class="ed-side">${this.listPage()}</aside><section class="ed-main">${this.cur?this.detail():'<p class="ed-empty">Pick an entry on the left, or make a new one.</p>'}</section></div>`:`<div class="ed-body">${this.cur?this.detail():this.listPage()}</div>`;
  this.root.innerHTML=`<div class="climb ed${wide?' ed-wide':''}"><header class="cl-top"><h2>${this.pc?'Labyrinth Run editor':'Climb editor'}</h2><div class="cl-tools">${tools}</div></header><nav class="ed-tabs">${tabs}</nav>${body}</div>`;
  const set=(sel,v)=>{const el=this.root.querySelector(sel);if(el)el.scrollTop=v};
  if(wide){set('.ed-side',side);set('.ed-main',main);this.markOpen()}else set('.ed-body',scroll);
 }
 markOpen(){for(const b of this.root.querySelectorAll('.ed-side .ed-item.on'))b.classList.remove('on');if(this.id!=null)for(const b of this.root.querySelectorAll('.ed-side [data-ed="open"]'))if(b.dataset.id===String(this.id))b.classList.add('on')}
 listPage(){
  return `<div class="ed-toolbar"><input type="search" placeholder="Search" value="${this.esc(this.query)}" data-search><button class="primary" data-ed="new">New</button></div><div class="ed-list">${this.listItems()}</div>`;
 }
 listItems(){
  const s=this.tab,C=this.C(),q=this.query.toLowerCase();
  const ids=Object.keys(C[s]).filter(id=>!q||`${id} ${this.nameOf(s,id)}`.toLowerCase().includes(q));
  const thumb=id=>{const x=C[s][id];if(s==='powers')return `<span class="ed-pow ${x.debuff?'bad':'good'}">${this.esc((x.name||id).slice(0,2))}</span>`;if(s==='encounters')return this.art(this.artOf('enemies',x.enemies?.[0],C.enemies[x.enemies?.[0]]));if(s==='enemies'||s==='heroes'||s==='cards'||s==='relics'||s==='events'||s==='items')return this.art(s==='cards'?def(id)?.art:this.artOf(s,id,x));return ''};
  const sub=id=>{const x=C[s][id];if(s==='cards')return `${x.type} · ${x.rarity} · cost ${x.cost}`;if(s==='encounters')return x.tier+(x.act?` · act ${x.act}`:'');if(s==='relics'||s==='items')return x.rarity+(x.anywhere?' · anywhere':'')+(x.revive?' · revive':'');if(s==='powers')return x.debuff?'debuff':'buff';if(s==='enemies')return x.boss?'boss':(Array.isArray(x.lp)?x.lp.join('–'):x.lp)+' LP';return ''};
  const gone=(this.pack.removed[s]||[]).filter(id=>DEFAULT_CONTENT[s][id]);
  return ids.map(id=>`<button class="ed-item" data-ed="open" data-id="${this.esc(id)}">${thumb(id)}<span><b>${this.esc(this.nameOf(s,id))}</b><small>${this.esc(sub(id))}</small></span><em class="st-${this.status(s,id)}">${this.status(s,id)}</em></button>`).join('')
   +(gone.length?`<h3>Deleted built-ins</h3>${gone.map(id=>`<button class="ed-item gone" data-ed="restore" data-id="${this.esc(id)}"><span><b>${this.esc(DEFAULT_CONTENT[s][id].name||id)}</b><small>Tap to restore</small></span></button>`).join('')}`:'');
 }
 detail(){
  const s=this.tab,st=this.status(s,this.id);
  const head=`<div class="ed-head"><button data-ed="back">← ${SECTIONS.find(x=>x[0]===s)[1]}</button><span class="ed-id">ID <b>${this.esc(this.id)}</b> · <em class="st-${st}">${st}</em></span><span class="ed-acts"><button data-ed="dup">Duplicate</button>${st==='edited'?'<button data-ed="reset">Reset</button>':''}<button data-ed="del">Delete</button><button data-ed="json">JSON</button></span></div>`;
  const form={cards:'cardForm',heroes:'heroForm',enemies:'enemyForm',encounters:'encounterForm',relics:'relicForm',powers:'powerForm',events:'eventForm',items:'itemForm'}[s];
  return `${head}<div class="ed-grid"><div class="ed-form">${this[form]()}</div><details class="ed-preview"${this.pvOpen?' open':''}><summary>Preview</summary>${this.preview()}</details></div>`;
 }
 refreshPreview(){const el=this.root.querySelector('.ed-preview');if(el)el.innerHTML=this.preview();const b=this.root.querySelector('[data-ed="save"]');if(b){b.disabled=false;b.textContent='Save'}}
 preview(){
  const s=this.tab,id=this.id,x=this.cur,h=this.heroForText();
  try{
   if(s==='cards'){const one=k=>{const d=def(k);if(!d)return '';return `<div class="cl-reward ${d.type} ${d.rarity} ${d.up?'up':''}">${this.art(d.art)}${d.up?'<span class="cl-up">+</span>':''}<b>${this.esc(d.name)}</b><span class="cl-cost">${d.cost}</span><small>${this.esc(describeFor(k,h))}</small><em>${d.rarity}</em></div>`};
    return `<p class="ed-note">With ATK ${h.atk} / DEF ${h.def}:</p><div class="ed-cards">${one(id)}${x.up?one(`${id}+`):''}</div>`}
   if(s==='relics')return `<div class="ed-relic">${this.art(this.artOf(s,id,x),'relic')}<b>${this.esc(x.name||id)}</b><p>${this.esc(relicText(id))}</p></div>`;
   if(s==='items')return `<div class="ed-relic">${this.art(this.artOf(s,id,x),'relic')}<b>${this.esc(x.name||id)}</b><p>${this.esc(itemText(id,h))}</p></div>`;
   if(s==='powers')return `<div class="ed-relic"><b>${this.esc(x.name||id)}</b><p>${this.esc(x.text||'')}</p>${(x.triggers||[]).map(t=>`<p><small>${this.esc((ON_FIGHT.find(o=>o[0]===t.on)||[,t.on])[1])}: ${this.esc(opsText(t.ops,this.env(1000,1000)))}</small></p>`).join('')}</div>`;
   if(s==='enemies'){const c=this.cardDb(this.artOf(s,id,x))||{},atk=x.atk??c.atk??1000,dd=x.def??c.defense??1000;return `<div class="ed-relic">${this.art(this.artOf(s,id,x))}<b>${this.esc(this.enemyName(id))}</b><p>ATK ${atk} · DEF ${dd} · LP ${(x.lp||[]).join('–')}</p>${Object.entries(x.moves||{}).map(([k,m])=>`<p><b>${this.esc(k)}${m.name?` ${this.esc(m.name)}`:''}:</b> ${this.esc(opsText(m.ops,this.env(atk,dd)))}</p>`).join('')}</div>`}
   if(s==='heroes')return `<div class="ed-relic">${this.art(this.artOf(s,id,x))}<b>${this.esc(x.name||id)}</b><p>LP ${x.lp} · ATK ${x.atk} · DEF ${x.def} · ${x.energy??3} energy · ${x.draw??5} cards</p><p>${(x.deck||[]).length} cards in the starting deck.</p></div>`;
   if(s==='encounters')return `<div class="ed-enc">${(x.enemies||[]).map(e=>`<span>${this.art(this.artOf('enemies',e,this.C().enemies[e]))}<small>${this.esc(this.enemyName(e))}</small></span>`).join('')}</div><button class="primary" data-ed="test-this">Test this fight</button>`;
   if(s==='events')return `<div class="ed-relic">${this.art(x.art)}<b>${this.esc(x.name||'')}</b><p>${this.esc(x.text||'')}</p>${(x.options||[]).map(o=>`<p>• ${this.esc(o.label||'')} <small>${this.esc(opsText(o.ops,this.env(0,0)))}</small></p>`).join('')}</div>`;
  }catch(e){return `<p class="ed-note">Preview failed: ${this.esc(e.message)}</p>`}
  return '';
 }
 env(atk,dd){return {dmg:o=>round50((Number(o.pct)||0)*atk+(typeof o.flat==='number'?o.flat:0)),block:o=>round50((Number(o.pct)||0)*dd+(typeof o.flat==='number'?o.flat:0))}}

 // ---- Fields ----
 F(p,type,label=''){
  const v=get(this.cur,p),ps=this.esc(p.join('/')),L=label?`<span>${this.esc(label)}</span>`:'';
  const wrap=(inner,cls='')=>`<label class="ed-f ${cls}">${L}${inner}</label>`;
  if(type.startsWith('select:'))return this.S(p,type.slice(7).split('|').map(x=>x.split('=')),label,false,true);
  switch(type){
   case 'text':return wrap(`<input data-path="${ps}" data-type="text" value="${this.esc(v??'')}">`,'wide');
   case 'textarea':return wrap(`<textarea data-path="${ps}" data-type="text" rows="2">${this.esc(v??'')}</textarea>`,'wide');
   case 'list':return wrap(`<input data-path="${ps}" data-type="list" value="${this.esc((v||[]).join(', '))}">`,'wide');
   case 'int':case 'num':return wrap(`<input type="number" inputmode="decimal" step="${type==='int'?1:'any'}" data-path="${ps}" data-type="${type}" value="${v??''}">`,'small');
   case 'pct':return wrap(`<input type="number" inputmode="decimal" step="any" data-path="${ps}" data-type="pct" value="${v!=null?Math.round(v*10000)/100:''}"><i>%</i>`,'small');
   case 'bool':return `<label class="ed-f bool"><input type="checkbox" data-path="${ps}" data-type="bool" ${v?'checked':''}>${L}</label>`;
   case 'value':return this.V(p,label);
   case 'target':return this.S(p,TARGETS,'Target',false,false);
   case 'power':return this.S(p,Object.entries(this.C().powers).map(([k,x])=>[k,x.name||k]),label||'Power');
   case 'powerGroup':return this.S(p,[['debuffs','All debuffs'],['buffs','All buffs'],...Object.entries(this.C().powers).map(([k,x])=>[k,x.name||k])],label||'Power');
   case 'card':return this.S(p,this.cardOptions(false),label||'Card');
   case 'enemy':return this.S(p,Object.keys(this.C().enemies).map(k=>[k,this.enemyName(k)]),label||'Opponent');
   case 'relic':return this.S(p,Object.entries(this.C().relics).map(([k,x])=>[k,x.name||k]),label||'Relic');
   case 'itemOrRandom':return this.S(p,[['','A random consumable'],...Object.entries(this.C().items||{}).map(([k,x])=>[k,x.name||k])],label||'Consumable',false,true);
   case 'relicOrRandom':return this.S(p,[['','A random relic'],...Object.entries(this.C().relics).map(([k,x])=>[k,x.name||k])],label||'Relic',false,true);
   case 'encounter':return this.S(p,[['','Random of the tier'],...Object.keys(this.C().encounters).map(k=>[k,this.nameOf('encounters',k)])],'Encounter',false,true);
   case 'filter':return `${this.S([...p,'type'],[['','Any type'],['spell','Spell'],['trap','Trap'],['power','Power']],'Card type',false,true)}${this.S([...p,'rarity'],[['','Any rarity'],['common','Common'],['uncommon','Uncommon'],['rare','Rare']],'Rarity',false,true)}${this.F([...p,'tag'],'text','With tag')}`;
   case 'ops':return this.opsList(p,this.kind,label);
   case 'cond':return this.condBox(p);
  }
  return '';
 }
 S(p,list,label='',structural=false,blank=false){
  const v=get(this.cur,p),has=list.some(([k])=>String(k)===String(v??''));
  const extra=!has&&v!=null&&v!==''?`<option value="${this.esc(v)}" selected>${this.esc(v)} (missing)</option>`:'';
  return `<label class="ed-f"><span>${this.esc(label)}</span><select data-path="${this.esc(p.join('/'))}" data-type="${structural?'sels':'sel'}">${blank&&!list.some(([k])=>k==='')?'<option value="">—</option>':''}${extra}${opt(list.map(([k,l])=>[this.esc(k),this.esc(l)]),v)}</select></label>`;
 }
 cardOptions(withUp){const out=[];for(const [k,x] of Object.entries(this.C().cards).sort((a,b)=>(a[1].name||a[0]).localeCompare(b[1].name||b[0]))){out.push([k,x.name||k]);if(withUp&&x.up)out.push([`${k}+`,`${x.name||k}+`])}return out}
 // A value: a number, X (energy spent), X+n, the power's stacks, or n per something (cards in hand, Spells played...).
 V(p,label){
  const v=get(this.cur,p),mode=v&&typeof v==='object'?`per:${v.per}`:v==='X'?'X':typeof v==='string'&&/^X[+-]/.test(v)?'Xp':v==='stacks'?'stacks':'num';
  const n=v&&typeof v==='object'?v.n:mode==='Xp'?+v.slice(1):mode==='num'?(v??''):'';
  const modes=[['num','Number'],['X','X (energy spent)'],['Xp','X + n'],['stacks','The power’s stacks'],...Object.entries(PER).filter(([k])=>!['stacks','X'].includes(k)).map(([k,t])=>[`per:${k}`,`n per ${t}`])];
  const ps=this.esc(p.join('/'));
  return `<label class="ed-f val"><span>${this.esc(label)}</span><span class="ed-val"><select data-path="${ps}" data-type="vmode">${opt(modes,mode)}</select>${['X','stacks'].includes(mode)?'':`<input type="number" inputmode="decimal" data-path="${ps}" data-type="vnum" value="${n}">`}</span></label>${mode==='per:tagged'?this.row(this.F([...p,'tag'],'text','Tag'),this.F([...p,'distinct'],'bool','Different cards only')):''}`;
 }
 opsList(p,kind,label='Effects'){
  const prev=this.kind;this.kind=kind;
  const ops=get(this.cur,p)||[],html=`<div class="ed-ops"><b class="ed-ops-l">${this.esc(label)}</b>${ops.map((o,i)=>this.opBox([...p,String(i)],o,kind)).join('')}<button class="ed-add" data-ed="op-add" data-path="${this.esc(p.join('/'))}" data-kind="${kind}">+ Add effect</button></div>`;
  this.kind=prev;return html;
 }
 opBox(p,o,kind){
  const set=kind==='run'?RUN_OPS:OPS,spec=set[o?.op]||{label:o?.op||'?',f:[]},ps=this.esc(p.join('/'));
  const prev=this.kind;this.kind=kind;
  const body=spec.f.map(([k,t,l])=>this.F([...p,k],t,l)).join('');this.kind=prev;
  return `<div class="ed-op"><div class="ed-op-h"><select data-path="${ps}" data-type="optype" data-kind="${kind}">${set[o?.op]?'':`<option selected>${this.esc(o?.op||'?')}</option>`}${opt(Object.entries(set).map(([k,x])=>[k,x.label]),o?.op)}</select><button data-ed="op-up" data-path="${ps}" aria-label="Up">↑</button><button data-ed="op-down" data-path="${ps}" aria-label="Down">↓</button><button data-ed="item-del" data-path="${ps}" aria-label="Remove">✕</button></div>${body?`<div class="ed-op-b">${body}</div>`:''}</div>`;
 }
 condBox(p){
  const c=get(this.cur,p),ps=this.esc(p.join('/')),spec=c&&CONDS[c.is];
  const body=spec?spec.f.map(([k,t,l])=>this.F([...p,k],t,l)).join(''):'';
  return `<div class="ed-cond"><label class="ed-f"><span>Condition</span><select data-path="${ps}" data-type="cond"><option value="">Always</option>${opt(Object.entries(CONDS).map(([k,x])=>[k,x.label]),c?.is)}</select></label>${body}${c?`<small class="ed-note">If ${this.esc(condText(c))}</small>`:''}</div>`;
 }
 art(a,cls=''){return `<span class="cl-art ${cls} ${typeof a==='string'&&a.startsWith('data:')?'own':''}" style="background-image:url('${this.artUrl(a)}')"></span>`}
 artField(p=['art'],fallback=null){
  const v=get(this.cur,p);
  return `<div class="ed-art"><button data-ed="art" data-path="${this.esc(p.join('/'))}">${this.art(v??fallback)}</button><span><button data-ed="art" data-path="${this.esc(p.join('/'))}">Change art</button>${v!=null?`<button data-ed="art-clear" data-path="${this.esc(p.join('/'))}">Default</button>`:''}<small>${typeof v==='string'&&v.startsWith('data:')?'Uploaded picture':v!=null?`Card ${this.esc(v)}`:'Default art'}</small></span></div>`;
 }
 // A list of card keys (deck) or opponent ids, with an Add picker.
 keyList(p,kind){
  const list=get(this.cur,p)||[],ps=this.esc(p.join('/')),name=k=>kind==='enemy'?this.enemyName(k):def(k)?.name||`${k} (missing)`;
  const options=kind==='enemy'?Object.keys(this.C().enemies).map(k=>[k,this.enemyName(k)]):this.cardOptions(true);
  return `<div class="ed-keys">${list.map((k,i)=>`<span class="ed-chip">${this.esc(name(k))}<button data-ed="item-del" data-path="${ps}/${i}" aria-label="Remove">✕</button></span>`).join('')}<span class="ed-adder"><select data-adder="${ps}">${opt(options.map(([k,l])=>[this.esc(k),this.esc(l)]),this.lastAdd?.[p.join('/')]??'')}</select><button data-ed="key-add" data-path="${ps}">+ Add</button></span></div>`;
 }
 triggers(p,ons){
  const list=get(this.cur,p)||[],ps=this.esc(p.join('/'));
  return `<div class="ed-trigs"><b class="ed-ops-l">Triggers</b>${list.map((t,i)=>{const q=[...p,String(i)],run=RUN_ONS.has(t.on);return `<div class="ed-op trig"><div class="ed-op-h"><select data-path="${this.esc(q.join('/'))}/on" data-type="on">${opt(ons,t.on)}</select><button data-ed="item-del" data-path="${ps}/${i}" aria-label="Remove">✕</button></div><div class="ed-op-b">${run?'':`${this.F([...q,'every'],'int','Only every Nth time')}${this.tab==='relics'?this.F([...q,'reset'],'select:combat=Count per duel|turn=Count per turn','Counter'):''}${this.condBox([...q,'cond'])}`}${this.opsList([...q,'ops'],run?'run':'battle','Then')}</div></div>`}).join('')}<button class="ed-add" data-ed="item-add" data-path="${ps}" data-tpl='{"on":"${ons[0][0]}","ops":[]}'>+ Add trigger</button></div>`;
 }
 row(...x){return `<div class="ed-row">${x.join('')}</div>`}
 sec(title,html,open=true){return `<details class="ed-sec" ${open?'open':''}><summary>${this.esc(title)}</summary>${html}</details>`}

 // ---- Forms ----
 cardForm(){
  const c=this.cur,costs=[['0','0'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6'],['X','X']];
  const kw=(base,keep)=>`<div class="ed-row">${KEYWORDS.map(([k,l])=>`<label class="ed-f bool"><input type="checkbox" data-path="${base}/${k}" data-type="bool" ${keep?'data-keep':''} ${get(this.cur,base.split('/').concat(k))?'checked':''}><span>${l}</span></label>`).join('')}</div>`;
  const costSel=(p,blank)=>`<label class="ed-f small"><span>Cost</span><select data-path="${p}" data-type="cost">${blank?'<option value="">Same</option>':''}${opt(costs,get(this.cur,p.split('/')))}</select></label>`;
  const up=c.up?this.sec('Upgraded version (+)',`${this.row(costSel('up/cost',true))}${c.up.ops?this.opsList(['up','ops'],'battle','Upgraded effects'):'<button class="ed-add" data-ed="up-ops">Change the effects when upgraded</button>'}${kw('up/keywords',true)}${c.type==='trap'?this.F(['up','trap','negate'],'bool','Upgraded: negates the attack'):''}${this.F(['up','text'],'textarea','Upgraded custom text')}<button data-ed="up-del">Remove the upgrade</button>`):`<button class="ed-add" data-ed="up-add">+ Add an upgraded version</button>`;
  return `${this.row(this.F(['name'],'text','Name'))}${this.artField(['art'],/^\d+$/.test(this.id)?this.id:null)}
${this.row(this.S(['type'],[['spell','Spell'],['trap','Trap'],['power','Power (stays in play)'],['status','Status'],['curse','Curse']],'Type',true),costSel('cost'),this.S(['rarity'],[['starter','Starter'],['common','Common'],['uncommon','Uncommon'],['rare','Rare'],['special','Special (never offered)']],'Rarity'),this.F(['unlock'],'int','Hero level to unlock (empty: always)'))}
${kw('keywords')}
${c.type==='trap'?this.row(this.F(['trap','on'],'select:attacked=An enemy attacks|damaged=An enemy damages you|enemyTurnStart=The enemy turn starts','Triggers when'),this.F(['trap','negate'],'bool','Negates the attack')):''}
${this.opsList(['ops'],'battle',c.type==='trap'?'When it triggers':c.type==='power'?'When played (apply a power to yourself to keep an effect)':'When played')}
${this.sec('More triggers',`${this.opsList(['inHandEnd'],'battle','End of your turn while in hand')}${this.opsList(['onDraw'],'battle','When drawn')}${this.opsList(['onDiscard'],'battle','When discarded')}${this.opsList(['onExhaust'],'battle','When banished')}`,!!(c.inHandEnd||c.onDraw||c.onDiscard||c.onExhaust))}
${up}
${this.sec('Text and pool',`${this.F(['text'],'textarea','Custom text (empty: written from the effects)')}${this.F(['pool'],'list','Only for these heroes (ids, comma separated; empty: all)')}${this.F(['tags'],'list','Tags (comma separated, for filters and conditions)')}`,!!(c.text||c.pool||c.tags))}`;
 }
 heroForm(){
  return `${this.row(this.F(['name'],'text','Name'))}${this.artField(['art'],/^\d+$/.test(this.id)?this.id:null)}${this.F(['text'],'textarea','Description')}
${this.row(this.F(['lp'],'int','LP'),this.F(['atk'],'int','ATK'),this.F(['def'],'int','DEF'))}
${this.row(this.F(['energy'],'int','Energy'),this.F(['draw'],'int','Cards per turn'),this.F(['coins'],'int','Starting coins'),this.F(['order'],'int','Order in the hero list'),this.F(['unlockRuns'],'int','Unlocks after this many climbs'))}
${this.F(['relic'],'relicOrRandom','Starting relic').replace('A random relic','None')}
${this.sec('Starting deck',this.keyList(['deck'],'card'))}`;
 }
 enemyForm(){
  const e=this.cur,c=this.cardDb(this.artOf('enemies',this.id,e))||{},moves=Object.keys(e.moves||{});
  const mv=moves.map(k=>`<div class="ed-op move"><div class="ed-op-h"><b>Move ${this.esc(k)}</b><button data-ed="move-del" data-id="${this.esc(k)}" aria-label="Remove">✕</button></div><div class="ed-op-b">${this.F(['moves',k,'name'],'text','Name shown (optional)')}${this.opsList(['moves',k,'ops'],'battle','Does')}</div></div>`).join('');
  const powers=Object.entries(e.powers||{}).map(([k,n])=>`<span class="ed-chip">${this.esc(this.C().powers[k]?.name||k)} <input type="number" data-path="powers/${this.esc(k)}" data-type="int" value="${n}"><button data-ed="item-del" data-path="powers/${this.esc(k)}">✕</button></span>`).join('');
  return `${this.row(this.F(['name'],'text',`Name (empty: ${c.name||'card name'})`))}${this.artField(['art'],/^\d+$/.test(this.id)?this.id:null)}
${this.row(this.F(['atk'],'int',`ATK (empty: ${c.atk??'?'})`),this.F(['def'],'int',`DEF (empty: ${c.defense??'?'})`),this.F(['lp',0],'int','LP from'),this.F(['lp',1],'int','LP to'))}
${this.row(this.F(['boss'],'bool','Boss'))}${this.F(['text'],'textarea','Description (shown when tapped)')}
${this.sec('Starting powers',`<div class="ed-keys">${powers}<span class="ed-adder"><select data-adder="powers">${opt(Object.entries(this.C().powers).map(([k,x])=>[k,this.esc(x.name||k)]),'')}</select><button data-ed="power-add">+ Add</button></span></div>`,!!powers)}
${this.sec('Moves',`${mv}<button class="ed-add" data-ed="move-add">+ Add move</button>`)}
${this.sec('Move order',`${this.row(this.F(['ai','mode'],'select:cycle=In order (random start)|sequence=In order from the first|random=Random','Pattern'),this.F(['ai','first'],`select:${['=—',...moves].join('|')}`,'First move'),this.F(['ai','maxRepeat'],'int','Max repeats (random)'))}${this.F(['ai','order'],'list',`Order (keys: ${moves.join(', ')})`)}${e.ai?.mode==='random'?this.row(...moves.map(k=>this.F(['ai','weights',k],'num',`Weight ${k}`))):''}${this.row(this.F(['ai','lowLp','move'],`select:${['=—',...moves].join('|')}`,'At low LP use'),this.F(['ai','lowLp','pct'],'pct','When LP at or below'))}`)}`;
 }
 // Era act (user, 2026-12-09): which act's map the encounter appears on; "Every act" leaves it in all of them.
 encounterForm(){return `${this.row(this.F(['tier'],'select:easy=Easy (floors 1-5)|hard=Hard (floors 6+)|elite=Strong duel|boss=Boss','Tier'),this.F(['act'],"select:=Every act|1=Act 1 · Duel Monsters|2=Act 2 · GX|3=Act 3 · 5D's|4=Act 4 · ZEXAL|5=Act 5 · ARC-V|6=Act 6 · VRAINS",'Act'))}${this.sec('Opponents (up to 5)',this.keyList(['enemies'],'enemy'))}`}
 relicForm(){
  return `${this.row(this.F(['name'],'text','Name'))}${this.artField(['art'],/^\d+$/.test(this.id)?this.id:null)}
${this.row(this.S(['rarity'],[['starter','Starter'],['common','Common'],['uncommon','Uncommon'],['rare','Rare'],['special','Special (never offered)']],'Rarity'),this.F(['unlock'],'int','Hero level to unlock (empty: always)'))}
${this.triggers(['triggers'],[...ON_FIGHT.filter(([k])=>!['foeSpell','foeCard','death'].includes(k)),...ON_RUN])}
${this.sec('Passive',this.row(...MODS_RELIC.map(([k,t,l])=>this.F(['mods',k],t,l))),!!this.cur.mods)}
${this.sec('Text and pool',`${this.F(['text'],'textarea','Custom text (empty: written from the triggers)')}${this.F(['pool'],'list','Only for these heroes (ids, comma separated)')}`,!!this.cur.text)}`;
 }
 powerForm(){
  return `${this.row(this.F(['name'],'text','Name'),this.F(['debuff'],'bool','Debuff (Artifact negates it)'))}
${this.row(this.F(['decay'],'select:=Never|turnEnd=Loses stacks at its turn end|turnStart=Loses stacks at its turn start|all=Removed at its turn end','Fades'),this.F(['decayBy'],'int','Stacks lost each time'))}
${this.F(['text'],'textarea','Text')}
${this.sec('While active',this.row(...MODS_POWER.map(([k,t,l])=>this.F(['mods',k],t,l))),!!this.cur.mods)}
${this.triggers(['triggers'],ON_FIGHT)}`;
 }
 itemForm(){
  return `${this.row(this.F(['name'],'text','Name'))}${this.artField(['art'],/^\d+$/.test(this.id)?this.id:null)}
${this.row(this.S(['rarity'],[['common','Common'],['uncommon','Uncommon'],['rare','Rare'],['special','Special (never offered)']],'Rarity'),this.F(['anywhere'],'bool','Also usable outside a duel (heal, max LP)'))}
${this.row(this.F(['revive'],'pct','Saves you at 0 LP: heal to'),this.F(['reviveOnly'],'bool','Only works that way (cannot be used)'))}
${this.opsList(['ops'],'battle','When used')}
${this.sec('Text and pool',`${this.F(['text'],'textarea','Custom text (empty: written from the effects)')}${this.F(['pool'],'list','Only for these heroes (ids, comma separated)')}`,!!(this.cur.text||this.cur.pool))}`;
 }
 eventForm(){
  const o=this.cur.options||[];
  return `${this.row(this.F(['name'],'text','Name'))}${this.artField(['art'])}${this.F(['text'],'textarea','Text')}${this.row(this.F(['floors',0],'int','From floor'),this.F(['floors',1],'int','To floor'))}
${o.map((x,i)=>`<div class="ed-op"><div class="ed-op-h"><b>Option ${i+1}</b><button data-ed="item-del" data-path="options/${i}">✕</button></div><div class="ed-op-b">${this.F(['options',i,'label'],'text','Button text')}${this.row(this.F(['options',i,'need','coins'],'int','Needs coins'),this.F(['options',i,'need','lp'],'int','Needs more LP than'))}${this.opsList(['options',String(i),'ops'],'run','Does')}</div></div>`).join('')}<button class="ed-add" data-ed="item-add" data-path="options" data-tpl='{"label":"New option","ops":[]}'>+ Add option</button>`;
 }

 // ---- Actions ----
 async act(a,el){
  const s=this.tab,p=(el.dataset.path||'').split('/').filter(x=>x!=='');
  switch(a){
   case 'tab':this.tab=el.dataset.id;this.cur=null;this.id=null;this.query='';return this.render();
   case 'open':this.load(el.dataset.id);return this.render();
   case 'back':this.cur=null;this.id=null;return this.render();
   case 'new':{const id=this.newId(s);this.id=id;this.cur=TEMPLATES[s]();return this.commit(true)}
   case 'dup':{const id=this.newId(s);this.id=id;this.cur=clone(this.cur);if(this.cur.name)this.cur.name+=' (copy)';if(s==='cards'&&this.cur.art==null&&/^\d+$/.test(this.id))this.cur.art=Number(this.id);return this.commit(true)}
   case 'reset':if(!confirm('Undo your changes to this built-in entry?'))return;delete this.pack[s][this.id];this.dirty=true;setContent(this.pack);this.load(this.id);return this.render();
   case 'del':if(!confirm(`Delete ${this.nameOf(s,this.id)}?`))return;delete this.pack[s]?.[this.id];if(DEFAULT_CONTENT[s][this.id]!=null)(this.pack.removed[s]||=[]).push(this.id);this.dirty=true;setContent(this.pack);this.cur=null;this.id=null;return this.render();
   case 'restore':this.pack.removed[s]=(this.pack.removed[s]||[]).filter(x=>x!==el.dataset.id);this.dirty=true;setContent(this.pack);return this.render();
   case 'op-add':{const list=get(this.cur,p)||[],set=el.dataset.kind==='run'?RUN_OPS:OPS,first=el.dataset.kind==='run'?'coins':'damage';list.push({op:first,...clone(set[first].def)});put(this.cur,p,list);return this.commit(true)}
   case 'op-up':case 'op-down':{const i=+p.at(-1),list=get(this.cur,p.slice(0,-1)),j=a==='op-up'?i-1:i+1;if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];return this.commit(true)}
   case 'item-del':{const parent=get(this.cur,p.slice(0,-1)),k=p.at(-1);if(Array.isArray(parent))parent.splice(+k,1);else delete parent[k];return this.commit(true)}
   case 'item-add':{const list=get(this.cur,p)||[];list.push(JSON.parse(el.dataset.tpl));put(this.cur,p,list);return this.commit(true)}
   case 'key-add':{const sel=this.root.querySelector(`[data-adder="${CSS.escape(el.dataset.path)}"]`);if(!sel?.value)return;(this.lastAdd||={})[el.dataset.path]=sel.value;const list=get(this.cur,p)||[];if(s==='encounters'&&list.length>=5)return this.toast('5 opponents at most.');list.push(sel.value);put(this.cur,p,list);return this.commit(true)}
   case 'power-add':{const sel=this.root.querySelector('[data-adder="powers"]');if(!sel?.value)return;(this.cur.powers||={})[sel.value]=this.cur.powers[sel.value]||100;return this.commit(true)}
   case 'move-add':{const m=this.cur.moves||={};let k='a';for(let i=0;m[k];i++)k=String.fromCharCode(97+i);m[k]={ops:[]};if(this.cur.ai?.order)this.cur.ai.order.push(k);return this.commit(true)}
   case 'move-del':{const k=el.dataset.id;if(Object.keys(this.cur.moves).length<=1)return this.toast('An opponent needs at least one move.');delete this.cur.moves[k];if(this.cur.ai?.order)this.cur.ai.order=this.cur.ai.order.filter(x=>x!==k);if(this.cur.ai?.first===k)delete this.cur.ai.first;return this.commit(true)}
   case 'up-add':this.cur.up={ops:clone(this.cur.ops||[])};return this.commit(true);
   case 'up-ops':this.cur.up.ops=clone(this.cur.ops||[]);return this.commit(true);
   case 'up-del':delete this.cur.up;return this.commit(true);
   case 'art':return this.pickArt(p);
   case 'art-clear':put(this.cur,p,undefined);return this.commit(true);
   case 'json':return this.jsonDialog();
   case 'save':return this.save();
   case 'export':return this.exportDialog();
   case 'import':return this.importDialog();
   case 'test':return this.testDialog();
   case 'test-this':return this.testFn(this.id,null);
   case 'close':if(this.dirty&&!confirm('Close without saving your changes?'))return;this.destroy();return this.onClose();
  }
 }
 newId(s){const base={cards:'card',heroes:'hero',enemies:'foe',encounters:'enc',relics:'relic',powers:'power',events:'event',items:'item'}[s];let id;do id=`${base}-${Math.random().toString(36).slice(2,7)}`;while(this.C()[s][id]);return id}
 async save(){
  try{await this.saveFn(this.pack);this.dirty=false;this.toast('Climb content saved.');this.render()}
  catch(e){this.toast(`Not saved: ${e.message}`)}
 }
 // Art: search the card database, or upload a picture (cropped to a square and shrunk to 256 px).
 pickArt(p){
  this.dialog('Choose art',`<div class="ed-artpick"><input type="search" placeholder="Card name or id" data-art-q><label class="ed-upload">Upload a picture<input type="file" accept="image/*" data-art-file></label><div class="ed-artgrid"></div></div>`);
  const m=document.querySelector('#modal .ed-artpick');if(!m)return;
  const grid=m.querySelector('.ed-artgrid'),all=this.cardList()||[];
  const show=q=>{q=q.trim().toLowerCase();const hits=!q?[]:all.filter(c=>String(c.id)===q||c.name?.toLowerCase().includes(q)).slice(0,60);grid.innerHTML=hits.length?hits.map(c=>`<button data-art-id="${c.id}" title="${this.esc(c.name)}">${this.art(c.id)}<small>${this.esc(c.name)}</small></button>`).join(''):`<p class="ed-note">${q?'No card found.':'Type a card name.'}</p>`};
  show('');m.querySelector('[data-art-q]').addEventListener('input',e=>show(e.target.value));
  grid.addEventListener('click',e=>{const b=e.target.closest('[data-art-id]');if(!b)return;e.stopPropagation();put(this.cur,p,Number(b.dataset.artId));this.closeDialog();this.commit(true)});
  m.querySelector('[data-art-file]').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{put(this.cur,p,await squareImage(f,256));this.closeDialog();this.commit(true)}catch{this.toast('That picture could not be read.')}});
 }
 jsonDialog(){
  this.dialog(`${this.nameOf(this.tab,this.id)} as JSON`,`<textarea class="ed-json" spellcheck="false">${this.esc(JSON.stringify(this.cur,null,1))}</textarea><button class="primary" data-json-apply>Apply</button>`);
  document.querySelector('#modal [data-json-apply]')?.addEventListener('click',e=>{e.stopPropagation();try{const v=JSON.parse(document.querySelector('#modal .ed-json').value);if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Not an object');this.cur=v;this.closeDialog();this.commit(true)}catch(err){this.toast(`Invalid JSON: ${err.message}`)}});
 }
 // ---- Export and import (user, 2026-12-09: "an Export and import Button. The import should be able to Tick Off every
 // single change BY Card, relics etc"). Export: the whole pack. Import: every entry of the file that differs from what
 // you have is listed by section, each with a tick box, and only the ticked ones join your pack.
 packText(){return JSON.stringify({climbContent:1,...this.pack})}
 changeCount(p=this.pack){return SECTIONS.reduce((a,[s])=>a+Object.keys(p[s]||{}).length+(p.removed?.[s]||[]).filter(id=>DEFAULT_CONTENT[s][id]).length,0)}
 exportDialog(){
  const text=this.packText(),n=this.changeCount();
  this.dialog('Export',`<div class="ed-io"><p>Your pack holds ${n} change${n===1?'':'s'}: new or changed entries and deleted built-ins (${Math.max(1,Math.round(text.length/1024))} KB).${this.dirty?' Unsaved changes are included.':''} Copy it or save it as a file to share it.</p><textarea class="ed-json" readonly spellcheck="false">${this.esc(text)}</textarea><div class="cl-choices"><button class="primary" data-io="file">Save as file</button><button data-io="copy">Copy</button></div></div>`);
  const m=document.querySelector('#modal .ed-io');if(!m)return;
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-io]');if(!b)return;e.stopPropagation();const ta=m.querySelector('.ed-json');
   if(b.dataset.io==='copy'){try{await navigator.clipboard.writeText(ta.value);this.toast('Copied.')}catch{ta.select();this.toast('Select all and copy.')}}
   if(b.dataset.io==='file'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ta.value],{type:'application/json'}));a.download='labyrinth-run-pack.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}});
 }
 importDialog(){
  this.dialog('Import',`<div class="ed-io"><p>Choose a pack file or paste its text. Next you tick which cards, heroes, relics and other changes to take.</p><div class="cl-choices"><label class="ed-upload">Choose a file<input type="file" accept=".json,application/json,text/plain" data-io-file></label></div><textarea class="ed-json ed-json-short" spellcheck="false" placeholder="…or paste a pack here" data-io-text></textarea><div class="cl-choices"><button class="primary" data-io="read">Show the changes</button><button data-io="clear">Delete my whole pack</button></div></div>`);
  const m=document.querySelector('#modal .ed-io');if(!m)return;
  const read=raw=>{let v;try{v=JSON.parse(raw)}catch(e){return this.toast(`Not a pack: ${e.message}`)}
   if(!v||typeof v!=='object'||Array.isArray(v))return this.toast('Not a pack.');
   const ch=this.packChanges(v);if(!ch.length)return this.toast('Nothing to import: you already have every entry of this pack.');this.pickChanges(ch)};
  m.addEventListener('click',e=>{const b=e.target.closest('[data-io]');if(!b)return;e.stopPropagation();
   if(b.dataset.io==='read')read(m.querySelector('[data-io-text]').value);
   if(b.dataset.io==='clear'&&confirm('Delete every custom entry and restore all built-ins? (Save afterwards to keep it.)')){this.pack={removed:{}};setContent(this.pack);this.dirty=true;this.cur=null;this.id=null;this.closeDialog();this.render()}});
  m.querySelector('[data-io-file]')?.addEventListener('change',async e=>{const f=e.target.files?.[0];if(f)read(await f.text())});
 }
 // Every entry of an imported pack that would change something here: new, a change of a built-in, a replacement of
 // your own version, or a deletion of a built-in. Entries you already have exactly are left out.
 packChanges(v){
  const out=[],C=this.C(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),gone=(s,id)=>(this.pack.removed?.[s]||[]).includes(id);
  for(const [s,label] of SECTIONS){
   const got=v[s]&&typeof v[s]==='object'&&!Array.isArray(v[s])?v[s]:{};
   for(const [id,x] of Object.entries(got)){
    if(!x||typeof x!=='object'||Array.isArray(x))continue;
    const mine=this.pack[s]?.[id],base=DEFAULT_CONTENT[s]?.[id];
    if(mine!=null?same(mine,x):base!=null&&same(base,x)&&!gone(s,id))continue;
    const old=C[s]?.[id]||mine||base,kind=mine!=null?'replaces':base!=null?(gone(s,id)?'restores':'changes'):'new';
    out.push({s,label,id,x,kind,fields:old&&kind!=='new'?diffKeys(old,x):[]});
   }
   for(const id of Array.isArray(v.removed?.[s])?v.removed[s]:[])
    if(DEFAULT_CONTENT[s]?.[id]!=null&&!gone(s,id))out.push({s,label,id,kind:'delete'});
  }
  return out;
 }
 pickChanges(ch){
  const C=this.C(),tag={new:'New',changes:'Changes the built-in',replaces:'Replaces your version',restores:'Brings back a deleted built-in',delete:'Deletes the built-in'};
  const groups=SECTIONS.map(([s,l])=>[s,l,ch.map((c,i)=>[c,i]).filter(([c])=>c.s===s)]).filter(g=>g[2].length);
  const name=(s,id,x)=>{if(s==='encounters')return (x?.enemies||[]).map(e=>ch.find(c=>c.s==='enemies'&&c.id===e)?.x?.name||this.enemyName(e)).join(' + ')||id;if(s==='enemies')return x?.name||this.cardDb(this.artOf(s,id,x))?.name||id;return x?.name||id};
  const art=(s,id,x)=>s==='encounters'?this.artOf('enemies',x?.enemies?.[0],ch.find(c=>c.s==='enemies'&&c.id===x?.enemies?.[0])?.x||C.enemies[x?.enemies?.[0]]):this.artOf(s,id,x);
  const row=([c,i])=>{const x=c.x||C[c.s]?.[c.id]||DEFAULT_CONTENT[c.s]?.[c.id];
   return `<label class="ed-imp-row k-${c.kind}"><input type="checkbox" data-imp="${i}" checked>${this.art(art(c.s,c.id,x),'ed-imp-art')}<span><strong>${this.esc(name(c.s,c.id,x))}</strong><small><b>${tag[c.kind]}</b>${c.fields?.length?` · ${this.esc(c.fields.slice(0,6).join(', '))}${c.fields.length>6?'…':''}`:''}</small></span></label>`};
  this.dialog('Import: tick the changes to take',`<div class="ed-imp"><div class="ed-imp-bar"><button data-imp-all="1">Tick all</button><button data-imp-all="0">Untick all</button><span data-imp-count></span></div>${groups.map(([s,l,rows])=>`<section><h4><label><input type="checkbox" data-imp-sec="${s}" checked> ${l} <small>(${rows.length})</small></label></h4>${rows.map(row).join('')}</section>`).join('')}<div class="cl-choices"><button class="primary" data-imp-go>Import</button><button data-imp-back>Back</button></div></div>`);
  const m=document.querySelector('#modal .ed-imp');if(!m)return;
  const boxes=()=>[...m.querySelectorAll('[data-imp]')],ticked=()=>boxes().filter(b=>b.checked).map(b=>ch[b.dataset.imp]);
  const count=()=>{const n=ticked().length,go=m.querySelector('[data-imp-go]');m.querySelector('[data-imp-count]').textContent=`${n} of ${ch.length} ticked`;go.textContent=n?`Import ${n} change${n===1?'':'s'}`:'Import';go.disabled=!n;
   for(const sec of m.querySelectorAll('[data-imp-sec]')){const bs=boxes().filter(b=>ch[b.dataset.imp].s===sec.dataset.impSec),k=bs.filter(b=>b.checked).length;sec.checked=k===bs.length;sec.indeterminate=k>0&&k<bs.length}};
  m.addEventListener('change',e=>{const sec=e.target.dataset?.impSec;if(sec!=null)for(const b of boxes())if(ch[b.dataset.imp].s===sec)b.checked=e.target.checked;count()});
  m.addEventListener('click',e=>{
   const all=e.target.closest('[data-imp-all]');if(all){e.stopPropagation();for(const b of boxes())b.checked=all.dataset.impAll==='1';count();return}
   if(e.target.closest('[data-imp-back]')){e.stopPropagation();this.importDialog();return}
   if(!e.target.closest('[data-imp-go]'))return;e.stopPropagation();
   let take=ticked();
   // A ticked entry that uses one left out (a hero's deck cards, an encounter's opponents, a card's power...).
   const ids=new Set(take.map(c=>c.s+':'+c.id)),used=new Set();for(const c of take)strings(c.x,used);
   const missing=ch.filter(c=>c.kind!=='delete'&&!ids.has(c.s+':'+c.id)&&used.has(c.id)&&C[c.s]?.[c.id]==null);
   if(missing.length&&confirm(`Ticked entries use ${missing.length} you left out (${missing.slice(0,5).map(c=>name(c.s,c.id,c.x)).join(', ')}${missing.length>5?'…':''}). Take those too?`))take=[...take,...missing];
   this.applyImport(take)});
  count();
 }
 applyImport(list){
  const next=clone(this.pack);next.removed||={};
  for(const c of list){
   const rm=next.removed[c.s];
   if(c.kind==='delete'){next.removed[c.s]=[...new Set([...(rm||[]),c.id])];if(next[c.s])delete next[c.s][c.id];continue}
   (next[c.s]||={})[c.id]=clone(c.x);if(rm)next.removed[c.s]=rm.filter(k=>k!==c.id);
  }
  try{setContent(next)}catch(e){try{setContent(this.pack)}catch{}return this.toast(`Import failed: ${e.message}`)}
  this.pack=next;this.dirty=true;this.cur=null;this.id=null;this.closeDialog();this.toast(`Imported ${list.length} change${list.length===1?'':'s'}. Save to keep them.`);this.render();
 }
 testDialog(){
  const C=this.C(),enc=Object.keys(C.encounters),heroes=Object.keys(C.heroes).sort((a,b)=>(C.heroes[a].order??99)-(C.heroes[b].order??99));
  this.dialog('Test fight',`<p>A practice duel with the hero's starting deck and relic, using your unsaved changes. Nothing is saved.</p><label class="ed-f"><span>Hero</span><select data-t-hero>${opt(heroes.map(k=>[this.esc(k),this.esc(C.heroes[k].name||k)]),heroes[0])}</select></label><label class="ed-f"><span>Encounter</span><select data-t-enc>${opt(enc.map(k=>[this.esc(k),`${this.esc(C.encounters[k].tier)}: ${this.esc(this.nameOf('encounters',k))}`]),enc[0])}</select></label><button class="primary" data-t-go>Fight</button>`);
  document.querySelector('#modal [data-t-go]')?.addEventListener('click',e=>{e.stopPropagation();const m=document.querySelector('#modal'),h=m.querySelector('[data-t-hero]').value,en=m.querySelector('[data-t-enc]').value;this.closeDialog();this.testFn(en,h)});
 }
}

// A picture file as a square JPEG data URL (center crop).
export function squareImage(file,size=256){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=size;const s=Math.min(img.width,img.height),g=c.getContext('2d');g.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,size,size);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.8))};
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('bad image'))};img.src=url;
 });
}
export {OPS,RUN_OPS,CONDS};
