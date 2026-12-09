// Deck files and file saving shared by the mode deck editors (user, 2026-12-02: "save, import, export ydk"). YDK is the
// EDOPro / YGOPro deck format: "#main", "#extra" and "!side" sections of passcodes, one per line.
export function toYdk(deck,title='Rogue Duelist'){
 const lines=v=>(v||[]).map(c=>String(Number(c))).join('\n');
 return `#created by ${String(title).replace(/[\r\n]/g,' ')}\n#main\n${lines(deck.main)}\n#extra\n${lines(deck.extra)}\n!side\n${lines(deck.side)}\n`;
}
// {main, extra, side}: passcodes in their sections. isExtra(id) (optional) moves cards that belong to the other part, so
// an old list with Fusion Monsters in its Main Deck still loads correctly.
export function parseYdk(text,isExtra=null){
 const out={main:[],extra:[],side:[]};let part='main';
 for(const raw of String(text||'').split(/\r?\n/)){
  const line=raw.trim();if(!line)continue;
  if(/^#main/i.test(line)){part='main';continue}if(/^#extra/i.test(line)){part='extra';continue}if(/^!side/i.test(line)){part='side';continue}
  if(line.startsWith('#'))continue;
  const id=Number(line.split(/\s/)[0]);if(Number.isInteger(id)&&id>0)out[part].push(id);
 }
 if(!out.main.length&&!out.extra.length&&!out.side.length)throw Error('This file has no deck in it.');
 if(isExtra){const all=[...out.main,...out.extra];out.main=all.filter(c=>!isExtra(c));out.extra=all.filter(c=>isExtra(c))}
 return out;
}
// Saves a file: the Android save window (MainActivity.saveFile), else a browser download. Returns a status line.
export async function saveFile(blob,name,mime){
 if(globalThis.ShadowNative?.saveFile){
  const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('Could not prepare the file.'));r.readAsDataURL(blob)});
  if(!ShadowNative.saveFile(name,mime,data))throw Error('Could not open the save window. Finish any open save window and try again.');
  return 'Choose where to save the file in the Android window.';
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 return 'Download started.';
}
export function saveYdk(deck,name){
 const file=String(name||'deck').replace(/[^\w .()-]/g,'').trim().slice(0,60)||'deck';
 return saveFile(new Blob([toYdk(deck,name)],{type:'text/plain'}),file+'.ydk','text/plain');
}
// Lets the player pick a file; resolves with its text, or null when nothing was chosen.
export function pickText(accept='.ydk,.txt'){
 return new Promise(resolve=>{
  const input=document.createElement('input');input.type='file';input.accept=accept;input.style.display='none';
  input.onchange=async()=>{const f=input.files?.[0];input.remove();resolve(f?await f.text():null)};
  document.body.append(input);input.click();
 });
}
