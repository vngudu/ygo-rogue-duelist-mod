// EDOPro skins as duel mats (user, 2026-11-30: "build a converter, that processes that input to be compatible with our
// mod. in the mod it would say 'load edopro skin folder', which would already be a converted input saved locally").
//
// The player picks an EDOPro skin folder (or its textures); this converts it on the device and keeps the result in
// IndexedDB (this device only: skins carry their authors' terms, so the mod never ships or uploads them).
// - background: textures/bg.png|jpg, scaled to 1920 px, fills the whole duel screen (as in EDOPro);
// - zones: EDOPro draws its field image over one rectangle and places each zone at a fixed spot in it (edopro
//   gframe/materials.cpp, world units: the field spans x -1..9, y -4..4; the player's half is y > 0). Our board is a
//   different 9-column grid, so the field image is cut into one tile per zone, and each tile is drawn under its own
//   zone. That keeps every zone aligned on any screen.
// Field image, first one with content: the newer-rule fields (field4/3/2, see-through versions first: they are meant
// to lie over the background), then the old-rule field, then the Speed Duel fields.
const DB='rogue-duel-skins',STORE='skins';
// Every see-through version before any solid one: field4, 3 and 2 share their zone spots.
const NEW=['field-transparent4','field-transparent3','field-transparent2','field4','field3','field2'];
const OLD=['field-transparent','field'];
const SPEED=['field-transparentsp4','field-transparentsp3','field-transparentsp2','field-transparentsp','fieldsp4','fieldsp3','fieldsp2','fieldsp'];
const BG_MAX=1920,TILE_MAX=320;

const R=(x1,y1,x2,y2)=>({x:Math.min(x1,x2),y:Math.min(y1,y2),w:Math.abs(x2-x1),h:Math.abs(y2-y1)});
// The opponent's zones are the player's turned half a turn about the field's middle (x 3.95, y 0).
const mirror=r=>({x:7.9-(r.x+r.w),y:-(r.y+r.h),w:r.w,h:r.h});
// The player's zones in one layout ('new', 'old' or 'speed'); EMZ are shared and stay where they are.
function layout(kind){
 const z={};
 for(let i=0;i<5;i++){z[`m${i}`]=R(1.2+i*1.1,.8,2.3+i*1.1,2);z[`s${i}`]=R(1.2+i*1.1,2,2.3+i*1.1,3.2)}
 if(kind==='speed'){
  Object.assign(z,{field:R(1.3,1.4,2.1,2.6),extra:R(1.3,2.7,2.1,3.9),deck:R(5.8,2.7,6.6,3.9),grave:R(5.8,1.4,6.6,2.6),banished:R(5.8,.1,6.6,1.3)});
  // A Speed Duel field has three zones a row: the outer two borrow their neighbours' look.
  z.m0=z.m1;z.m4=z.m3;z.s0=z.s1;z.s4=z.s3;z.pendL=z.s1;z.pendR=z.s3;
 }else if(kind==='old')Object.assign(z,{field:R(.2,.1,1,1.3),extra:R(.2,2.7,1,3.9),deck:R(6.9,2.7,7.7,3.9),grave:R(6.9,.1,7.7,1.3),banished:R(7.9,.1,8.7,1.3),pendL:R(.2,1.4,1,2.6),pendR:R(6.9,1.4,7.7,2.6)});
 else Object.assign(z,{field:R(.2,1.4,1,2.6),extra:R(.2,2.7,1,3.9),deck:R(6.9,2.7,7.7,3.9),grave:R(6.9,1.4,7.7,2.6),banished:R(6.9,.1,7.7,1.3),pendL:z.s0,pendR:z.s4});
 return z;
}
const EMZ={emzL:R(2.3,-.6,3.4,.6),emzR:R(4.5,-.6,5.6,.6)};
// Tile key -> the board cells it skins (mobile.js zone(): data-zone="player,location,sequence"; MZONE 4, SZONE 8;
// piles: data-pile="player,kind"). The EMZ cells change owner with the monster in them, so they go by side.
function selectors(key){
 if(key==='emzL')return ['[data-zone="0,4,5"]','[data-zone="1,4,6"]'];
 if(key==='emzR')return ['[data-zone="0,4,6"]','[data-zone="1,4,5"]'];
 const [p,name]=[key[1],key.slice(3)];
 if(/^m\d$/.test(name))return [`[data-zone="${p},4,${name[1]}"]`];
 if(/^s\d$/.test(name))return [`[data-zone="${p},8,${name[1]}"]`];
 return {field:[`[data-zone="${p},8,5"]`],pendL:[`[data-zone="${p},8,6"]`],pendR:[`[data-zone="${p},8,7"]`]}[name]||[`[data-pile="${p},${name}"]`];
}

