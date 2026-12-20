#!/usr/bin/env node
// Release smoke test (user, 2026-12-20: "Smoke test"). Plays the TCG Expansion modes in a real browser the way a player
// taps through them, because the bugs of 1.0.6 only showed in play: every Gauntlet, Table One and Draft Night duel froze
// at 0 LP (1.0.7), and the shop's Buy and Protect buttons did nothing (1.0.8). Static tests did not see either.
//
//   node tools/smoke_release.mjs [--web <folder>] [--lang <code>] [--headed] [--keep-open]
//
// --web: the web build to test (default android/web; for the friends zip, its unpacked "game files" folder).
// --lang: play in another game language (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr; default en) and list at the end
// every text seen on screen that the language's dictionary leaves in English (user, 2026-12-20: "Yes fix").
// It runs on a new, empty browser profile (nothing of the player's is read or changed) with Edge or Chrome from this PC.
//
// Steps: the main menu's version label (VERSION and mod-edition.js MOD_VERSION, AGENTS.md); Locals Gauntlet: a new run,
// the first table's duel won at 0 LP, the Duel Points shop (buy one card, protect one), the table fee, the reward and the
// retire screen, back on the map; Table One: a run with a character deck, a duel won, streak 1; Draft Night: all 17
// rounds drafted, a duel won. A duel is won the real way: the opponent's LP is set to 0 (Duel.SetLP, as cheat mode does)
// and the player's next answer (End turn) lets the core end the duel, so the result path is the one players hit.
// Any uncaught page error fails the run. Exit code 0 = all steps passed.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import {serve,launch} from './smoke_lib.mjs';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const argv=process.argv.slice(2),flag=n=>argv.includes(n),opt=(n,d)=>{const i=argv.indexOf(n);return i>=0?argv[i+1]:d};
const WEB=resolve(opt('--web',join(ROOT,'android','web')));
const LANG=opt('--lang','en'),LOCALE=LANG==='en'?'en-US':LANG==='zh-tw'?'zh-TW':LANG;
const VERSION=readFileSync(join(ROOT,'VERSION'),'utf8').trim();
const MOD_VERSION=readFileSync(join(WEB,'mod-edition.js'),'utf8').match(/MOD_VERSION="([^"]+)"/)?.[1];

