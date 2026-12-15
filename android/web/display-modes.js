// Display modes (user, 2026-12-13: "optimize performance and bring in settings, so maybe you could even play on eink
// devices"). One choice in Settings › Display sets the existing switches together: Reduce Motion, Performance Mode,
// Simple Backgrounds, Compatibility Mode, Foil Cards, Faster Animations, Skip Pack Animations, FPS Cap and the
// Effects tab, plus the E-ink Screen look (eink.css). The switches stay, so a player can still change any one of them;
// the mode then shows as Custom. Nothing is stored for the mode itself: it is read back from the switches.
import {PERFORMANCE_OFF} from './effect-options.js';

export const DISPLAY_MODES=[
 ['normal','Normal','Every effect as designed.'],
 ['battery','Battery Saver','Fewer decorative effects, simple backgrounds, 60 FPS.'],
 ['low','Low-end Device','No motion or effects, no foil shine, 30 FPS.'],
 ['eink','E-ink','Black and white with no motion, for e-readers like Boox.']
];

const NORMAL={reduceMotion:false,performanceMode:false,simpleBackgrounds:false,compatibilityMode:null,foilCards:true,fasterAnimations:false,skipPackAnimations:false,fpsCap:120,effectsOff:[],eink:false};
const LOW={...NORMAL,reduceMotion:true,performanceMode:true,simpleBackgrounds:true,compatibilityMode:true,foilCards:false,fasterAnimations:true,skipPackAnimations:true,fpsCap:30,effectsOff:PERFORMANCE_OFF};
export const MODE_SETTINGS={
 normal:NORMAL,
 battery:{...NORMAL,performanceMode:true,simpleBackgrounds:true,fpsCap:60},
 low:LOW,
 // E-ink: an e-ink screen redraws in a quarter to half a second, so every moving frame costs a full refresh.
 eink:{...LOW,eink:true}
};

const same=(key,a,b)=>{
 if(key==='effectsOff')return [...new Set(a||[])].sort().join()===[...new Set(b||[])].sort().join();
 if(key==='compatibilityMode')return b==null?!a:!!a===!!b;  // Normal leaves it on Auto (on only in Firefox)
 if(key==='fpsCap')return (Number(a)||120)===b;
 if(key==='foilCards')return (a!==false)===b;
 return !!a===!!b;
};
// The mode whose switches all match the player's settings, or '' (Custom).
export const displayModeOf=settings=>DISPLAY_MODES.map(([id])=>id).find(id=>Object.entries(MODE_SETTINGS[id]).every(([k,v])=>same(k,settings?.[k],v)))||'';

// A fresh copy, so later changes to the player's settings never touch the table above.
export const modeSettings=id=>{const m=MODE_SETTINGS[id];return m?{...m,effectsOff:[...m.effectsOff]}:null};

export function applyEink(settings){
 const on=!!settings?.eink,html=document.documentElement;
 if(html.classList.contains('eink')!==on)html.classList.toggle('eink',on);
}

export const displayModeSetting=(settings,esc)=>{
 const current=displayModeOf(settings),name=DISPLAY_MODES.find(([id])=>id===current);
 return `<div class="set-row set-display-mode"><span class="set-text"><b>Display Mode</b><small>${esc(name?name[2]:'Custom: your own mix of the switches below.')}</small></span><div class="display-modes" role="radiogroup" aria-label="Display Mode">${DISPLAY_MODES.map(([id,label])=>`<button type="button" role="radio" aria-checked="${id===current}" class="display-mode${id===current?' active':''}" data-do="display-mode" data-mode="${id}">${esc(label)}</button>`).join('')}</div></div>`;
};