const base=f=>(f.webkitRelativePath||f.name).split('/').pop().toLowerCase();
const stem=n=>n.replace(/\.(png|jpe?g)$/,'');
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
// Synchronous encode (toDataURL) turned into a Blob: canvas.toBlob's callback took about 1 s per image here (it waits
// for a later task), 36 tiles made one skin take half a minute.
function toBlob(c,type,q){const url=c.toDataURL(type,q),bin=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Blob([bytes],{type})}
const bitmap=async f=>{try{return await createImageBitmap(f)}catch{return null}};
// Whether an image draws anything (Colosseum's field3.png, for one, is fully transparent).
function hasContent(img){const c=canvas(64,64),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,64,64);const d=g.getImageData(0,0,64,64).data;for(let i=3;i<d.length;i+=4)if(d[i]>8)return true;return false}
function hasPixels(c){const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=16)if(d[i]>8)return true;return false}

// files: a FileList from a folder pick (or the textures picked one by one). Returns the stored skin {id,name,...}.
export async function convertSkin(files,onStep=()=>{}){
 const manifest=[...files].find(f=>f.name.toLowerCase()==='rogue-skin.json');
 if(manifest)return importConverted([...files],manifest,onStep);
 files=[...files].filter(f=>/\.(png|jpe?g)$/i.test(f.name));
 if(!files.length)throw new Error('No images found. Pick an EDOPro skin folder (it has a "textures" folder inside).');
 // Prefer the textures folder's files when the whole skin was picked.
 const inTextures=files.filter(f=>/(^|\/)textures\//i.test(f.webkitRelativePath||''));
 const pool=new Map((inTextures.length?inTextures:files).map(f=>[stem(base(f)),f]));
 const top=(files[0].webkitRelativePath||'').split('/')[0];
 const name=(top&&top.toLowerCase()!=='textures'?top:'EDOPro skin').slice(0,60);
 onStep('Reading the field…');
 let field=null,kind='';
 for(const [k,names] of [['new',NEW],['old',OLD],['speed',SPEED]]){
  for(const n of names){const f=pool.get(n);if(!f)continue;const img=await bitmap(f);if(img&&hasContent(img)){field=img;kind=k;break}}
  if(field)break;
 }
 const bgFile=pool.get('bg');
 if(!field&&!bgFile)throw new Error('This folder has neither a field image (field3.png and the like) nor a background (bg.png).');
 const out={id:`${name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'skin'}-${Date.now().toString(36)}`,name,kind,created:Date.now(),bg:null,tiles:{},thumb:''};
 let bg=null;
 if(bgFile){
  onStep('Scaling the background…');bg=await bitmap(bgFile);
  if(bg){const s=Math.min(1,BG_MAX/bg.width),c=canvas(bg.width*s,bg.height*s);c.getContext('2d').drawImage(bg,0,0,c.width,c.height);out.bg=await toBlob(c,'image/jpeg',.86)}
 }
 if(field){
  onStep('Cutting the zones…');
  // The field is drawn once into a CPU canvas and every tile is cut from it: cutting each tile from the bitmap itself
  // read the whole image back from the GPU 36 times (about 30 s for one skin).
  const src=canvas(field.width,field.height);src.getContext('2d',{willReadFrequently:true}).drawImage(field,0,0);
  const W=src.width,H=src.height,px=r=>({x:(r.x+1)/10*W,y:(r.y+4)/8*H,w:r.w/10*W,h:r.h/8*H});
  const mine=layout(kind),rects={...EMZ};
  for(const [k,r] of Object.entries(mine)){rects[`p0-${k}`]=r;rects[`p1-${k}`]=mirror(r)}
  const made=new Map();  // a Speed Duel layout reuses some areas: one blob each
  for(const [key,r] of Object.entries(rects)){
   const p=px(r),id=[p.x,p.y,p.w,p.h].map(Math.round).join(',');
   if(made.has(id)){if(made.get(id))out.tiles[key]=made.get(id);continue}
   const s=Math.min(1,TILE_MAX/p.h),c=canvas(p.w*s,p.h*s),g=c.getContext('2d',{willReadFrequently:true});
   g.drawImage(src,p.x,p.y,p.w,p.h,0,0,c.width,c.height);
   const blob=hasPixels(c)?await toBlob(c,'image/png'):null;
   made.set(id,blob);if(blob)out.tiles[key]=blob;
  }
 }
 // The picker's preview: the background with the field over it.
 const t=canvas(320,180),g=t.getContext('2d');g.fillStyle='#08131a';g.fillRect(0,0,320,180);
 if(bg){const s=Math.max(320/bg.width,180/bg.height);g.drawImage(bg,(320-bg.width*s)/2,(180-bg.height*s)/2,bg.width*s,bg.height*s)}
 if(field){const s=Math.min(300/field.width,170/field.height);g.drawImage(field,(320-field.width*s)/2,(180-field.height*s)/2,field.width*s,field.height*s)}
 out.thumb=t.toDataURL('image/jpeg',.8);
 onStep('Saving on this device…');
 await put(out);
 return out;
}

// A skin tools/convert_edopro_skins.py made on a computer: rogue-skin.json, bg.jpg, thumb.jpg and tiles/<key>.png,
// stored as they are (the same tile keys as above).
const KEY=/^(emz[LR]|p[01]-(m[0-4]|s[0-4]|field|extra|deck|grave|banished|pend[LR]))$/;
async function importConverted(files,manifest,onStep){
 onStep('Reading the converted skin…');
 let meta;try{meta=JSON.parse(await manifest.text())}catch{throw new Error('rogue-skin.json could not be read.')}
 if(meta?.format!=='rogue-duel-skin')throw new Error('This rogue-skin.json is not a converted duel skin.');
 const byName=new Map(files.map(f=>[base(f),f]));
 const name=String(meta.name||'EDOPro skin').slice(0,60);
 const out={id:`${name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'skin'}-${Date.now().toString(36)}`,name,kind:String(meta.kind||''),created:Date.now(),bg:byName.get('bg.jpg')||null,grid:gridOf(meta.grid),tiles:{},thumb:''};
 for(const key of Array.isArray(meta.tiles)?meta.tiles:[]){const f=KEY.test(key)&&byName.get(`${key.toLowerCase()}.png`);if(f)out.tiles[key]=new Blob([await f.arrayBuffer()],{type:'image/png'})}
 if(out.bg)out.bg=new Blob([await out.bg.arrayBuffer()],{type:'image/jpeg'});
 if(!out.bg&&!Object.keys(out.tiles).length)throw new Error('The converted skin has no images next to rogue-skin.json.');
 const thumb=byName.get('thumb.jpg');
 if(thumb)out.thumb=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>ok('');r.readAsDataURL(thumb)});
 onStep('Saving on this device…');
 await put(out);
 return out;
}