// Page-side helpers, defined once after the game has loaded. Every step only taps what a player can tap ([data-g] and
// [data-do] buttons); waits poll the page instead of sleeping a fixed time, since the first Python command takes seconds.
const HELPERS=String.raw`
window.__smoke={
 sleep:ms=>new Promise(r=>setTimeout(r,ms)),
 async until(fn,label,ms=60000){const t=Date.now();while(Date.now()-t<ms){let v;try{v=fn()}catch{}if(v)return v;await this.sleep(150)}throw new Error('Timed out: '+label)},
 q:s=>document.querySelector(s),
 head:()=>document.querySelector('#app').innerText.replace(/\s+/g,' ').slice(0,160),
 // The first visible, enabled match (screens keep hidden copies of some buttons, e.g. a second Continue).
 vis:sel=>[...document.querySelectorAll(sel)].find(e=>e.offsetParent!==null||e.getClientRects().length),
 // Waits for a randomizer wheel or reel to finish first: it covers the screen, so a player cannot tap under it.
 async tap(sel,label=sel,ms=60000){const el=await this.until(()=>{if(document.querySelector('.g-wheel-overlay,.g-reel'))return null;const e=this.vis(sel+':not([disabled])');return e},label,ms);el.click();await this.sleep(120);return el},
 // The main menu opens a mode from its card carousel; this is the same action (data-do) through the game's own handler.
 async openMode(mode){const b=document.createElement('button');b.dataset.do=mode;b.hidden=true;document.querySelector('#app').append(b);b.click();b.remove();
  await this.until(()=>shadowTest.screen()===mode,'open '+mode);await this.until(()=>document.querySelector('[data-g]'),mode+' screen')},
 async closeDialog(){const m=document.querySelector('#modal');if(m?.open){const c=m.querySelector('[data-do=close]');if(c)c.click();else m.close();await this.sleep(200)}},
 // Back to the main menu through the mode's own buttons (its hub, then Exit), which also removes its tap listener.
 async leaveMode(){await this.closeDialog();if(document.querySelector('[data-g=hub]')){await this.tap('[data-g=hub]');await this.until(()=>document.querySelector('[data-g=exit]'),'hub')}
  await this.tap('[data-g=exit]');await this.until(()=>shadowTest.screen()==='title','main menu')},
 // Taps each shop tile of a kind (buy, protect) and keeps the cheapest whose button turns on, so both a purchase and a
 // protection fit in one duel's Duel Points. Answers the enabled button.
 async cheapest(kind,button){
  await this.until(()=>this.vis('[data-g=shop-sel][data-kind='+kind+']'),'a card to '+kind+' (a shop tile marked data-kind='+kind+'; 1.0.6 lost that mark)',10000);
  let best=null;const n=document.querySelectorAll('[data-g=shop-sel][data-kind='+kind+']').length;
  for(let i=0;i<n;i++){const t=document.querySelectorAll('[data-g=shop-sel][data-kind='+kind+']')[i];if(!t)break;t.click();await this.sleep(60);
   const b=document.querySelector(button),cost=+(b?.textContent.match(/(\d+)\D*$/)?.[1]||0);if(b&&!b.disabled&&cost&&(!best||cost<best.cost))best={i,cost}}
  if(!best)throw new Error('No '+kind+' button turned on for any card (1.0.6: they stayed off)');
  document.querySelectorAll('[data-g=shop-sel][data-kind='+kind+']')[best.i].click();await this.sleep(100);
  return await this.until(()=>{const b=document.querySelector(button);return b&&!b.disabled&&b},'an enabled '+kind+' button',5000)},
 // The points left, from the shop's own number (.g-points), so the check reads the same in every language.
 points:()=>{const e=document.querySelector('.g-points');const n=e?parseInt(e.textContent.replace(/\D/g,''),10):NaN;if(Number.isFinite(n))return n;const m=document.querySelector('#app').innerText.match(/Duel Points\s*(\d+)/);return m?+m[1]:null},
 // Starts the duel from the opponent's intro and wins it at 0 LP; answers the mode screen it returns to.
 async winDuel(home){
  await this.until(()=>{const s=document.querySelector('#modal[open] [data-g-start]');if(s)s.click();return shadowTest.screen()==='duel'},'duel start',90000);
  // The answer goes in once the duel waits for the player with no window open (a tap during the opening cues is queued;
  // one while a card is inspected is ignored). If the duel still runs 20 s after it, the next player prompt is used.
  for(let attempt=1;;attempt++){
   const pick=await this.until(()=>{const e=shadowTest.engine();
    // A window that only informs (revealed cards and the like) is closed as a player would.
    const info=shadowTest.screen()==='duel'&&document.querySelector('#modal[open] [data-do=close]');if(info){info.click();return null}
    if(shadowTest.screen()!=='duel'||e?.pending?.player!==0||document.querySelector('#modal[open],.coin-toss,.dice-toss,.duel-cue'))return null;return e.choices().find(c=>/^(End turn|Enter battle phase)/.test(c.label))},'a turn of the player with End turn',180000);
   const e=shadowTest.engine();e.adminApply({kind:'set-lp',side:1,amount:0});await shadowTest.respond(pick.response);
   try{await this.until(()=>shadowTest.screen()===home,'',20000);break}
   catch{if(e.finished||shadowTest.engine()?.finished)throw new Error('The duel ended at 0 LP but the game stayed on the field and showed no result (the 1.0.6 freeze); engine result '+JSON.stringify(e.finished||shadowTest.engine()?.finished));
    if(shadowTest.screen()!=='duel'||attempt>=4)throw new Error('Timed out: the duel ends and '+home+' opens again (1.0.6 froze here at 0 LP); LP '+JSON.stringify(e.lp)+', screen '+shadowTest.screen())}
  }
  await this.sleep(800);return true}
};true`;

