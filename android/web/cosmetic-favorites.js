// Favourite cosmetics (user, 2026-12-01: "can you add a favorite option for cosmetics and in the screen of gauntlets,
// draft night, table one in progress add a button, that shows you an overview of favorite cosmetics, that you can change
// to"). Every option of the four pickers (duel look, card sleeve, duel mat, coin) gets a star; the starred keys live in
// settings.favorites per picker. The overview reuses the pickers' own markup, keeping the starred options only, so
// choosing one there goes through the same change handlers as the Cosmetics page.

// The pickers' radio names, in the order the overview lists them.
export const FAV_KINDS=[['duel-theme','Duel Look'],['card-sleeve','Card Sleeve'],['duel-mat','Duel Mat'],['duel-coin','Coin']];
const KIND=new Set(FAV_KINDS.map(([k])=>k));
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>';

const list=(settings,kind)=>Array.isArray(settings?.favorites?.[kind])?settings.favorites[kind]:[];
export const isFavorite=(settings,kind,key)=>list(settings,kind).includes(String(key));
export const favoriteCount=settings=>FAV_KINDS.reduce((n,[k])=>n+list(settings,k).length,0);

// Stars or unstars one option; returns whether it is a favourite now.
export function toggleFavorite(settings,kind,key){
 if(!KIND.has(kind))return false;
 const fav=settings.favorites&&typeof settings.favorites==='object'?settings.favorites:(settings.favorites={});
 const now=list(settings,kind).filter(k=>k!==String(key)),on=now.length===list(settings,kind).length;
 fav[kind]=on?[...now,String(key)]:now;
 return on;
}

// Adds the star to every option under root that has none yet and shows each one's state. Locked sleeves get none.
export function markFavorites(root,settings){
 if(!document.getElementById('cos-fav-style')){const s=document.createElement('style');s.id='cos-fav-style';s.textContent=FAV_STYLE;document.head.append(s)}
 for(const input of root.querySelectorAll('input[type="radio"]')){
  if(!KIND.has(input.name))continue;
  const label=input.closest('label');if(!label||label.classList.contains('locked'))continue;
  let b=label.querySelector(':scope>.cos-fav');
  if(!b){b=document.createElement('button');b.type='button';b.className='cos-fav';b.dataset.favKind=input.name;b.dataset.favKey=input.value;b.innerHTML=STAR;label.append(b)}
  const on=isFavorite(settings,input.name,input.value);
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
  const t=on?'Remove from favorites':'Add to favorites';b.title=t;b.setAttribute('aria-label',t);
 }
}

// Keeps the stars on options the pickers add later (the mats and coins fill in once IndexedDB answers).
export function watchFavorites(root,settings){
 markFavorites(root,settings);
 const seen=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList?.contains('cos-fav'))))markFavorites(root,settings)});
 seen.observe(root,{childList:true,subtree:true});
 return seen;
}

// The overview: only the starred options stay in each picker (the equipped one stays too, so the player sees what is
// on now), with a note where a picker has none.
export function keepFavorites(root,settings){
 for(const [kind] of FAV_KINDS)for(const input of root.querySelectorAll(`input[type="radio"][name="${kind}"]`)){
  if(!input.checked&&!isFavorite(settings,kind,input.value))input.closest('label')?.remove();
 }
 for(const picker of root.querySelectorAll('[role="radiogroup"]')){
  const empty=!picker.querySelector('label .cos-fav.on');
  picker.closest('.cos-fav-group')?.classList.toggle('cos-fav-empty',empty);
 }
}

export const FAV_STYLE=`
.cos-fav{position:absolute;top:3px;left:3px;z-index:2;display:grid;place-items:center;width:26px;height:26px;min-height:0;margin:0;padding:0;border:1px solid #fff5;border-radius:50%;background:#000a;color:#fff9;cursor:pointer;opacity:.85}
.cos-fav svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
.cos-fav:hover,.cos-fav:focus-visible{opacity:1;color:#fff;border-color:#fff}
.cos-fav.on{opacity:1;color:#ffd257;border-color:#ffd25799;background:#000c}.cos-fav.on svg{fill:currentColor}
.cos-favs .mat-actions,.cos-favs .mat-note,.cos-favs [data-skin-status],.cos-favs .sleeve-sort,.cos-favs .sleeve-credit,.cos-favs .sleeve-count,.cos-favs .set-text small,.cos-favs .mat-remove{display:none!important}
.cos-favs{max-height:min(70vh,640px);overflow-y:auto}
.cos-favs .set-row{display:block;cursor:default}.cos-favs .set-text{display:block;margin-bottom:8px}
.cos-favs .duel-looks{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}
.cos-favs .sleeve-picker{max-height:none;overflow:visible}
.cos-fav-note{display:none;margin:4px 0 0;font-size:13px;opacity:.75}.cos-fav-empty .cos-fav-note{display:block}
.cos-fav-hint{margin:2px 0 6px;opacity:.8}
`;