// ---- IndexedDB ----
function open(){return new Promise((ok,fail)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error||new Error('This device cannot store skins.'))})}
async function tx(mode,fn){const db=await open();try{return await new Promise((ok,fail)=>{const t=db.transaction(STORE,mode),req=fn(t.objectStore(STORE));t.oncomplete=()=>ok(req?.result);t.onerror=t.onabort=()=>fail(t.error||new Error('Could not save the skin (storage full?).'))})}finally{db.close()}}
const put=s=>tx('readwrite',st=>st.put(s));
export const getSkin=id=>tx('readonly',st=>st.get(id)).catch(()=>null);
export const deleteSkin=id=>tx('readwrite',st=>st.delete(id));
// For the picker: id, name and preview only.
export async function listSkins(){try{const all=await tx('readonly',st=>st.getAll());return (all||[]).sort((a,b)=>a.created-b.created).map(({id,name,thumb,kind})=>({id,name,thumb,kind}))}catch{return []}}

// ---- Built-in skins (personal imports, 2026-11-30) ----
// assets/personal/skins/<id>/ holds skins converted ahead of time (bg.jpg, thumb.jpg, tiles/<key>.png) and index.json
// lists them. Only a local --sync-only build carries assets/personal (tools/build_android.py), so elsewhere the list
// is simply empty.
let builtIn=null;
export async function listBuiltInSkins(){
 if(!builtIn)builtIn=fetch('assets/personal/skins/index.json').then(r=>r.ok?r.json():{skins:[]}).then(j=>(j.skins||[]).filter(s=>/^[a-z0-9-]{1,64}$/.test(s.id))).catch(()=>[]);
 return builtIn;
}
async function builtInSkin(id){
 const s=(await listBuiltInSkins()).find(x=>x.id===id);if(!s)return null;
 const dir=`assets/personal/skins/${s.id}`;
 return {id:'p:'+s.id,name:s.name,grid:gridOf(s.grid),urls:{bg:s.bg?`${dir}/bg.jpg`:'',tiles:Object.fromEntries((s.tiles||[]).filter(k=>KEY.test(k)).map(k=>[k,`${dir}/tiles/${k}.png`]))}};
}