const steps=[];
const step=(name,code)=>steps.push({name,code});

step('Main menu version label',`
 const el=await __smoke.until(()=>document.querySelector('.title-version'),'version label');
 const text=el.textContent.replace(/\\s+/g,' ').trim();
 if(!text.includes('v'+${JSON.stringify(VERSION)}))throw new Error('Label "'+text+'" lacks v'+${JSON.stringify(VERSION)});
 if(!text.includes('TCG Expansion '+${JSON.stringify(MOD_VERSION)}))throw new Error('Label "'+text+'" lacks TCG Expansion '+${JSON.stringify(MOD_VERSION)});
 return text`);

step('Locals Gauntlet: new run to the map',`
 await __smoke.openMode('gauntlet');
 await __smoke.tap('[data-g=new]');await __smoke.tap('[data-g=start-run]','Start run');
 await __smoke.tap('[data-g=starter]','starter deck',90000);await __smoke.tap('[data-g=start-focus]','booster focus');
 await __smoke.tap('[data-g=opening-seen]:last-of-type','after the boosters',90000);
 await __smoke.tap('[data-g=table][data-id]','first table');await __smoke.tap('[data-g=draw]','Draw opponent');
 const opp=(await __smoke.tap('[data-g=duel]','Duel',30000)).textContent.trim();return opp`);

step('Locals Gauntlet: duel won at 0 LP',`
 await __smoke.winDuel('gauntlet');
 await __smoke.until(()=>document.querySelector('[data-g=shop-done]'),'the Duel Points shop after the win');
 return 'Duel Points '+__smoke.points()`);

step('Locals Gauntlet shop: buy a card',`
 const before=__smoke.points();
 await __smoke.tap('[data-g=shop-tab][data-key=buy]');const btn=await __smoke.cheapest('buy','[data-g=shop-buy]');
 const label=btn.textContent.trim();btn.click();
 const after=await __smoke.until(()=>{const p=__smoke.points();return p!==null&&p<before&&p+''},'Duel Points to go down after buying',20000);
 return label+': '+before+' → '+after`);

step('Locals Gauntlet shop: protect a card',`
 const before=__smoke.points();
 await __smoke.tap('[data-g=shop-tab][data-key=protect]');const btn=await __smoke.cheapest('protect','[data-g=shop-protect]');
 const label=btn.textContent.trim();btn.click();
 const after=await __smoke.until(()=>{const p=__smoke.points();return p!==null&&p<before&&p+''},'Duel Points to go down after protecting',20000);
 return label+': '+before+' → '+after`);

step('Locals Gauntlet: fee, reward and back to the map',`
 // With Duel Points left the game asks "Leave the shop?"; the answer is yes.
 await __smoke.tap('[data-g=shop-done]');
 await __smoke.until(()=>{const y=document.querySelector('#modal[open] [data-g-go]');if(y){y.click();return false}return __smoke.vis('[data-g=focus]')},'reward focus');
 await __smoke.tap('[data-g=focus]','reward focus');
 await __smoke.until(()=>document.querySelector('[data-g=pick]'),'reward cards');
 for(let i=0;i<12&&document.querySelector('[data-g=keep]')?.disabled;i++){const p=document.querySelector('[data-g=pick]:not(.selected)');if(!p)break;p.click();await __smoke.sleep(200)}
 await __smoke.tap('[data-g=keep]','Keep');
 await __smoke.until(()=>document.querySelector('[data-g=retire]')||document.querySelector('[data-g=draw]'),'retire screen or map');
 if(document.querySelector('[data-g=retire]')){
  for(let i=0;i<12&&document.querySelector('[data-g=retire]')?.disabled;i++){const p=document.querySelector('[data-g=pick]:not(.selected)');if(!p)break;p.click();await __smoke.sleep(200)}
  await __smoke.tap('[data-g=retire]','Retire')}
 await __smoke.until(()=>document.querySelector('[data-g=draw]'),'the map with the next table');
 const head=__smoke.head();if(!/\\b1\\/\\d+/.test(head))throw new Error('The map does not count the cleared table: '+head);
 await __smoke.leaveMode();return head.match(/\\b1\\/\\d+/)[0]+' tables cleared'`);

