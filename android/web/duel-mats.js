// Duel mats (user, 2026-11-30: "custom duel mats ... put a background picture there and the UI zones lay on top of it").
// state.settings.mat: '' (none), a built-in mat id (assets/mats/<id>.jpg, tools/generate_duel_mats.py) or 'custom', the
// player's own picture. That picture stays on this device only (localStorage, scaled down to a JPEG), never in the
// settings file or a cloud save. The mat sits under the field zones of every duel, which turn see-through over it.
// 'skin:<id>' is an EDOPro skin converted on this device (edopro-skin.js): its background fills the duel screen and
// each zone gets its own tile.
import {applySkin,listSkins,listBuiltInSkins} from './edopro-skin.js';
export const MATS=[['','None'],['midnight-grid','Midnight Grid'],['ember-field','Ember Field'],['arcane-rings','Arcane Rings'],['jade-stone','Jade Stone'],['desert-dusk','Desert Dusk']];
const CUSTOM_KEY='rogue-duel-mat-custom';
const MAX_SIDE=1600;

export function customMat(){try{return localStorage.getItem(CUSTOM_KEY)||''}catch{return ''}}
export function matImage(key){if(key==='custom')return customMat();return MATS.some(([id])=>id&&id===key)?`assets/mats/${key}.jpg`:''}

// Sets <html data-mat> and --mat-image; the CSS (mobile.css, "Duel mats") does the rest.
export function applyMat(key){
 // 'skin:<id>' a skin stored on this device, 'pskin:<id>' a built-in one (assets/personal/skins).
 const html=document.documentElement,skin=typeof key!=='string'?null:key.startsWith('skin:')?key.slice(5):key.startsWith('pskin:')?'p:'+key.slice(6):null;
 void applySkin(skin);
 const src=skin?'':matImage(key);
 if(src){html.dataset.mat=key;html.style.setProperty('--mat-image',`url("${src}")`)}
 else{delete html.dataset.mat;html.style.removeProperty('--mat-image')}
}

// The player's picture, scaled so its longer side is at most MAX_SIDE, as a JPEG data URL. Throws a readable message.
export async function storeCustomMat(file){
 if(!file||!/^image\//.test(file.type))throw new Error('Choose an image file.');
 const url=URL.createObjectURL(file);
 try{
  const img=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error('This picture could not be read.'));i.src=url});
  const scale=Math.min(1,MAX_SIDE/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  let data=c.toDataURL('image/jpeg',.85);if(data.length>2_500_000)data=c.toDataURL('image/jpeg',.6);
  try{localStorage.setItem(CUSTOM_KEY,data)}catch{throw new Error('This picture is too large to keep on this device.')}
  return data;
 }finally{URL.revokeObjectURL(url)}
}

// The Cosmetics section: the built-in mats, then the player's own picture (upload or replace).
export function matSetting(chosen,esc){
 const custom=customMat();
 const option=(key,name,src)=>`<label class="sleeve-option mat-option" title="${esc(name)}"><input type="radio" name="duel-mat" value="${esc(key)}" ${chosen===key?'checked':''}>${src?`<img src="${esc(src)}" alt="" loading="lazy">`:'<i class="mat-none"></i>'}<span>${esc(name)}</span></label>`;
 return `<div class="set-row set-sleeves set-mats"><span class="set-text"><b>Duel Mat</b><small>A picture under the field zones in every duel. Your own picture stays on this device.</small></span><div class="sleeve-picker mat-picker" role="radiogroup" aria-label="Duel Mat">${MATS.map(([id,name])=>option(id,name,id?matImage(id):'')).join('')}${custom?option('custom','Your picture',custom):''}<span data-mat-skins hidden></span></div><div class="mat-actions"><label class="mat-upload"><input type="file" accept="image/*" data-mat-upload hidden><span>${custom?'Replace your picture':'Use your own picture'}</span></label><label class="mat-upload"><input type="file" webkitdirectory multiple data-skin-upload hidden><span>Load EDOPro skin folder</span></label></div><p class="mat-skin-status" data-skin-status hidden></p><small class="mat-note">EDOPro skins are converted and kept on this device only.</small></div>`;
}

// The converted EDOPro skins, added to the picker once IndexedDB answers (each with a remove button).
export async function fillSkinOptions(chosen,esc){
 const slot=document.querySelector('[data-mat-skins]');if(!slot)return;
 const [skins,builtIn]=await Promise.all([listSkins(),listBuiltInSkins()]);
 const fixed=builtIn.map(s=>{const key='pskin:'+s.id,lock=globalThis.tcgLocks?.locked('field',s.id);return `<label class="sleeve-option mat-option mat-skin${lock?' locked':''}" title="${esc(s.name)}"${lock?` data-tcg-lock="field:${esc(s.id)}"`:''}><input type="radio" name="duel-mat" value="${esc(key)}" ${chosen===key?'checked':''} ${lock?'aria-disabled="true"':''}><img src="assets/personal/skins/${esc(s.id)}/thumb.jpg" alt="" loading="lazy"><span>${esc(s.name)}</span></label>`}).join('');
 slot.outerHTML=fixed+skins.map(s=>{const key='skin:'+s.id;return `<label class="sleeve-option mat-option mat-skin" title="${esc(s.name)}"><input type="radio" name="duel-mat" value="${esc(key)}" ${chosen===key?'checked':''}><img src="${esc(s.thumb)}" alt="" loading="lazy"><span>${esc(s.name)}</span><button type="button" class="mat-remove" data-skin-remove="${esc(s.id)}" aria-label="Remove ${esc(s.name)}" title="Remove">×</button></label>`}).join('')||'';
}
