// UI themes (user, 2026-12-02: "an option in cosmetics to change themes. if you choose custom, you can provide sliders to
// change each elements color. the default tcg expansion theme should be more mature: work with charcoal grey, yugioh
// gold, and other fitting colors. implement the gauntlet background to everything").
//
// The game's stylesheets write their colours out (about 1,700 of them, the upstream files stay untouched for easy
// merges), so a theme recolours the CSS text itself: every same-origin stylesheet is fetched, its colours are mapped
// and the result replaces the original <link> (the link is disabled, a <style> takes its place). Only the UI's own
// blue-teal family is mapped, by role, keeping each colour's lightness so contrast stays as designed:
//   bg      the darkest surfaces          panel   cards, rows, dialogs, buttons
//   line    borders and dividers          text    light text and icons
//   accent  the bright UI accent (was pale blue, --ui-accent)    active  filled selections (--ui-active)
// Colours that mean something (red damage, green OK, gold rarity, purple curses) and plain black/white shades stay.
// "Original" applies nothing. The Gauntlet's background art (data/mode-overrides.json) can replace the screens' own
// background pictures and the animated scene layer. Saved per device (localStorage).
const KEY='rogue-ui-theme-v1';
export const ROLES=[['bg','Background'],['panel','Panels'],['line','Lines'],['text','Text'],['accent','Accent'],['active','Selection']];
// h: hue 0-360, s: saturation 0-100, l: lightness shift -30..30 (accent/active: their own lightness 15-85).
export const PRESETS={
 tcg:{name:'TCG Expansion',roles:{bg:{h:30,s:6,l:-2},panel:{h:34,s:7,l:1},line:{h:42,s:30,l:-2},text:{h:44,s:28,l:0},accent:{h:45,s:72,l:56},active:{h:353,s:52,l:30}}},
 original:{name:'Original',roles:null},
 millennium:{name:'Millennium',roles:{bg:{h:32,s:28,l:-1},panel:{h:34,s:30,l:2},line:{h:38,s:45,l:2},text:{h:42,s:45,l:2},accent:{h:44,s:85,l:58},active:{h:205,s:55,l:32}}},
 shadow:{name:'Shadow Realm',roles:{bg:{h:270,s:18,l:-3},panel:{h:268,s:20,l:0},line:{h:275,s:30,l:0},text:{h:280,s:22,l:2},accent:{h:285,s:70,l:72},active:{h:300,s:45,l:30}}},
 kaiba:{name:'Kaiba Corp',roles:{bg:{h:215,s:30,l:-2},panel:{h:215,s:28,l:2},line:{h:205,s:35,l:4},text:{h:205,s:30,l:4},accent:{h:195,s:90,l:62},active:{h:220,s:60,l:35}}},
};
export const DEFAULT={preset:'tcg',custom:null,background:true};
let current=null,applied='',bgURL='assets/modes/gauntlet-background.jpg',observer=null;
const cache=new Map();
export function loadTheme(){try{const t=JSON.parse(localStorage.getItem(KEY)||'null');if(t&&PRESETS[t.preset]||t?.preset==='custom')return {...DEFAULT,...t}}catch{}return {...DEFAULT}}
function saveTheme(t){try{localStorage.setItem(KEY,JSON.stringify(t))}catch{}}
export function roles(t=current){return t?.preset==='custom'?(t.custom||PRESETS.tcg.roles):PRESETS[t?.preset]?.roles??null}
// ---- Colour maths ----
function parse(c){
 c=c.trim().toLowerCase();let r,g,b,a=1;
 if(c[0]==='#'){const h=c.slice(1);const x=h.length<=4?[...h].map(v=>v+v):h.match(/../g);[r,g,b]=x.slice(0,3).map(v=>parseInt(v,16));if(x[3])a=parseInt(x[3],16)/255}
 else{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[,\s/]+/).filter(Boolean).map(Number);[r,g,b]=p;if(p.length>3)a=p[3]}
 if([r,g,b].some(v=>!Number.isFinite(v)))return null;return {r,g,b,a};
}
function toHsl({r,g,b}){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return {h,s:s*100,l:l*100}}
function toRgb(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return [f(0),f(8),f(4)].map(v=>Math.round(v*255))}
const hex=(rgb,a=1)=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')+(a<1?Math.round(a*255).toString(16).padStart(2,'0'):'');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// The role of one original colour, or null to keep it.
function roleOf({h,s,l}){
 if(s<10||l<4||l>97)return l>90&&s<10?'white':null;          // greys, black and white shades
 if(h<170||h>235)return null;                                   // red, green, gold, purple... keep their meaning
 if(s>=55&&l>=55)return 'accent';
 if(l<12)return 'bg';if(l<32)return 'panel';if(l<62)return 'line';return 'text';
}
export function mapColour(css,R){
 const c=parse(css);if(!c)return css;const o=toHsl(c),role=roleOf(o);if(!role)return css;
 let h,s,l;
 if(role==='white'){const t=R.text;return hex(toRgb(t.h,Math.min(t.s,30),clamp(o.l-3+t.l,80,98)),c.a)}
 const t=R[role];
 if(role==='accent'){h=t.h;s=t.s;l=clamp(o.l+(t.l-60),20,90)}
 else{h=t.h;s=clamp(t.s*(.55+o.s/220),0,100);l=clamp(o.l+t.l,2,97)}
 return hex(toRgb(h,s,l),c.a);
}
const COLOUR=/#[0-9a-f]{3,8}(?![\w-])|rgba?\([0-9.,\s%/]+\)/gi;
const BACKGROUNDS=/url\(['"]?assets\/(?:character-select-background|shop-background|cursed-relic-background)\.png['"]?\)/g;
function recolour(css,R,bg){
 let out=R?css.replace(COLOUR,m=>mapColour(m,R)):css;
 if(bg)out=out.replace(BACKGROUNDS,`url('${bgURL}')`);
 return out;
}
// ---- Applying ----
function sheets(){return [...document.querySelectorAll('link[rel="stylesheet"]')].filter(l=>{try{return new URL(l.href,location.href).origin===location.origin}catch{return false}})}
async function themeLink(link,key,R,bg){
 const id=link.getAttribute('href');let style=document.querySelector(`style[data-themed-from="${CSS.escape(id)}"]`);
 if(!R&&!bg){link.disabled=false;style?.remove();return}
 const ck=key+'|'+id;let text=cache.get(ck);
 if(text==null){const src=await fetch(link.href).then(r=>r.ok?r.text():null).catch(()=>null);if(src==null)return;text=recolour(src,R,bg);cache.set(ck,text)}
 if(!style){style=document.createElement('style');style.dataset.themedFrom=id;link.after(style)}
 if(style.textContent!==text)style.textContent=text;link.disabled=true;
}
// <style> blocks the modules insert (cosmetics-preview.js, cosmetic-favorites.js...): recoloured in place, the original
// text kept on the element so another theme (or Original) starts from it.
function themeStyle(el,R,bg){
 if(el.dataset.themedFrom!==undefined)return;
 if(el.dataset.origCss===undefined)el.dataset.origCss=el.textContent;
 const text=recolour(el.dataset.origCss,R,bg);
 if(el.textContent!==text){el.dataset.themeWriting='1';el.textContent=text;delete el.dataset.themeWriting}
}
// The title menu's cards (user, 2026-12-03: "the menu cards should change background color with the themes too"):
// their Spell/Trap/Effect gradients are card-frame colours the recolouring keeps, so a theme draws them from its own
// roles: panel tones for the body, a dimmed accent for the frames, the theme's text on dark boxes. Each card type keeps
// a faint tint of its frame colour, so Spell, Trap and Effect still read apart. Original keeps the classic cards.
function menuCards(R){
 let el=document.getElementById('rogue-theme-menu');
 if(!R){el?.remove();return}
 if(!el){el=document.createElement('style');el.id='rogue-theme-menu';el.dataset.themedFrom='ui-theme-menu';document.head.append(el)}
 const c=(role,l,s=R[role].s)=>hex(toRgb(R[role].h,clamp(s,0,100),clamp(l,2,97))),p=R.panel,dl=p.l;
 const frame=hex(toRgb(R.accent.h,R.accent.s*.6,clamp(R.accent.l-16,18,70))),ink=c('text',clamp(88+R.text.l,60,97));
 // A card type's tint: its own hue, kept quiet (low saturation) so the panel tone still leads.
 const body=(h=null)=>{const t=(l)=>hex(toRgb(h??p.h,h==null?p.s:clamp(p.s*.5+16,0,40),clamp(l+dl,4,70)));return `linear-gradient(120deg,${t(30)},${t(17)},${t(32)})`};
 el.textContent=`.menu-card{background:${body()};border-color:${frame};color:${ink}}
.menu-card.effect{background:${body(28)}}.menu-card.spell{background:${body(165)}}.menu-card.trap{background:${body(320)}}
.menu-card h3{color:${ink};border-color:${frame};background:${c('bg',clamp(12+R.bg.l,4,40))}cc}
.menu-card .art{border-color:${frame}}
.menu-card p{background:${c('bg',clamp(14+R.bg.l,4,40))};border-color:${frame};color:${ink}}`;
}
function rootVars(R){
 const s=document.documentElement.style;
 for(const k of ['--ui-accent','--ui-accent-rgb','--ui-active','--rogue-bg-shade'])s.removeProperty(k);
 menuCards(R);
 if(!R)return;
 const a=toRgb(R.accent.h,R.accent.s,R.accent.l),act=toRgb(R.active.h,R.active.s,R.active.l),bg=toRgb(R.bg.h,R.bg.s,clamp(8+R.bg.l,2,40));
 s.setProperty('--ui-accent',hex(a));s.setProperty('--ui-accent-rgb',a.join(','));s.setProperty('--ui-active',hex(act));
 s.setProperty('--rogue-bg-shade',`rgba(${bg.join(',')},.62)`);
}
export async function applyTheme(t=current||loadTheme()){
 current=t;const R=roles(t),bg=!!t.background,key=JSON.stringify([R,bg]);
 document.documentElement.classList.toggle('rogue-bg',bg);document.documentElement.dataset.uiTheme=t.preset;
 document.documentElement.style.setProperty('--rogue-bg-image',`url('${bgURL}')`);
 rootVars(R);
 // Stylesheets added later (vector-backgrounds.js loads its own) get the same treatment; watched before any await.
 if(!observer){observer=new MutationObserver(list=>{const T=current,RR=roles(T),B=!!T.background;for(const m of list)for(const n of m.addedNodes){if(n.tagName==='LINK'&&n.rel==='stylesheet')void themeLink(n,JSON.stringify([RR,B]),RR,B);else if(n.tagName==='STYLE'&&n.dataset.themedFrom===undefined)themeStyle(n,RR,B)}});observer.observe(document.head,{childList:true});if(document.body)observer.observe(document.body,{childList:true})}
 if(key===applied)return;
 applied=key;
 for(const el of document.querySelectorAll('style:not([data-themed-from])'))themeStyle(el,R,bg);
 await Promise.all(sheets().map(l=>themeLink(l,key,R,bg)));
}
export function setBackgroundImage(url){if(url)bgURL=url}
export function currentTheme(){return current||loadTheme()}
// ---- Cosmetics section ----
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function swatches(R){return R?ROLES.map(([k])=>{const t=R[k],l=k==='accent'||k==='active'?t.l:clamp((k==='bg'?8:k==='panel'?20:k==='line'?45:85)+t.l,2,97);return `<i style="background:${hex(toRgb(t.h,t.s,l))}"></i>`}).join(''):'<i style="background:#06121a"></i><i style="background:#122934"></i><i style="background:#628994"></i><i style="background:#e8f3f1"></i><i style="background:#bcdff6"></i><i style="background:#1f6f8c"></i>'}
export function themeSetting(){
 const t=currentTheme(),R=roles(t);
 const presets=[...Object.entries(PRESETS),['custom',{name:'Custom',roles:t.custom||PRESETS.tcg.roles}]].map(([id,p])=>{const lock=globalThis.tcgLocks?.locked('theme',id);return `<button class="ui-theme-option${t.preset===id?' active':''}${lock?' locked':''}" data-ui-theme="${id}" aria-pressed="${t.preset===id}"${lock?` data-tcg-lock="theme:${id}" title="${esc(globalThis.tcgLocks.condition('theme',id))}"`:''}><span class="ui-theme-swatches">${swatches(p.roles)}</span><b${id==='custom'?'':' data-no-i18n'}>${esc(p.name)}</b>${lock?'<small class="ui-theme-lock">🔒</small>':''}</button>`}).join('');
 const slider=(role,k,label,min,max,v)=>`<label class="ui-theme-slider"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${v}" data-ui-role="${role}" data-ui-key="${k}"${k==='h'?' class="hue"':''}><output>${v}</output></label>`;
 const custom=t.preset==='custom'?`<div class="ui-theme-custom">${ROLES.map(([k,label])=>{const r=(t.custom||PRESETS.tcg.roles)[k],own=k==='accent'||k==='active';return `<fieldset class="ui-theme-role"><legend><i style="background:${hex(toRgb(r.h,r.s,own?r.l:clamp((k==='bg'?8:k==='panel'?20:k==='line'?45:85)+r.l,2,97)))}"></i>${label}</legend>${slider(k,'h','Hue',0,360,r.h)}${slider(k,'s','Saturation',0,100,r.s)}${own?slider(k,'l','Lightness',15,85,r.l):slider(k,'l','Brightness',-30,30,r.l)}</fieldset>`}).join('')}<button class="ui-theme-reset" data-ui-theme-reset>Start from TCG Expansion</button></div>`:'';
 return `<h3>UI theme</h3><p class="muted">Colours of menus, panels and text. Custom lets you set each element yourself.</p><div class="ui-theme-options">${presets}</div>${custom}<label class="set-row ui-theme-bg"><span class="set-text"><b>Gauntlet background everywhere</b><small>The Locals Gauntlet art behind every screen.</small></span><input type="checkbox" data-ui-theme-bg ${t.background?'checked':''}></label>`;
}
// rerender: redraws the Cosmetics page (mobile.js renderCosmetics).
export function installThemeUI(rerender){
 let timer=null;
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('.ui-theme-option[data-ui-theme]');  // not <html data-ui-theme>: that matched every tap and redrew Cosmetics
  if(b){const t={...currentTheme(),preset:b.dataset.uiTheme};if(t.preset==='custom'&&!t.custom)t.custom=structuredClone(PRESETS.tcg.roles);saveTheme(t);void applyTheme(t);rerender();return}
  if(e.target.closest?.('[data-ui-theme-reset]')){const t={...currentTheme(),preset:'custom',custom:structuredClone(PRESETS.tcg.roles)};saveTheme(t);void applyTheme(t);rerender()}
 });
 document.addEventListener('input',e=>{
  const s=e.target.closest?.('input[data-ui-role]');if(!s)return;
  const t=currentTheme(),c=structuredClone(t.custom||PRESETS.tcg.roles);c[s.dataset.uiRole][s.dataset.uiKey]=Number(s.value);
  const next={...t,preset:'custom',custom:c};current=next;s.nextElementSibling&&(s.nextElementSibling.textContent=s.value);
  const r=c[s.dataset.uiRole],own=s.dataset.uiRole==='accent'||s.dataset.uiRole==='active',k=s.dataset.uiRole;
  const dot=s.closest('fieldset')?.querySelector('legend i');if(dot)dot.style.background=hex(toRgb(r.h,r.s,own?r.l:clamp((k==='bg'?8:k==='panel'?20:k==='line'?45:85)+r.l,2,97)));
  rootVars(c);clearTimeout(timer);timer=setTimeout(()=>{saveTheme(next);void applyTheme(next)},180);
 });
 document.addEventListener('change',e=>{if(!e.target.matches?.('[data-ui-theme-bg]'))return;const t={...currentTheme(),background:e.target.checked};saveTheme(t);void applyTheme(t)});
}