step('Table One: run with a character deck, duel won',`
 await __smoke.openMode('tableone');
 await __smoke.tap('[data-g=new]');
 await __smoke.tap('[data-g=pick-char]:not([data-id=random]):not([data-id^=custom])','a character deck',30000);
 await __smoke.tap('[data-g=start]','Play this deck');await __smoke.tap('[data-g=duel]','Next duel',30000);
 await __smoke.winDuel('tableone');
 const dlg=await __smoke.until(()=>document.querySelector('#modal[open]')?.innerText,'the win window');
 if(!/\\b1\\b/.test(dlg))throw new Error('No streak of 1 in: '+dlg);
 await __smoke.leaveMode();return dlg.replace(/\\s+/g,' ').slice(0,120)`);

step('Draft Night: full draft, duel won',`
 await __smoke.openMode('draftnight');
 await __smoke.tap('[data-g=new]');let rounds=0;
 while(true){
  const keep=await __smoke.until(()=>document.querySelector('[data-g=keep]')||document.querySelector('[data-g=confirm]'),'a draft round or the deck');
  if(keep.dataset.g==='confirm')break;
  const head=__smoke.head();
  for(let i=0;i<12&&document.querySelector('[data-g=keep]')?.disabled;i++){const p=document.querySelector('[data-g=pick]:not(.selected)');if(!p)break;p.click();await __smoke.sleep(150)}
  await __smoke.tap('[data-g=keep]','Keep');await __smoke.until(()=>__smoke.head()!==head,'the next round');
  if(++rounds>40)throw new Error('The draft does not end');
 }
 await __smoke.tap('[data-g=confirm]','Build my deck');await __smoke.tap('[data-g=duel]','Next duel',30000);
 await __smoke.winDuel('draftnight');
 const dlg=await __smoke.until(()=>document.querySelector('#modal[open]')?.innerText,'the win window');
 await __smoke.leaveMode();return rounds+' rounds; '+dlg.replace(/\\s+/g,' ').slice(0,100)`);

