// YDK files (deck-files.js, 2026-12-02): written and read back, comments and blank lines ignored, cards moved to the
// part they belong in when the caller says which cards are Extra Deck cards, empty files refused.
import assert from 'node:assert/strict';
const {toYdk,parseYdk}=await import('./web/deck-files.js');
const deck={main:[89631139,89631139,46986414],extra:[40737112],side:[5318639]};
const text=toYdk(deck,'Kaiba test');
assert.match(text,/^#created by Kaiba test\n#main\n89631139\n89631139\n46986414\n#extra\n40737112\n!side\n5318639\n$/);
assert.deepEqual(parseYdk(text),deck);
const messy='#created by EDOPro\r\n#main\r\n\r\n89631139 -- Blue-Eyes\r\n40737112\r\n# a note\r\n#extra\r\n!side\r\n';
assert.deepEqual(parseYdk(messy,c=>c===40737112),{main:[89631139],extra:[40737112],side:[]},'a Fusion listed in the Main Deck moves to the Extra Deck');
assert.throws(()=>parseYdk('#main\n#extra\n!side\n'),/no deck/);
console.log('PASS deck files: YDK round trip, messy files, Extra Deck sorting, empty files (4 checks)');
