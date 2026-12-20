// Differential updates (tools/update_files.py, user 2026-12-20: "I would prefer to only Download differences Files in
// both Android and PC and update through those" ... "make IT Auto restart in PC"). A release uploads, next to its APK
// and zip, a file list (<name>-Android-files.json.gz, <name>-PC-files.json.gz). The app (FileUpdate.java) or the PC's
// local server (server.ps1 / server.py) compares it with the installed list, fetches only the changed files from the
// release's APK or zip, checks them and switches over; the PC server then starts again by itself and the game reloads.
// Builds without it (1.0.9 and older, a Docker server, a browser on another address) keep the full download.

export const filesAsset=(release,android)=>(release?.assets||[]).find(a=>String(a.name||'').endsWith(android?'-Android-files.json.gz':'-PC-files.json.gz'))||null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const EXPECT='rogue-files-update-expect';

function pcUpdater(){
 const call=async(path,body)=>{
  const r=await fetch('/__update/'+path,{method:body?'POST':'GET',headers:{'X-Rogue-Update':'1',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'The update could not be prepared.');return j;
 };
 return {
  async available(){try{const i=await call('info');return !!(i.ok&&i.writable)}catch{return false}},
  plan:(list,archive)=>call('plan',{list,archive}),
  start:()=>call('start',{}),
  // While the server swaps the files in and starts again, it does not answer: that counts as restarting.
  async status(){try{return await call('status')}catch{return {state:'restarting'}}},
  // The new server answers with a fresh state; then the page loads the new files.
  async restart(){
   await sleep(1200);
   for(let i=0;i<240;i++){try{const s=await call('status');if(s.state!=='restarting')break}catch{}await sleep(500)}
   await switchWorker();
   location.reload();
  },
 };
}

// The PC build's offline worker (pwa-sw.js) keeps serving the version it cached until it is replaced, and it never
// replaces itself while the game is open. After the files are swapped in it is told to fetch the new sw.js, store the
// changed files (only those: its cache is by content) and take over, as its own "Restart to update" does.
async function switchWorker(){
 const reg=await navigator.serviceWorker?.getRegistration?.('./').catch(()=>null);
 if(!reg?.active)return;
 try{await reg.update()}catch{return}
 const worker=reg.installing||reg.waiting;if(!worker)return;
 if(worker.state!=='installed'&&worker.state!=='activated'){
  const ok=await new Promise(done=>{const t=setTimeout(()=>done(false),600000);worker.addEventListener('statechange',()=>{if(worker.state==='installed'||worker.state==='activated'){clearTimeout(t);done(true)}if(worker.state==='redundant'){clearTimeout(t);done(false)}})});
  if(!ok)return;
 }
 if(!reg.waiting)return;
 const switched=new Promise(done=>{navigator.serviceWorker.addEventListener('controllerchange',()=>done(true),{once:true});
  navigator.serviceWorker.addEventListener('message',({data})=>{if(data?.type==='UPDATE_BLOCKED')done(false)});setTimeout(()=>done(false),15000)});
 reg.waiting.postMessage({type:'SKIP_WAITING'});
 if(!await switched)throw Object.assign(Error('The update is installed. Close all other game windows and start the game again to finish it.'),{installed:true});
}

function androidUpdater(native){
 const read=()=>{try{return JSON.parse(native.filesUpdateStatus())}catch{return {state:'error'}}};
 return {
  async available(){try{return !!native.filesUpdateAvailable()}catch{return false}},
  async plan(list,archive){
   native.filesUpdatePlan(list,archive);
   for(;;){
    await sleep(300);const s=read();
    if(s.state==='planned')return {version:s.version,files:s.files,removed:s.removed,bytes:s.total};
    if(s.state==='native'){const e=Error('This update changes the app itself, so the full APK is needed.');e.native=true;throw e}
    if(s.state==='error')throw Error(s.error||'The update could not be prepared.');
   }
  },
  async start(){native.filesUpdateStart()},
  async status(){const s=read();return s.state==='ready'?{...s,state:'restarting'}:s},
  async restart(){native.filesUpdateRestart()},
 };
}

// The updater for this game, or null where only the full download works.
export function filesUpdater(){
 const native=window.ShadowNative;
 if(native)return native.filesUpdateStatus?androidUpdater(native):null;
 if(location.protocol!=='http:'||!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))return null;
 return pcUpdater();
}

// Downloads the planned files, reporting progress(done,total), then restarts into them. Throws on failure.
export async function runFilesUpdate(updater,version,progress=()=>{}){
 await updater.start();
 for(;;){
  await sleep(500);const s=await updater.status();
  if(s.state==='error')throw Error(s.error||'The update could not be downloaded. Please try again.');
  if(s.state==='restarting')break;
  progress(Number(s.done)||0,Number(s.total)||0);
 }
 try{localStorage.setItem(EXPECT,version)}catch{}
 progress(-1,0);
 await updater.restart();
}

// After the restart: whether the update this page asked for is in (true), did not take (false), or none was asked (null).
export function filesUpdateResult(installed){
 let want=null;try{want=localStorage.getItem(EXPECT);localStorage.removeItem(EXPECT)}catch{}
 if(!want)return null;
 return String(want).replace(/^v/,'')===String(installed).replace(/^v/,'');
}
