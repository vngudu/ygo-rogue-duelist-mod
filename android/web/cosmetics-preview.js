// Cosmetics preview (user, 2026-12-01: "the cosmetics need like one bigger detail preview window"). One large panel
// beside the pickers (above them on narrow screens) shows a small duel board with the chosen Duel Mat or skin, the
// card sleeve on both decks and a set card, and the coin's two sides. Pointing at (or focusing) any option shows that
// option instead until the pointer leaves; a Duel Look shows its own picture over the board.
import {matImage} from './duel-mats.js';
// Namespace import: an older cached edopro-skin.js (without these exports) must not stop the game loading.
import * as skins from './edopro-skin.js';
import {customCoin} from './duel-coins.js';

const CATEGORY={'duel-theme':'Duel Look','card-sleeve':'Card Sleeve','duel-mat':'Duel Mat','duel-coin':'Coin'};
const HEADS='<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="33"/><path d="M25 59H54L47 52V46L52 43V38L57 36L52 29C53 16 32 13 27 26C22 34 28 43 32 47V52Z"/></svg>';
const TAILS='<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="33"/><path d="M40 18L46 33L63 34L50 45L54 62L40 53L26 62L30 45L17 34L34 33Z"/></svg>';
// The board: 7 columns (a pile column on each side of the five zones) and 5 rows (the opponent's Spell & Trap and
// Monster rows, the middle strip with the Extra Monster Zones, yours). Each cell names the skin tile it shows.
const ROWS=[
 ['p1-deck','p1-s4','p1-s3','p1-s2','p1-s1','p1-s0','p1-extra'],
 ['p1-grave','p1-m4','p1-m3','p1-m2','p1-m1','p1-m0','p1-field'],
 ['','','emzL','','emzR','',''],
 ['p0-field','p0-m0','p0-m1','p0-m2','p0-m3','p0-m4','p0-grave'],
 ['p0-extra','p0-s0','p0-s1','p0-s2','p0-s3','p0-s4','p0-deck']];
const BACKS=new Set(['p1-deck','p0-deck','p0-s2']);  // the sleeve: both decks and one set card

const STYLE=`
.cosmetics.has-preview{display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,52%);column-gap:18px;align-items:start;max-width:1500px}
.cosmetics .cos-list{grid-column:1;grid-row:1;min-width:0}.cosmetics .cos-list>.set-group{width:100%;margin-bottom:14px}
.cos-preview{grid-column:2;grid-row:1;position:sticky;top:6px;display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #53798466;border-radius:12px;background:#071820e6;box-shadow:0 8px 28px #0008}
.cos-head{display:flex;align-items:baseline;gap:8px;min-width:0}
.cos-head small{color:#8fb1bd;font-size:12px;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}
.cos-head b{color:#ffe2a3;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cos-head em{margin-left:auto;color:#8ea3ad;font-size:12px;font-style:normal;white-space:nowrap}
.cos-scene{position:relative;aspect-ratio:16/11;overflow:hidden;border-radius:9px;background:#05080c linear-gradient(#04171988,#031017aa),url('textures/bg.png') center/cover;isolation:isolate}
.cos-scene.skin-cover{background:#05080c var(--cos-bg) center/cover no-repeat}
.cos-half{position:absolute;left:0;right:0;z-index:-1;background:var(--cos-bg) no-repeat;background-size:var(--w) var(--h)}
.cos-board{position:absolute;left:8%;right:8%;top:7%;bottom:7%;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:1fr 1fr .45fr 1fr 1fr;gap:3%  1.2%}
.cos-board.has-mat::before{content:'';position:absolute;inset:-2% -1.5%;z-index:-1;border-radius:10px;background:var(--cos-mat) center/cover no-repeat;box-shadow:0 0 0 1px #ffffff26,0 6px 24px #000a}
.cos-cell{position:relative;min-width:0;border-radius:4px;border:1px solid #ffffff4d;background:#04101833;box-shadow:inset 0 0 8px #0006}
.cos-cell.empty{visibility:hidden}
.cos-cell.tile{border-color:transparent;box-shadow:none;background:var(--tile) center/100% 100% no-repeat}
.cos-cell img.cos-back{position:absolute;inset:4%;width:92%;height:92%;object-fit:contain;filter:drop-shadow(0 2px 3px #000a)}
.cos-look{position:absolute;inset:0;z-index:2;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .15s}
.cos-scene.show-look .cos-look{opacity:1}
.cos-strip{display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:#cfe0e6;font-size:13px}
.cos-coin{display:flex;align-items:center;gap:6px}
.cos-face{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;box-sizing:border-box;border:1.5px solid #e8cc89;background:#30291a;overflow:hidden}
.cos-face img{width:100%;height:100%;object-fit:contain}
.cos-face svg{width:100%;height:100%;fill:none;stroke:#eddaa7;stroke-width:1.6;stroke-linejoin:round}
.cos-face.pic{border:0;background:none}
.cos-coin span{display:flex;flex-direction:column;line-height:1.25}.cos-coin small{color:#8ea3ad;font-size:11px}
.cos-strip .cos-sleeve{height:84px;aspect-ratio:428/614;object-fit:cover;border-radius:3px;box-shadow:0 2px 6px #0008}
.cos-strip .cos-themeimg{height:84px;aspect-ratio:16/9;object-fit:cover;border-radius:4px;box-shadow:0 2px 6px #0008}
.cos-strip .cos-item{display:flex;align-items:center;gap:6px}
.cos-strip .cos-item span{display:flex;flex-direction:column;line-height:1.25}.cos-strip .cos-item small{color:#8ea3ad;font-size:11px}
@media(max-width:899px){
 .cosmetics.has-preview{display:flex;flex-direction:column}
 .cos-preview{order:-1;z-index:5;top:0;padding:8px}
 .cos-scene{aspect-ratio:auto;height:min(24vh,50vw)}
 .cos-strip{gap:8px}
 .cos-strip .cos-sleeve,.cos-strip .cos-themeimg{height:40px}.cos-face{width:34px;height:34px}
}`;
function styles(){if(document.getElementById('cos-preview-css'))return;const s=document.createElement('style');s.id='cos-preview-css';s.textContent=STYLE;document.head.appendChild(s)}

