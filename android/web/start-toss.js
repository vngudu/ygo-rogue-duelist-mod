// The coin toss at the start of a duel (user, 2026-12-01: "display the coin toss at duel start and parallelly the note,
// what head and tails mean"). The engine already decided who starts (run.first_player); this only shows it: the duel's
// coin (Cosmetics > Coin) flips while a note beside it says what each side means, then the side it landed on lights up.
// A relic that decides who starts (Premature Triumph, Blind Fortune) is named instead of a toss. Pressing anywhere
// skips it.
import {play3DToss,toss3DMarkup} from './toss-3d.js';

const RELICS=[['cursed_premature_triumph','Premature Triumph'],['cursed_blind_fortune','Blind Fortune']];
const key=a=>typeof a==='string'?a:a?.key||a?.id||'';
export function firstPlayerRelic(run){const have=new Set((run?.artifacts||[]).map(key));return RELICS.find(([k])=>have.has(k))?.[1]||''}

const CSS=`
.start-toss{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:#000c14b8;cursor:pointer;animation:start-toss-in .18s ease-out}
.start-toss.out{opacity:0;transition:opacity .25s}
.start-toss-box{display:flex;align-items:center;gap:clamp(14px,4vw,40px);padding:clamp(14px,3vw,28px) clamp(16px,4vw,36px);max-width:92vw;border:1px solid #e8cc8966;border-radius:14px;background:linear-gradient(#0c1d27f2,#071219f2);box-shadow:0 12px 40px #000c}
.start-toss-coin{display:grid;place-items:center;width:clamp(110px,20vmin,160px);height:clamp(110px,20vmin,160px)}
.start-toss-coin .toss3d-row{--size:clamp(80px,15vmin,120px);padding:0}
.start-toss-coin .coin-toss{display:contents}
.start-toss-note{display:flex;flex-direction:column;gap:8px;min-width:0;color:#e6eef2}
.start-toss-note h2{margin:0 0 2px;font-size:clamp(16px,2.4vw,22px);color:#ffe2a3;letter-spacing:.04em}
.start-toss-side{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border:1px solid #ffffff1f;border-radius:9px;background:#ffffff0a;transition:background .2s,border-color .2s,opacity .2s}
.start-toss-side .toss3d-row{--size:34px;padding:0;gap:0}.start-toss-side .toss3d-stage{margin:0}.start-toss-side .toss3d-label{display:none}
.start-toss-side b{display:block;font-size:15px;color:#fff0c2}.start-toss-side small{display:block;font-size:13px;color:#b9cbd3}
.start-toss.landed .start-toss-side{opacity:.45}
.start-toss.landed .start-toss-side.won{opacity:1;border-color:#e8c778;background:#e8c77826;box-shadow:0 0 12px #e8c77855}
.start-toss-result{min-height:1.3em;margin:2px 0 0;font-weight:700;font-size:clamp(15px,2vw,19px);color:#ffe2a3}
.start-toss-skip{font-size:11px;color:#8ea3ad}
@keyframes start-toss-in{from{opacity:0}}
@media(max-width:520px){.start-toss-box{flex-direction:column;text-align:left}}
@media(prefers-reduced-motion:reduce){.start-toss{animation:none}}`;
function styles(){if(document.getElementById('start-toss-css'))return;const s=document.createElement('style');s.id='start-toss-css';s.textContent=CSS;document.head.appendChild(s)}

// first: 0 the player starts, 1 the opponent. Resolves when the window has closed.
export async function playStartToss({first,run=null,sound=()=>{},wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 styles();
 const relic=firstPlayerRelic(run),heads=first!==1;
 const side=(h,title,text)=>`<div class="start-toss-side${h===heads?' won':''}">${toss3DMarkup('coin',[h?1:0])}<span><b>${title}</b><small>${text}</small></span></div>`;
 const box=document.createElement('div');box.className='start-toss';box.setAttribute('role','dialog');box.setAttribute('aria-label','Coin toss: who starts');
 box.innerHTML=`<div class="start-toss-box"><div class="start-toss-coin"></div><div class="start-toss-note"><h2>${relic?'Who starts':'Coin toss · who starts?'}</h2>${side(true,'Heads','You go first')}${side(false,'Tails','Your opponent goes first')}<p class="start-toss-result" aria-live="polite"></p><span class="start-toss-skip">Press anywhere to continue</span></div></div>`;
 document.body.append(box);
 let skipped=false;const done=new Promise(r=>box.addEventListener('click',()=>{skipped=true;r()},{once:true}));
 const pause=ms=>Promise.race([wait(ms),done]);
 const coin=box.querySelector('.start-toss-coin'),result=box.querySelector('.start-toss-result');
 const land=()=>{coin.innerHTML=toss3DMarkup('coin',[heads?1:0]);box.classList.add('landed');result.textContent=relic?`${relic}: ${heads?'you go first':'your opponent goes first'}.`:heads?'Heads: you go first!':'Tails: your opponent goes first.'};
 try{
  if(relic)land();
  else{await Promise.race([play3DToss(coin,'coin',[heads?1:0],{wait:pause,active:()=>!skipped,sound}),done]);land()}
  await pause(skipped?0:1500);
 }finally{box.classList.add('out');setTimeout(()=>box.remove(),260)}
}
