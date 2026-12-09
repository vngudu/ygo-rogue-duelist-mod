// Keeps a mode screen where it was when it is redrawn (user, 2026-12-09: "No tap jumps"). The mode screens rebuild
// their whole page with root.innerHTML on every tap; this hooks that one setter, so every screen of a mode keeps its
// scroll positions, opened or closed folds and the focused field while the page stays the same. A new page starts at
// the top as before. Code that sets a scroll position after rendering still wins, since this runs first.
const NATIVE=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
const sig=el=>{const parts=[];for(let e=el;e&&e.parentElement&&!e.hasAttribute?.('data-keep-root');e=e.parentElement)parts.unshift(e.tagName+(e.classList[0]?'.'+e.classList[0]:''));return parts.join('>')};
// A fold is named by data-fold (or data-dn-fold), else by its summary's own text without the <small> note.
const foldKey=d=>{if(d.dataset.fold||d.dataset.dnFold)return d.dataset.fold||d.dataset.dnFold;const s=d.querySelector('summary');return s?[...s.childNodes].filter(n=>n.nodeType===3||n.tagName==='B'||n.tagName==='STRONG').map(n=>n.textContent).join('').trim():''};
const nth=(list,el)=>{const s=sig(el);let i=0;for(const x of list){if(x===el)return s+'#'+i;if(sig(x)===s)i++}return s};
function snapshot(root){
 const all=[...root.querySelectorAll('*')];
 const scroll=all.filter(e=>e.scrollTop>0||e.scrollLeft>0).map(e=>[nth(all,e),e.scrollTop,e.scrollLeft]);
 const a=document.activeElement;let focus=null;
 if(a&&root.contains(a)&&a.matches('input,textarea,select')){const attrs=[...a.attributes].filter(x=>/^(data-|name$|id$|type$)/.test(x.name)&&!/^data-(uid|i)$/.test(x.name));
  focus={sel:a.tagName.toLowerCase()+attrs.map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''),start:a.selectionStart,end:a.selectionEnd}}
 const doc=document.scrollingElement;return {scroll,focus,docTop:doc?.scrollTop||0}}
function restore(root,s){
 if(s.scroll.length){const all=[...root.querySelectorAll('*')],at=new Map(all.map(e=>[nth(all,e),e]));for(const [k,y,x] of s.scroll){const e=at.get(k);if(e){e.scrollTop=y;e.scrollLeft=x}}}
 if(s.focus)try{const f=root.querySelector(s.focus.sel);if(f){f.focus({preventScroll:true});if(s.focus.start!=null&&'setSelectionRange' in f)try{f.setSelectionRange(s.focus.start,s.focus.end)}catch{}}}catch{}
 const doc=document.scrollingElement;if(doc&&s.docTop&&doc.scrollTop!==s.docTop)doc.scrollTop=s.docTop}
// key(): names the page now on screen. Scroll and focus are kept while it stays the same; opened or closed folds are
// remembered per page for as long as the mode is open, so leaving a page and coming back finds them as they were.
// Returns the undo for destroy().
// All modes share #app, so each mode installs this when it opens and takes it off when it closes.
export function keepScreen(root,key){
 if(!root||!NATIVE?.set)return ()=>{};let last=null;const folds=new Map();root.setAttribute('data-keep-root','');
 Object.defineProperty(root,'innerHTML',{configurable:true,get(){return NATIVE.get.call(this)},set(v){
  let k;try{k=String(key())}catch{k=null}const snap=k!=null&&k===last&&this.firstChild?snapshot(this):null;
  if(last!=null)for(const d of this.querySelectorAll('details')){const f=foldKey(d);if(f)folds.set(last+'|'+f,d.open)}last=k;
  NATIVE.set.call(this,v);
  if(k!=null)for(const d of this.querySelectorAll('details')){const f=k+'|'+foldKey(d);if(folds.has(f))d.open=folds.get(f)}
  if(snap)try{restore(this,snap)}catch(e){console.error(e)}}});
 return ()=>{delete root.innerHTML;root.removeAttribute('data-keep-root')};
}