export function previewMarkup(){
 styles();
 const cells=ROWS.flatMap(r=>r.map(k=>`<div class="cos-cell${k?'':' empty'}" data-tile="${k}">${BACKS.has(k)?'<img class="cos-back" alt="">':''}</div>`)).join('');
 return `<aside class="cos-preview" aria-label="Preview"><div class="cos-head"><small data-cos-cat>Preview</small><b data-cos-name></b><em data-cos-state></em></div><div class="cos-scene"><div class="cos-half top"></div><div class="cos-half bottom"></div><div class="cos-board">${cells}</div><img class="cos-look" alt=""></div><div class="cos-strip"></div></aside>`;
}

// page: the Cosmetics scroll box (.cosmetics). Wires the preview to its pickers; call once per render.
export function attachPreview(page,esc){
 const box=page?.querySelector('.cos-preview');if(!box)return;
 page.classList.add('has-preview');
 const scene=box.querySelector('.cos-scene'),board=box.querySelector('.cos-board');
 let hover=null,changed=null,token=0,lastGrid=null;
 const option=input=>{const label=input?.closest('label');return {name:input?.name||'',value:input?.value??'',label:label?.querySelector('span')?.textContent?.trim()||'',img:label?.querySelector('img')?.getAttribute('src')||'',locked:!!label?.classList.contains('locked')}};
 const chosen=name=>option(page.querySelector(`input[name="${name}"]:checked`)||page.querySelector(`input[name="${name}"]`));
 const faces=key=>key==='custom'?customCoin():key.startsWith('pcoin:')?{heads:`assets/personal/coins/${key.slice(6)}/heads.png`,tails:`assets/personal/coins/${key.slice(6)}/tails.png`}:null;
 const face=(src,svg)=>src?`<i class="cos-face pic"><img src="${esc(src)}" alt=""></i>`:`<i class="cos-face">${svg}</i>`;
 // The field picture pinned to the little board, like alignSkinGrid does in a duel.
 function placeGrid(){
  const top=box.querySelector('.cos-half.top'),bottom=box.querySelector('.cos-half.bottom');
  if(!lastGrid||!skins.gridPlacement){top.style.display=bottom.style.display='none';return}
  const cell=k=>{const el=board.querySelector(`[data-tile="${k}"]`);return {x:board.offsetLeft+el.offsetLeft+el.offsetWidth/2,y:board.offsetTop+el.offsetTop+el.offsetHeight/2}};
  const m0=cell('p0-m0'),m4=cell('p0-m4'),s0=cell('p0-s0'),m1=cell('p1-m0'),step=skins.gridStep?.(lastGrid)||skins.GRID_STEP,sx=(m4.x-m0.x)/(4*step.col),sy=(s0.y-m0.y)/step.row;
  if(!(sx>0&&sy>0))return;
  const v=skins.gridPlacement(lastGrid,{centre:(m0.x+m4.x)/2,yM0:m0.y,yM1:m1.y,sx,sy});
  for(const el of [top,bottom]){el.style.display='';el.style.setProperty('--w',`${v.w}px`);el.style.setProperty('--h',`${v.h}px`)}
  Object.assign(top.style,{top:'0',height:`${v.mid}px`,backgroundPosition:`${v.x}px ${v.y1}px`});
  Object.assign(bottom.style,{top:`${v.mid}px`,bottom:'0',height:'auto',backgroundPosition:`${v.x}px ${v.y0-v.mid}px`});
 }
 async function draw(){
  const mine=++token;
  const pick=name=>hover?.name===name?hover:chosen(name);
  const look=pick('duel-theme'),sleeve=pick('card-sleeve'),mat=pick('duel-mat'),coin=pick('duel-coin');
  const shown=hover||changed;  // pointed at, or the option just picked (phones have no pointing)
  // Heading: the option pointed at, or "Preview" with what is equipped.
  box.querySelector('[data-cos-cat]').textContent=shown?CATEGORY[shown.name]||'Preview':'Preview';
  box.querySelector('[data-cos-name]').textContent=shown?shown.label:'Your duel';
  box.querySelector('[data-cos-state]').textContent=shown?(shown.locked?'Locked':page.querySelector(`input[name="${shown.name}"][value="${CSS.escape(shown.value)}"]`)?.checked?'Equipped':'Not equipped'):'';
  // Mat or skin.
  const skin=mat.value.startsWith('pskin:')||mat.value.startsWith('skin:')?await skins.skinLook?.(mat.value):null;
  if(mine!==token)return;
  const matSrc=skin?'':matImage(mat.value);
  scene.classList.toggle('skin-cover',!!(skin?.bg&&!skin.grid));
  scene.style.setProperty('--cos-bg',skin?.bg?`url("${skin.bg}")`:'none');
  board.classList.toggle('has-mat',!!matSrc);board.style.setProperty('--cos-mat',matSrc?`url("${matSrc}")`:'none');
  for(const el of board.querySelectorAll('.cos-cell')){
   const t=skin?.tiles?.[el.dataset.tile];el.classList.toggle('tile',!!t);el.style.setProperty('--tile',t?`url("${t}")`:'none');
   const back=el.querySelector('.cos-back');if(back&&back.getAttribute('src')!==sleeve.img)back.src=sleeve.img;
  }
  lastGrid=skin?.bg&&skin.grid||null;placeGrid();
  // A Duel Look pointed at: its own picture over the board.
  const lookImg=box.querySelector('.cos-look');
  if(hover?.name==='duel-theme'){lookImg.src=hover.img;scene.classList.add('show-look')}else scene.classList.remove('show-look');
  const f=faces(coin.value);
  box.querySelector('.cos-strip').innerHTML=`<span class="cos-item"><img class="cos-themeimg" src="${esc(look.img)}" alt=""><span>${esc(look.label)}<small>Duel Look</small></span></span><span class="cos-item"><img class="cos-sleeve" src="${esc(sleeve.img)}" alt=""><span>${esc(sleeve.label)}<small>Card Sleeve</small></span></span><span class="cos-coin">${face(f?.heads,HEADS)}${face(f?.tails,TAILS)}<span>${esc(coin.label||'Classic')}<small>Heads · Tails</small></span></span>`;
 }
 const target=e=>e.target.closest?.('label.sleeve-option,label.duel-look')?.querySelector('input[type=radio]');
 const show=input=>{if(!input||!CATEGORY[input.name])return;const o=option(input);if(hover&&hover.name===o.name&&hover.value===o.value)return;hover=o;void draw()};
 const leave=()=>{if(!hover)return;hover=null;void draw()};
 page.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;show(target(e))});
 page.addEventListener('pointerout',e=>{if(e.pointerType==='touch')return;const to=e.relatedTarget?.closest?.('label.sleeve-option,label.duel-look');if(!to)leave()});
 page.addEventListener('focusin',e=>{const i=target(e);if(i)show(i)});
 page.addEventListener('change',e=>{if(CATEGORY[e.target.name]){hover=null;changed=option(e.target);void draw()}});
 // The built-in skins and coins join their pickers once their lists load.
 new MutationObserver(list=>{if(!hover&&list.some(m=>!box.contains(m.target)))void draw()}).observe(page,{childList:true,subtree:true});
 new ResizeObserver(placeGrid).observe(scene);
 void draw();
}
