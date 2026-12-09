// Settings > AI learning (user, 2026-12-02): what the learning logs hold (learning_log.py: decisions and duel logs),
// export them as one file, and import other players' files into this device's ever-growing log. The importer only
// adds records it has not seen: a file imported again, or a longer one from the same player, adds just the new ones.
// Files are gzip-compressed JSON (.json.gz); plain .json imports too.
import {saveFile as save} from './deck-files.js';
// The CPU's learned behaviour (user, 2026-12-04: "look at the CPUs changed/learned behaviour rules and decide to uncheck
// them"): the rules upstream's CPU took from player replays (replay-rules.js, read by smart_policy.js at every decision,
// so removing one from the set switches it off at once), and the cards it learned from human duels (learning_log.py).
import {acceptedReplayRules} from './replay-rules.js';
import {describePrior} from './human-priors.js';
import {describeCpuCard} from './cpu-learning.js';
const RULES_OFF_KEY='rogue-cpu-rules-off-v1';
const RULE_TEXT={
 summon_resources:['Search cards only with a target','Reasoning, Reinforcement of the Army and Skilled Dark Magician are played only when they can find or power up something.'],
 efficient_sacrifice:['Worthwhile sacrifices','Share the Pain and Dark Dust Spirit are used only when the trade pays off.'],
 hold_combat_traps:['Keep battle traps for battle','Kunai with Chain, Energy Drain and Metalmorph wait for an attack instead of being used early.'],
 repeat_flip:['Safe Royal Keeper flips','Royal Keeper flips again only when no piercing attacker can punish it.'],
 restricted_attackers:['No attackers that cannot attack','Cave Dragon (except on an empty field, where it is a free 2000 ATK blocker) and The Unfriendly Amazon are not summoned when they could not attack.'],
 clown_removal:['Crass Clown bounce','Crass Clown set in Defense Position uses its bounce when there is a target.'],
 swap_value:['Creature Swap for value','Creature Swap only when the exchange gains something.'],
 wipe_tribute:['Dark Dust Spirit tributes','Dark Dust Spirit tributes face-up monsters it would destroy anyway.'],
 persistent_defense:['Ordeal of a Traveler timing','Ordeal of a Traveler is activated against an attack, when it matters.'],
};
const ALL_RULES=[...acceptedReplayRules];
function rulesOff(){try{return new Set(JSON.parse(localStorage.getItem(RULES_OFF_KEY)||'[]'))}catch{return new Set()}}
function applyRules(){const off=rulesOff();for(const r of ALL_RULES){if(off.has(r))acceptedReplayRules.delete(r);else acceptedReplayRules.add(r)}}
applyRules();
let api=null;
const gz=new Uint8Array([0x1f,0x8b]);
export function learningPane(){
 return `<h2>AI learning</h2><p class="muted">Your picks, retired cards, decks and duels are logged on this device to teach the CPU. Share your log with others, or import theirs: only new entries are added.</p><div class="learning-panel" data-learning-panel><p class="muted">Loading…</p></div>
 <div class="set-row"><span class="set-text"><b>Your name in shared logs</b><small>Optional. Shown to players who import your log.</small></span><input class="learning-name" data-learn-name maxlength="32" aria-label="Your name in shared logs"></div>
 <div class="settings-actions learning-actions"><button data-learn="export">Export learning log</button><label class="set-file learning-import">Import learning logs <input id="learning-import-file" type="file" accept=".gz,.json,application/json,application/gzip" multiple></label></div>
 <p class="learning-status muted" role="status" aria-live="polite"></p>`;
}
const status=text=>{const el=document.querySelector('.learning-status');if(el)el.textContent=text};
export async function fillLearning(){
 const box=document.querySelector('[data-learning-panel]');if(!box||!api)return;
 try{
  const s=(await api.command('learning-summary')).result,c=s.counts||{},n=k=>Number(c[k]||0).toLocaleString();
  const name=document.querySelector('[data-learn-name]');if(name&&document.activeElement!==name)name.value=s.name||'';
  const thumbs=ids=>ids.length?`<div class="learning-cards">${ids.map(id=>`<img loading="lazy" src="assets/cards/${id}.jpg" alt="" title="${api.esc(api.cardName(id))}">`).join('')}</div>`:'<p class="muted">Not enough decisions yet.</p>';
  box.innerHTML=`<div class="learning-stats" data-no-i18n>
   <div><small>Card picks</small><strong>${n('pick')}</strong></div><div><small>Retire choices</small><strong>${n('retire')}</strong></div>
   <div><small>Decks built</small><strong>${n('deck')}</strong></div><div><small>Duel logs</small><strong>${n('duel')}</strong></div>
   <div><small>Players</small><strong>${Number(s.sources||0).toLocaleString()}</strong></div><div><small>Cards rated</small><strong>${Number(s.cards||0).toLocaleString()}</strong></div><div><small>CPU learned cards</small><strong>${Number(s.priors||0).toLocaleString()}</strong></div></div>
   <p class="muted learning-id" data-no-i18n>Your log ID: ${api.esc(s.source)} · ${Number(s.own||0).toLocaleString()} own entries</p>
   <h3>Humans choose more often than chance</h3>${thumbs(s.liked||[])}<h3>Humans avoid</h3>${thumbs(s.avoided||[])}
   ${cpuRules()}${await learnedCards()}${await cpuExperience()}`;
 }catch(e){box.innerHTML=`<p class="muted">${api.esc(e.message||String(e))}</p>`}
}
function cpuRules(){
 const off=rulesOff();
 return `<h3>CPU rules learned from replays</h3><p class="muted">Behaviour the CPU took from players' duel replays. Untick one to switch it off.</p><div class="cpu-rules" data-no-i18n>${ALL_RULES.map(r=>{const [t,d]=RULE_TEXT[r]||[r,''];return `<label class="cpu-rule"><input type="checkbox" data-cpu-rule="${r}" ${off.has(r)?'':'checked'}><span><b>${api.esc(t)}</b><small>${api.esc(d)}</small></span></label>`}).join('')}</div>`;
}
async function learnedCards(){
 let rows=[];try{rows=(await api.command('learning-learned')).result||[]}catch{}
 return `<h3>CPU cards learned from human duels</h3><p class="muted">Cards the CPU plays the way humans did in the same situation (LP, a stronger attacker against it, whose turn, board and hand), where its own rules had no opinion. Untick a card to switch that off.</p>${rows.length?`<div class="cpu-learned" data-no-i18n>${rows.map(r=>`<label class="cpu-rule cpu-card"><input type="checkbox" data-prior-card="${r.card}" ${r.off?'':'checked'}><img loading="lazy" src="assets/cards/${r.card}.jpg" alt=""><span><b>${api.esc(api.cardName(r.card))}</b>${(describePrior(r).length?describePrior(r):['No clear habit yet in any situation.']).map(x=>`<small>${api.esc(x)}</small>`).join('')}</span></label>`).join('')}</div>`:'<p class="muted">None yet: the CPU learns a card after a few logged duels with it in similar situations.</p>'}`;
}
// The CPU's own experience (cpu-learning.js, cpu_learning.py, 2026-12-06): its switches, what it learned per card, the
// human combo routes it follows, and a reset of this device's part.
const CPU_SWITCHES=[
 ['record','Learn from its own duels','After every duel the CPU judges its card decisions by what followed and by the result.'],
 ['use','Use what it learned','Where its rules have no opinion, it plays cards the way that paid off. Includes the experience shipped with the game.'],
 ['explore','Try untested cards','Now and then (at most 3 times a duel) it tries a card it has too little experience with. Learns faster, plays a little worse.'],
 ['routes','Follow human combo routes','Turn routes humans made in duels they won: the CPU follows one when it holds the cards.'],
];
async function cpuExperience(){
 let s={settings:{}},rows=[],routes=[];
 try{[s,rows,routes]=await Promise.all([api.command('cpulearn-summary'),api.command('cpulearn-learned'),api.command('learning-routes')].map(p=>p.then(r=>r.result)))}catch{}
 const set=s.settings||{},n=v=>Number(v||0).toLocaleString();
 const cardRows=rows.map(r=>({r,lines:describeCpuCard(r).slice(0,3)})).filter(x=>x.lines.length).slice(0,60);
 return `<h3>CPU's own experience</h3><p class="muted">What the CPU learned from its own duels: a decision counts as good when its board and LP improved by its next turn and it went on to win.</p>
  <div class="learning-stats" data-no-i18n><div><small>Duels learned</small><strong>${n(s.duels)}</strong></div><div><small>Decisions judged</small><strong>${n(s.decisions)}</strong></div><div><small>Cards (this device)</small><strong>${n(s.cards)}</strong></div><div><small>Cards (shipped)</small><strong>${n(s.base)}</strong></div><div><small>Combo routes</small><strong>${n(routes?.length)}</strong></div></div>
  <div class="cpu-rules" data-no-i18n>${CPU_SWITCHES.map(([k,t,d])=>`<label class="cpu-rule"><input type="checkbox" data-cpu-learn="${k}" ${set[k]===false||k==='explore'&&!set[k]?'':'checked'}><span><b>${api.esc(t)}</b><small>${api.esc(d)}</small></span></label>`).join('')}</div>
  ${cardRows.length?`<div class="cpu-learned" data-no-i18n>${cardRows.map(({r,lines})=>`<label class="cpu-rule cpu-card"><input type="checkbox" data-cpu-card="${r.card}" ${r.off?'':'checked'}><img loading="lazy" src="assets/cards/${r.card}.jpg" alt=""><span><b>${api.esc(api.cardName(r.card))}</b>${lines.map(x=>`<small>${api.esc(x)}</small>`).join('')}</span></label>`).join('')}</div>`:'<p class="muted">No clear lessons yet: a card needs at least 6 tries of each choice in a similar situation.</p>'}
  ${routes?.length?`<h3>Human combo routes</h3><ol class="cpu-routes" data-no-i18n>${routes.slice(0,12).map(r=>`<li>${r.steps.map(([k,c])=>`${{s:'Summon',p:'Special Summon',a:'Activate'}[k]} ${api.esc(api.cardName(c))}`).join(' → ')} <small class="muted">(${r.n} won duels)</small></li>`).join('')}</ol>`:''}
  <div class="settings-actions"><button data-learn="cpu-reset">Reset the CPU's own experience</button></div>`;
}
function resetCpu(){
 api.dialog("Reset the CPU's own experience?",'<div data-no-i18n><p>This clears what the CPU learned from duels on this device. The experience shipped with the game and your switches stay. This cannot be undone.</p><div class="settings-actions"><button class="primary" data-cpu-reset-yes>Reset</button><button data-cpu-reset-no>Cancel</button></div></div>');
 const m=document.getElementById('modal');
 m?.querySelector('[data-cpu-reset-no]')?.addEventListener('click',()=>api.closeDialog());
 m?.querySelector('[data-cpu-reset-yes]')?.addEventListener('click',async()=>{
  api.closeDialog();
  try{await api.command('cpulearn-reset');await api.onCpuLearningChanged?.();status("The CPU's own experience was reset.")}catch(e){status(api.ruleMessage(e))}
  await fillLearning();
 });
}
async function gzip(text){
 if(typeof CompressionStream==='undefined')return {blob:new Blob([text],{type:'application/json'}),ext:'json',mime:'application/json'};
 const stream=new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
 return {blob:await new Response(stream).blob(),ext:'json.gz',mime:'application/gzip'};
}
async function readLog(file){
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]===gz[0]&&bytes[1]===gz[1]){
  if(typeof DecompressionStream==='undefined')throw Error('This browser cannot open .gz files. Import the .json version.');
  return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 }
 return new TextDecoder().decode(bytes);
}
async function exportLog(button){
 button.disabled=true;status('Preparing your learning log…');
 try{
  const text=(await api.command('learning-export')).result,data=JSON.parse(text);
  const day=new Date().toISOString().slice(0,10).replace(/-/g,''),{blob,ext,mime}=await gzip(text);
  status(await save(blob,`rogue-learning-${String(data.exported_by).slice(0,8)}-${day}.${ext}`,mime)+` ${data.records.length.toLocaleString()} entries.`);
 }catch(e){status(e.message||String(e))}finally{button.disabled=false}
}
async function importLogs(files){
 const out=[];
 for(const file of files){
  try{status(`Importing ${file.name}…`);const r=(await api.command('learning-import',await readLog(file))).result;
   out.push(`<li><b>${api.esc(file.name)}</b>: ${r.added.toLocaleString()} new, ${r.already.toLocaleString()} already here${r.invalid?`, ${r.invalid.toLocaleString()} unreadable`:''}${r.added?` (from ${Object.keys(r.sources).length} ${Object.keys(r.sources).length===1?'player':'players'})`:''}</li>`)}
  catch(e){out.push(`<li><b>${api.esc(file.name)}</b>: ${api.esc(api.ruleMessage(e))}</li>`)}
 }
 status('');api.dialog('Learning logs imported',`<ul class="learning-import-result" data-no-i18n>${out.join('')}</ul>`);
 await fillLearning();
}
// command, dialog, closeDialog, esc, cardName, ruleMessage, onPriorsChanged, onCpuLearningChanged: from mobile.js.
export function installLearningUI(options){
 api=options;
 document.addEventListener('click',e=>{const el=e.target.closest('[data-learn="export"]');if(el)void exportLog(el);if(e.target.closest('[data-learn="cpu-reset"]'))resetCpu()});
 document.addEventListener('change',async e=>{
  if(e.target.id==='learning-import-file'){const files=[...e.target.files||[]];e.target.value='';if(files.length)await importLogs(files);return}
  if(e.target.matches?.('[data-learn-name]'))try{await api.command('learning-name',e.target.value)}catch{}
  if(e.target.matches?.('[data-cpu-rule]')){const off=rulesOff();(e.target.checked?off.delete(e.target.dataset.cpuRule):off.add(e.target.dataset.cpuRule));try{localStorage.setItem(RULES_OFF_KEY,JSON.stringify([...off]))}catch{}applyRules();return}
  if(e.target.matches?.('[data-cpu-learn]')){try{await api.command('cpulearn-setting',{key:e.target.dataset.cpuLearn,on:e.target.checked});await api.onCpuLearningChanged?.()}catch(err){e.target.checked=!e.target.checked}return}
  if(e.target.matches?.('[data-cpu-card]')){try{await api.command('cpulearn-card-set',{card:Number(e.target.dataset.cpuCard),on:e.target.checked});await api.onCpuLearningChanged?.()}catch(err){e.target.checked=!e.target.checked}return}
  if(e.target.matches?.('[data-prior-card]')){try{await api.command('learning-prior-set',{card:Number(e.target.dataset.priorCard),on:e.target.checked});await api.onPriorsChanged?.()}catch(err){e.target.checked=!e.target.checked}}
 });
}