// ---- Showing a skin ----
let urls=[],shown=null,generation=0,grid=null;
function clear(){for(const u of urls)URL.revokeObjectURL(u);urls=[];shown=null;grid=null;document.getElementById('duel-skin-style')?.remove();delete document.documentElement.dataset.skin;delete document.documentElement.dataset.skinGrid}
export async function applySkin(id){
 const mine=++generation;
 if(!id){clear();return false}
 if(shown===id&&document.getElementById('duel-skin-style'))return true;
 // 'p:<id>' is a built-in skin (files under assets/personal); anything else one stored on this device.
 const skin=id.startsWith('p:')?await builtInSkin(id.slice(2)):await getSkin(id);
 if(mine!==generation)return false;
 clear();
 if(!skin)return false;
 const url=b=>{const u=URL.createObjectURL(b);urls.push(u);return u};
 const bg=skin.urls?skin.urls.bg:skin.bg&&url(skin.bg),tiles=skin.urls?skin.urls.tiles:Object.fromEntries(Object.entries(skin.tiles||{}).map(([k,b])=>[k,url(b)]));
 const rules=[];
 if(bg)rules.push(`:root[data-skin] .duel{background:#05080c url("${bg}") center/cover no-repeat!important}`);
 // A Master Duel field (grid): its picture is a top-down render with Master Duel's own zones in it, so it is pinned to
 // the board's zones (alignSkinGrid) instead of filling the screen. Each half follows its own player's rows: the
 // board leaves less room between the two Monster rows than Master Duel does, so the middle strip is left out.
 grid=bg&&skin.grid||null;
 // The picture reaches far past the board, so the duel area clips it: the card details column stays clear.
 if(grid)rules.push(`:root[data-skin-grid] .duel{background:#05080c!important}
:root[data-skin-grid] .duel>.duel-main{clip-path:inset(0)}
:root[data-skin-grid] .duel .mat{isolation:isolate}
:root[data-skin-grid] .duel .mat::before,:root[data-skin-grid] .duel .mat::after{content:'';display:block!important;position:absolute;inset:auto;left:-4000px;width:calc(100% + 8000px);z-index:-1;margin:0;border:0;border-radius:0;box-shadow:none;transform:none;opacity:1;pointer-events:none;background:url("${bg}") no-repeat;background-size:var(--skg-w) var(--skg-h)}
:root[data-skin-grid] .duel .mat::after{top:-4000px;height:calc(4000px + var(--skg-mid));background-position:calc(4000px + var(--skg-x)) calc(4000px + var(--skg-y1))}
:root[data-skin-grid] .duel .mat::before{top:var(--skg-mid);height:4000px;background-position:calc(4000px + var(--skg-x)) calc(var(--skg-y0) - var(--skg-mid))}`);
 // With a pinned picture (grid: Master Duel fields, the Classic Playmat, flattened EDOPro skins) each tile keeps its own
 // shape, centred in its zone, and the picture under it fills the rest: stretched to the zone, the square tiles were
 // squeezed into the board's narrower zones and the tall Field Zone tile pulled wide (user, 2026-12-20: "the Classic
 // playmat looks distorted. Just the single field overlay images"). A skin whose picture fills the screen instead has
 // nothing lined up behind its zones, so its tiles still fill them.
 const fit=grid?'contain':'100% 100%';
 for(const [key,u] of Object.entries(tiles)){rules.push(`${selectors(key).map(s=>`:root[data-skin] .duel ${s}`).join(',')}{background:url("${u}") center/${fit} no-repeat!important;border-color:transparent!important}`);
 }
 const style=document.createElement('style');style.id='duel-skin-style';style.textContent=rules.join('\n');document.head.appendChild(style);
 document.documentElement.dataset.skin=id;shown=id;
 alignSkinGrid();
 return true;
}

