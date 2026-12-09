// TCG duel music (tcg-music.js, user 2026-12-06): the song a TCG duel plays under each Duel Music mode, the deck
// editors' per-duelist song, locked personal songs, and a build without the personal files.
import assert from 'node:assert/strict';
globalThis.document={addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null};
const locked=new Set(['p-locked']);
globalThis.tcgLocks={locked:(k,id)=>k==='music'&&locked.has(id),condition:()=>'TCG achievement: test'};
let index={tracks:[{id:'p-open',title:'Open',game:'Game',file:'p-open.ogg',seconds:90},{id:'p-locked',title:'Locked',game:'Game',file:'p-locked.ogg',seconds:90}]};
globalThis.fetch=async()=>({ok:!!index,json:async()=>index});
const M=await import('./web/tcg-music.js');
const settings={};let saves=0;
const deal={base:['ygo-a','ygo-b'],songs:['ygo-a','p-locked','ygo-b','p-open'],defaults:{'gauntlet:x':1,'gauntlet:y':2}};
M.installTcgMusic({command:async()=>({result:deal}),settings:()=>settings,save:async()=>{saves++},soundtrack:()=>[{id:'ygo-a',title:'A'},{id:'ygo-b',title:'B'},{id:'ygo-lose',title:'Lose'}],preview:()=>null,dialog(){},closeDialog(){},toast(){}});
await M.loadTcgMusic();
assert.equal(M.musicPath('p-open'),'assets/personal/music/p-open.ogg');
assert.equal(M.musicPath('ygo-a'),'assets/music/ygo-a.m4a');
// Default: the dealt song plays even when it is locked (the default uses every song); a deck editor pick replaces it.
assert.equal(M.pickDuelSong('gauntlet:x'),'p-locked');
assert.equal(M.pickDuelSong('gauntlet:y'),'ygo-b');
settings.duelistMusic={'gauntlet:y':'p-open','gauntlet:x':'p-locked'};
assert.equal(M.pickDuelSong('gauntlet:y'),'p-open','deck editor pick');
// One song: only an unlocked one counts.
settings.tcgMusic={mode:'song',song:'p-locked',playlist:[],order:'order',next:0};
assert.equal(M.pickDuelSong('gauntlet:y'),'p-open','a locked One song falls back to the default');
settings.tcgMusic.song='ygo-a';assert.equal(M.pickDuelSong('gauntlet:y'),'ygo-a');
// Playlist in order: one song per duel, locked ones skipped, wraps around and is saved.
settings.tcgMusic={mode:'playlist',song:'',playlist:['ygo-b','p-locked','p-open'],order:'order',next:0};
assert.deepEqual([1,2,3].map(()=>M.pickDuelSong('gauntlet:x')),['ygo-b','p-open','ygo-b']);
assert.ok(saves>=3,'the playlist position is saved');
// Playlist random: never the same song twice in a row when there is a choice.
settings.tcgMusic.order='random';let last=null;
for(let i=0;i<30;i++){const s=M.pickDuelSong('gauntlet:x');assert.ok(['ygo-b','p-open'].includes(s));assert.notEqual(s,last);last=s}
// Shuffle: unlocked songs only (the Lose jingle is not a duel song).
settings.tcgMusic={mode:'shuffle',song:'',playlist:[],order:'order',next:0};
const seen=new Set(Array.from({length:200},()=>M.pickDuelSong('gauntlet:x')));
assert.deepEqual([...seen].sort(),['p-open','ygo-a','ygo-b']);
// Locking: an unlocked song that becomes unavailable is skipped everywhere.
locked.add('p-open');settings.tcgMusic={mode:'default'};
assert.equal(M.pickDuelSong('gauntlet:y'),'ygo-b','a locked deck editor pick falls back to the dealt song');
console.log('PASS tcg duel music dec06: modes, deck editor song, locks, file paths');
