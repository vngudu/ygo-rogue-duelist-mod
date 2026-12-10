// Where the learning logs live between sessions (2026-12-02). learning_log.py writes saves/learning/*.json inside
// Pyodide's file system; the game's save (persist() in mobile.js) keeps only the top-level save files in one blob of a
// few MB (localStorage on the web, one file on Android), which duel logs would soon outgrow. So the learning folder
// has its own IndexedDB store, in the browser and in the Android WebView alike: restored into the file system before
// the game starts, and after each save only the files that changed are written back.
const DB='rogue-learning',STORE='files',DIR='/game/saves/learning';
let db=null,known=new Map();
function open(){
 if(db)return db;
 return db=new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined')return reject(Error('No IndexedDB'));
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
const tx=async(mode,fn)=>{const d=await open();return new Promise((resolve,reject)=>{const t=d.transaction(STORE,mode),s=t.objectStore(STORE),out=fn(s);t.oncomplete=()=>resolve(out?.result??out);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})};
const valid=name=>/^[\w.-]+\.json$/.test(name);
// Python runs in a worker since 0.2.56 (python-host.js), so the files are reached through py.run, not py.FS.
const PY_WRITE=`import json,os
os.makedirs(${JSON.stringify(DIR)},exist_ok=True)
for _n,_t in json.loads(_learning_files).items():
    with open(os.path.join(${JSON.stringify(DIR)},_n),'w',encoding='utf-8') as _f:_f.write(_t)`;
const PY_READ=`import json,os,re
_d=${JSON.stringify(DIR)}
json.dumps({n:open(os.path.join(_d,n),encoding='utf-8').read() for n in (os.listdir(_d) if os.path.isdir(_d) else []) if re.fullmatch(r'[A-Za-z0-9_.-]+[.]json',n)})`;
// Before Python reads anything: copies the stored files into the file system.
export async function restoreLearning(py){
 try{
  const entries=await tx('readonly',s=>{const keys=s.getAllKeys(),vals=s.getAll();return {get result(){return keys.result.map((k,i)=>[k,vals.result[i]])}}});
  const files={};for(const [name,text] of entries||[])if(valid(name)&&typeof text==='string'){files[name]=text;known.set(name,text.length+':'+hash(text))}
  await py.run(PY_WRITE,{_learning_files:JSON.stringify(files)});
 }catch(e){console.warn('Learning logs could not be restored:',e?.message||e)}
}
function hash(t){let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return (h>>>0).toString(36)}
// After a save: writes the files that changed since the last time (usually index.json and one chunk).
let busy=null;
export function syncLearning(py){
 busy=(busy||Promise.resolve()).then(async()=>{
  let files={};try{files=JSON.parse(await py.run(PY_READ))}catch{return}
  const changed=[];
  for(const [name,text] of Object.entries(files)){if(!valid(name))continue;const sig=text.length+':'+hash(text);if(known.get(name)!==sig)changed.push([name,text,sig])}
  if(!changed.length)return;
  try{await tx('readwrite',s=>{for(const [name,text] of changed)s.put(text,name)});for(const [name,,sig] of changed)known.set(name,sig)}
  catch(e){console.warn('Learning logs could not be saved:',e?.message||e)}
 }).catch(()=>{});
 return busy;
}
