// Duel Puzzles check (assets/personal/puzzles, tools/import_duelist_world_puzzles.py): every puzzle loads in the real
// engine from its own script, with no script error, and opens on the player's turn with a choice to make; and giving
// up (ending the turn at once) loses it, so EDOPro's puzzle rule (aux.BeginPuzzle) works. Writes nothing.
//
// Usage: node tools/test_puzzles.mjs [puzzle id] [--load-only] [--json]
//   --load-only  skip the give-up check; --json  last line: {"failed": [ids]} (the importer reads it)
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const {MobileDuel,M,R,I,B}=await import(new URL('../android/web/duel.js',import.meta.url));
const args=process.argv.slice(2),loadOnly=args.includes('--load-only'),asJson=args.includes('--json'),only=args.find(a=>!a.startsWith('--'));
const DIR='assets/personal/puzzles/';
if(!fs.existsSync(root+DIR+'index.json')){console.log('No puzzles imported (assets/personal/puzzles/index.json).');if(asJson)console.log(JSON.stringify({failed:[]}));process.exit(0)}
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const {puzzles}=json(DIR+'index.json');
const cards=new Map([...meta.cards,...meta.tokenCards,...(meta.gauntletCards||[])].map(c=>[c.id,c]));
const engine=await new MobileDuel([...cards.values()]).init([data,scripts]);
const failed=[];const fail=(p,msg)=>{failed.push(p.id);if(!asJson)console.log(`FAIL ${p.id} (${p.group} · ${p.title}): ${msg}`)};

function start(p){
 const lua=fs.readFileSync(root+DIR+p.script,'utf8');
 return engine.start([],[],p.lp[0],p.lp[1],0,1,[],[],'',0,null,{...p.rules,puzzle:lua});
}
const list=puzzles.filter(p=>!only||p.id===only),ids=new Set();
for(const p of list){
 if(ids.has(p.id))fail(p,'duplicate id');ids.add(p.id);
 try{
  let s=start(p);
  // The player's first real choice (the opponent may answer something first).
  let guard=0;while(!s.finished&&engine.pending&&engine.pending.player!==0&&guard++<200)s=engine.respond(engine.auto());
  const m=engine.pending;
  if(engine.errors.length)fail(p,'script errors: '+[...new Set(engine.errors)].slice(0,2).join(' | '));
  else if(s.finished)fail(p,'the duel is over before the player acts');
  else if(!m||m.player!==0)fail(p,'the player never gets a choice');
  else if(!loadOnly){
   // Give up: pass every chance and end the turn; the puzzle rule must make the player lose.
   guard=0;
   while(!s.finished&&engine.pending&&guard++<400){
    const q=engine.pending;let r;
    if(q.player===0&&q.type===M.SELECT_IDLECMD)r={type:R.SELECT_IDLECMD,action:q.to_ep?I.TO_EP:I.TO_BP,index:null};
    else if(q.player===0&&q.type===M.SELECT_BATTLECMD)r={type:R.SELECT_BATTLECMD,action:B.TO_EP,index:null};
    else if(q.type===M.SELECT_CHAIN)r={type:R.SELECT_CHAIN,index:q.forced?0:null};
    else r=engine.auto(q);
    s=engine.respond(r);
   }
   if(!s.finished)fail(p,`giving up does not end the duel (turn ${engine.turn}, prompt ${engine.pending?.type} for ${engine.pending?.player}, ${engine.choices().map(c=>c.label).slice(0,4).join(" / ")})`);
   else if(s.finished.player!==1)fail(p,`giving up does not lose (winner ${s.finished.player})`);
  }
 }catch(e){fail(p,'engine: '+String(e?.message||e).slice(0,200))}
 try{engine.destroy()}catch{}
}
if(asJson)console.log(JSON.stringify({failed:[...new Set(failed)]}));
else console.log(failed.length?`${new Set(failed).size} of ${list.length} puzzles failed`:`puzzles ok (${list.length})`);
process.exit(failed.length&&!asJson?1:0);
