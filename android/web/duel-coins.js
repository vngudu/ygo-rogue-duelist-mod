// Duel coins (user, 2026-11-30: "build the coin option and convert from master duel").
// state.settings.coin: '' (the drawn coin of toss-3d.js), 'custom' (the player's own heads and tails pictures, kept on
// this device only, like the custom duel mat) or 'pcoin:<id>', a built-in coin from assets/personal/coins
// (tools/convert_md_coins.py: Master Duel's coins, a personal import that only a local --sync-only build carries).
// The chosen faces go to toss-3d.js, which draws them on every coin toss.
// A namespace import, not a named one: a browser holding an older cached toss-3d.js (without setCoinFaces) would
// otherwise fail to load the whole game (2026-11-30). With an old copy the coin simply stays the drawn one.
import * as toss from './toss-3d.js';
const setCoinFaces=faces=>toss.setCoinFaces?.(faces);
const CUSTOM_KEY='rogue-duel-coin-custom',SIDE=256;

export function customCoin(){try{const v=JSON.parse(localStorage.getItem(CUSTOM_KEY)||'null');return v&&v.heads&&v.tails?v:null}catch{return null}}

let builtIn=null;
export function listBuiltInCoins(){
 if(!builtIn)builtIn=fetch('assets/personal/coins/index.json').then(r=>r.ok?r.json():{coins:[]}).then(j=>(j.coins||[]).filter(c=>/^[a-z0-9-]{1,64}$/.test(c.id))).catch(()=>[]);
 return builtIn;
}
const builtInFaces=id=>({heads:`assets/personal/coins/${id}/heads.png`,tails:`assets/personal/coins/${id}/tails.png`});

export async function applyCoin(key){
 if(key==='custom'){setCoinFaces(customCoin());return}
 if(typeof key==='string'&&key.startsWith('pcoin:')){const id=key.slice(6);const list=await listBuiltInCoins();setCoinFaces(list.some(c=>c.id===id)?builtInFaces(id):null);return}
 setCoinFaces(null);
}

// One side of the player's coin: cropped to a centred square, SIDE px, PNG with a round cut-out.
async function face(file){
 if(!file||!/^image\//.test(file.type))throw new Error('Choose an image file for each side.');
 const url=URL.createObjectURL(file);
 try{
  const img=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error('This picture could not be read.'));i.src=url});
  const s=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=SIDE;
  const g=c.getContext('2d');g.beginPath();g.arc(SIDE/2,SIDE/2,SIDE/2,0,Math.PI*2);g.clip();
  g.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,SIDE,SIDE);
  return c.toDataURL('image/png');
 }finally{URL.revokeObjectURL(url)}
}
// side: 'heads' or 'tails'. The other side keeps its picture, or copies this one until it gets its own.
export async function storeCustomCoin(side,file){
 const data=await face(file),old=customCoin()||{};
 const next={heads:side==='heads'?data:(old.heads||data),tails:side==='tails'?data:(old.tails||data)};
 try{localStorage.setItem(CUSTOM_KEY,JSON.stringify(next))}catch{throw new Error('These pictures are too large to keep on this device.')}
 return next;
}

// The Cosmetics section: the drawn coin, the built-in coins (added once their list loads) and the player's own.
export function coinSetting(chosen,esc){
 const custom=customCoin();
 const option=(key,name,src)=>`<label class="sleeve-option coin-option" title="${esc(name)}"><input type="radio" name="duel-coin" value="${esc(key)}" ${chosen===key?'checked':''}>${src?`<img src="${esc(src)}" alt="" loading="lazy">`:'<i class="coin-default"></i>'}<span>${esc(name)}</span></label>`;
 return `<div class="set-row set-sleeves set-coins"><span class="set-text"><b>Coin</b><small>The coin of every coin toss in a duel. Your own pictures stay on this device.</small></span><div class="sleeve-picker coin-picker" role="radiogroup" aria-label="Coin">${option('','Classic','')}<span data-coin-builtin hidden></span>${custom?option('custom','Your coin',custom.heads):''}</div><div class="mat-actions"><label class="mat-upload"><input type="file" accept="image/*" data-coin-upload="heads" hidden><span>${custom?'Replace':'Use your own'} heads picture</span></label><label class="mat-upload"><input type="file" accept="image/*" data-coin-upload="tails" hidden><span>${custom?'Replace':'Use your own'} tails picture</span></label></div></div>`;
}
export async function fillCoinOptions(chosen,esc){
 const slot=document.querySelector('[data-coin-builtin]');if(!slot)return;
 const list=await listBuiltInCoins();
 slot.outerHTML=list.map(c=>{const key='pcoin:'+c.id,lock=globalThis.tcgLocks?.locked('coin',c.id);return `<label class="sleeve-option coin-option${lock?' locked':''}" title="${esc(c.name)}"${lock?` data-tcg-lock="coin:${esc(c.id)}"`:''}><input type="radio" name="duel-coin" value="${esc(key)}" ${chosen===key?'checked':''} ${lock?'aria-disabled="true"':''}><img src="assets/personal/coins/${esc(c.id)}/heads.png" alt="" loading="lazy"><span>${esc(c.name)}</span></label>`}).join('');
}