// [x0, x1, z0, z1]: the Master Duel area a field's picture shows (tools/convert_md_fields.py ARENA), or null.
// A flattened EDOPro background (tools/flatten_edopro_skins.py) adds its own spacing: column step, row step, Monster row.
function gridOf(g){return Array.isArray(g)&&(g.length===4||g.length===7)&&g.every(Number.isFinite)&&g[0]<g[1]&&g[2]<g[3]&&g.slice(4).every(n=>n>0)?g.map(Number):null}
// Master Duel's zones (tools/convert_md_fields.py): columns 8.6 apart (index 2 at x 0), Monster rows at z -+9.5,
// Spell & Trap rows 8.48 further out; the player's half at z < 0 (the picture's lower half).
const COL=8.6,ROW=8.48,MROW=9.5;
export function gridStep(g){return g?.length===7?{col:g[4],row:g[5],mrow:g[6]}:{col:COL,row:ROW,mrow:MROW}}
// Pins the chosen field's picture to the board: measured from the zones' own places in .mat (offsets, so a tilted
// board measures the same), after every board render (mobile.js renderDuel) and when the window changes size.
export function alignSkinGrid(){
 const root=document.documentElement,mat=grid&&document.querySelector('.duel .mat');watchBoard();
 const off=()=>{if(root.dataset.skinGrid)delete root.dataset.skinGrid};
 if(!mat)return off();
 const at=el=>{if(!el||!el.offsetWidth)return null;let x=el.offsetWidth/2,y=el.offsetHeight/2,n=el;while(n&&n!==mat){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return n===mat?{x,y}:null};
 const row=(p,loc)=>[0,1,2,3,4].map(i=>[i,at(mat.querySelector(`[data-zone="${p},${loc},${i}"]`))]).filter(([,c])=>c);
 const m0=row(0,4),s0=row(0,8),m1=row(1,4),s1=row(1,8);
 if(m0.length<2||!m1.length)return off();
 const avg=r=>r.reduce((t,[,c])=>t+c.y,0)/r.length;
 const {col,row:rowStep}=gridStep(grid),[ia,a]=m0[0],[ib,b]=m0[m0.length-1],sx=(b.x-a.x)/((ib-ia)*col);
 if(!(sx>0))return off();
 const yM0=avg(m0),yM1=avg(m1),gaps=[s0.length&&avg(s0)-yM0,s1.length&&yM1-avg(s1)].filter(g=>g>0);
 const sy=gaps.length?gaps.reduce((t,g)=>t+g,0)/gaps.length/rowStep:sx;
 const v=gridPlacement(grid,{centre:a.x+(2-ia)*col*sx,yM0,yM1,sx,sy});
 for(const [k,n] of Object.entries(v))root.style.setProperty(`--skg-${k}`,`${n.toFixed(1)}px`);
 root.dataset.skinGrid='1';
}
// Where a field's picture goes, in the board's pixels: centre is the middle column's x, yM0 and yM1 the player's and
// the opponent's Monster rows, sx and sy pixels per Master Duel unit across and down. w, h: the picture's size; x its
// left edge; y0 and y1 its top edge for the player's and the opponent's half; mid the line between the halves.
export function gridPlacement(g,{centre,yM0,yM1,sx,sy}){
 const [x0,x1,z0,z1]=g,{mrow}=gridStep(g);
 return {w:(x1-x0)*sx,h:(z1-z0)*sy,x:centre+x0*sx,y0:yM0-(z1+mrow)*sy,y1:yM1-(z1-mrow)*sy,mid:(yM0+yM1)/2};
}
export const GRID_STEP={col:COL,row:ROW};
// A skin's pictures for the Cosmetics preview (cosmetics-preview.js), without showing it in duels: {bg, tiles, grid}.
const looks=new Map();
export async function skinLook(key){
 if(typeof key!=='string')return null;
 if(key.startsWith('pskin:')){const s=await builtInSkin(key.slice(6));return s&&{bg:s.urls.bg,tiles:s.urls.tiles,grid:s.grid}}
 if(!key.startsWith('skin:'))return null;
 const id=key.slice(5);if(looks.has(id))return looks.get(id);
 const s=await getSkin(id);if(!s)return null;
 const u=b=>URL.createObjectURL(b),look={bg:s.bg?u(s.bg):'',tiles:Object.fromEntries(Object.entries(s.tiles||{}).map(([k,b])=>[k,u(b)])),grid:gridOf(s.grid)};
 looks.set(id,look);return look;
}
let resizeFrame=0;
const realign=()=>{if(!grid)return;cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(alignSkinGrid)};
addEventListener('resize',realign);
// The board can change size without a render or a window resize (the hand row, the card details column): the
// picture follows it (2026-12-01).
const boardSize=typeof ResizeObserver==='function'?new ResizeObserver(realign):null;let watched=null;
export function watchBoard(){const mat=document.querySelector('.duel .mat');if(!boardSize||mat===watched)return;if(watched)boardSize.unobserve(watched);watched=mat;if(mat)boardSize.observe(mat)}
