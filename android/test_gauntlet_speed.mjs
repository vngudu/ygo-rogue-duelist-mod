// Locals Gauntlet speed runs (user, 2026-11-29: "activate speed run (minimum 20 main deck cards, less zones, 4000 LP)"):
// engine.js rules {zones, speed:true} adds THREE_COLUMNS_FIELD, so only the middle three Monster and Spell & Trap zones
// (sequences 1-3) can be used by either duelist; mobile.js draws sequences 0 and 4 as locked. 4000 LP and a 20-card
// Main Deck come from gauntlet.py (begin) and are passed to engine.start as usual.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^﻿/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const OX=meta.cards.find(c=>c.name==='Battle Ox').id;
const e=await new MobileDuel([...meta.cards,...meta.tokenCards]).init([data,scripts]);
const play=rules=>{let s=e.start(Array(20).fill(OX),Array(40).fill(OX),4000,4000,5,7,[],[],'',5,null,rules);const places=new Set(),used=new Set();
 for(let n=0;n<4000&&!s.finished&&e.turn<=12;n++){const m=e.pending;if(!m)break;if(m.type===M.SELECT_PLACE)for(const c of e.choices(m))places.add(c.response.places[0].sequence);
  s=e.respond(e.auto());for(const p of [0,1])e.query(p,L.MZONE).forEach((c,i)=>c&&used.add(i))}
 const out={places:[...places].sort(),used:[...used].sort(),lp:s.lp,three:e.threeColumns,errors:e.errors.length};e.destroy();return out};
const speed=play({zones:null,speed:true});
console.log('speed',JSON.stringify(speed));
assert.equal(speed.three,true);assert.equal(speed.errors,0,'no script errors');
assert(speed.places.length&&speed.places.every(q=>q>=1&&q<=3),'only zones 2-4 are offered');
assert(speed.used.every(q=>q>=1&&q<=3),'monsters only ever stand in zones 2-4');
assert(Math.max(...speed.lp)===4000,'the duel runs at 4000 LP');
const plain=play(null);
console.log('plain',JSON.stringify(plain));
assert.equal(plain.three,false);assert(plain.places.some(q=>q===0||q===4),'a normal duel still offers all five zones');
const link=play({zones:'link',speed:true});
assert(link.three&&link.places.every(q=>q>=1&&q<=3||q>=5),'speed rules combine with the Link field');
console.log('PASS Gauntlet speed runs: three columns, 4000 LP, 20-card decks (6 checks)');