const t0=Date.now(),errors=[],results=[];
const srv=await serve(WEB);const b=await launch({headless:!flag('--headed')});
const page=b.page;
page.on('Runtime.exceptionThrown',p=>errors.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text||'').split('\n').slice(0,3).join(' | ')));
console.log(`Smoke test: ${WEB}\nBrowser profile: ${b.profile} (new, empty)\n`);
let failed=false;
try{
 // English, so the step results read the same on every PC. Set before the page loads, and kept by the reload below.
 await page.send('Emulation.setLocaleOverride',{locale:LOCALE}).catch(()=>{});
 await page.send('Network.enable');await page.send('Network.setUserAgentOverride',{userAgent:(await page.eval('navigator.userAgent')),acceptLanguage:LOCALE+','+LANG});
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`Object.defineProperty(navigator,'language',{get:()=>${JSON.stringify(LOCALE)}});Object.defineProperty(navigator,'languages',{get:()=>[${JSON.stringify(LOCALE)},${JSON.stringify(LANG)}]});`});
 await page.send('Page.navigate',{url:`http://127.0.0.1:${srv.port}/index.html`});
 const load=Date.now();
 // The loader asks once whether to preload music and art; "faster start" is the lighter choice.
 while(Date.now()-load<240000){
  const s=await page.eval(`(()=>{const f=document.querySelector('[data-sounds]');if(f){f.click();return 'asked'}return window.shadowTest&&shadowTest.screen()==='title'?'ready':''})()`).catch(()=>'');
  if(s==='ready')break;await new Promise(r=>setTimeout(r,500));
 }
 if(!(await page.eval(`!!window.shadowTest&&shadowTest.screen()==='title'`)))throw new Error('The game did not reach the main menu in 4 minutes');
 await page.eval(HELPERS);await page.eval(`(async()=>{await __smoke.sleep(1500);await __smoke.closeDialog()})()`);
 // Another language: every 300 ms, the visible text runs the dictionary gives back unchanged (i18n.js t(), the same
 // module the screens use). Text marked data-no-i18n (names kept as written) and runs without letters are skipped.
 if(LANG!=='en')await page.eval(`(async()=>{const {t}=await import('./i18n.js');window.__untranslated=new Map();
  const scan=()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,el=n.parentElement;
   if(!el||el.closest('[data-no-i18n],script,style,#loading-status')||!el.getClientRects().length)continue;const s=n.textContent.replace(/\\s+/g,' ').trim();
   if(!/[A-Za-z]{3}/.test(s)||t(s)!==s)continue;const where=shadowTest.screen();const k=s.slice(0,300);if(!__untranslated.has(k))__untranslated.set(k,where)}};
  setInterval(scan,300);return true})()`);
 results.push(['Game loads to the main menu',true,((Date.now()-load)/1000).toFixed(0)+' s']);
 for(const s of steps){
  const st=Date.now(),before=errors.length;
  try{const v=await page.eval(`(async()=>{${s.code}\n})()`,{timeout:600000});
   if(errors.length>before)throw new Error('Page error: '+errors.slice(before).join(' / '));
   results.push([s.name,true,`${v??''} (${((Date.now()-st)/1000).toFixed(0)} s)`])}
  catch(e){failed=true;results.push([s.name,false,e.message+' · screen: '+(await page.eval(`(window.shadowTest?.screen?.()||'?')+' · '+(window.__smoke?.head?.()||'')+(document.querySelector('#modal')?.open?' · open window: '+document.querySelector('#modal').innerText.replace(/\\s+/g,' ').slice(0,160):'')`).catch(()=>'?'))]);break}
 }
}catch(e){failed=true;results.push(['Run',false,e.message])}
finally{
 for(const [name,ok,info] of results)console.log(`${ok?'PASS':'FAIL'}  ${name}${info?'  ·  '+info:''}`);
 const left=steps.length+1-results.length;if(left>0)console.log(`SKIP  ${left} later step(s)`);
 const art=[...new Set(srv.misses.filter(p=>/\/assets\/cards\//.test(p)))],other=[...new Set(srv.misses.filter(p=>!/\/assets\/cards\//.test(p)))];
 if(art.length)console.log(`\nNote: ${art.length} card picture(s) missing (shown blank): ${art.slice(0,8).map(p=>p.split('/').pop()).join(', ')}${art.length>8?' …':''}`);
 if(other.length)console.log(`Note: ${other.length} other file(s) not found: ${other.slice(0,8).join(', ')}${other.length>8?' …':''}`);
 if(errors.length)console.log('\nPage errors: '+errors.join(' / '));
 if(LANG!=='en'){const list=await page.eval('JSON.stringify([...(window.__untranslated||[])])').then(JSON.parse).catch(()=>[]);
  console.log(`\nLeft in English in "${LANG}" (${list.length}; may include names and words that are the same in both):`);for(const [text,where] of list)console.log(`  [${where}] ${text}`)}
 console.log(`\n${failed?'FAILED':'All steps passed'} in ${((Date.now()-t0)/1000).toFixed(0)} s`);
 if(!flag('--keep-open')){await b.close();await srv.close()}
 process.exit(failed?1:0);
}
