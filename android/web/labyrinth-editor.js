// The Labyrinth Run editor on its own page, for PC (user, 2026-12-09: "Also build an Editor for PC"). It is the same
// editor as in the game (climb-editor.js) with the wide layout: the list on the left, the entry and its preview beside
// it. It needs no game boot: the card database comes from content.json, card pictures from assets/cards. The pack is
// kept in this browser (IndexedDB) and goes to the game with Export there and Import in the game's editor (which lets
// you tick every change).
import {ClimbEditor} from './climb-editor.js?v=4';
import {setContent} from './climb-engine.js';

const app=document.getElementById('app'),modal=document.getElementById('modal'),toastEl=document.getElementById('toast');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer=0;
const toast=text=>{toastEl.textContent=text;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),3200)};
const dialog=(title,body)=>{modal.innerHTML=`<div class="modal-head">${title?`<h2>${esc(title)}</h2>`:''}<button data-pc-close>Close</button></div>${body}`;if(!modal.open)modal.showModal()};
const closeDialog=()=>{if(modal.open)modal.close();modal.innerHTML=''};
modal.addEventListener('click',e=>{if(e.target.closest('[data-pc-close]')||e.target===modal)closeDialog()});

// The pack: one IndexedDB record (uploaded pictures are data URLs and may exceed localStorage).
const DB='labyrinth-editor',STORE='pack';
const db=()=>new Promise((ok,bad)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
async function loadPack(){const d=await db();return new Promise((ok,bad)=>{const r=d.transaction(STORE).objectStore(STORE).get('pack');r.onsuccess=()=>ok(r.result||{});r.onerror=()=>bad(r.error)})}
async function savePack(pack){const d=await db();return new Promise((ok,bad)=>{const t=d.transaction(STORE,'readwrite');t.objectStore(STORE).put(JSON.parse(JSON.stringify(pack)),'pack');t.oncomplete=()=>ok(true);t.onerror=()=>bad(t.error)})}

async function start(){
 let cards=[];
 try{const c=await fetch('content.json').then(r=>r.json());cards=[...c.cards,...(c.tokenCards||[]),...(c.gauntletCards||[])]}
 catch(e){console.error(e);toast('The card database could not be read: card names and art search are missing.')}
 const byId=new Map();for(const c of cards)if(!byId.has(c.id))byId.set(c.id,c);
 const list=[...byId.values()];
 let pack={};try{pack=await loadPack()}catch(e){console.error(e);toast('Your saved pack could not be read.')}
 try{setContent(pack)}catch(e){console.error('The saved pack could not be used',e);pack={};setContent({})}
 const editor=new ClimbEditor({root:app,custom:pack,image:id=>`assets/cards/${Number(id)}.jpg`,cardDb:id=>byId.get(Number(id)),cardList:()=>list,esc,toast,dialog,closeDialog,
  save:async p=>{await savePack(p);return true},test:()=>toast('Test fights run in the game.'),onClose:()=>{},pc:true});
 editor.open();
 // Ctrl+S saves; leaving with unsaved changes asks first.
 addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(editor.dirty)void editor.save()}});
 addEventListener('beforeunload',e=>{if(editor.dirty){e.preventDefault();e.returnValue=''}});
}
start().catch(e=>{console.error(e);app.innerHTML=`<p class="pc-loading">The editor could not start: ${esc(e.message)}</p>`});
