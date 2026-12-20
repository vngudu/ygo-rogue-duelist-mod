// The release smoke test's plumbing (tools/smoke_release.mjs): a static file server for a web build, a headless Edge
// or Chrome already installed on this PC (nothing is downloaded), and the Chrome DevTools Protocol over Node's own
// WebSocket. Each run uses a new, empty browser profile in the temp folder, so no save of the player's is touched.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,statSync,createReadStream,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,extname,resolve,sep} from 'node:path';

const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json',
 '.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml',
 '.gif':'image/gif','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.woff2':'font/woff2','.ttf':'font/ttf',
 '.txt':'text/plain','.zip':'application/zip','.data':'application/octet-stream','.whl':'application/octet-stream','.tar':'application/x-tar'};

// Serves root on 127.0.0.1 (a free port); answers {port, close, misses}. misses lists the paths that answered 404.
export function serve(root){
 root=resolve(root);const misses=[];
 const server=createServer((req,res)=>{
  let path;try{path=decodeURIComponent(new URL(req.url,'http://x').pathname)}catch{res.writeHead(400);return res.end()}
  let file=resolve(join(root,path));
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);return res.end()}
  try{if(statSync(file).isDirectory())file=join(file,'index.html')}catch{}
  let size;try{size=statSync(file).size}catch{misses.push(path);res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':TYPES[extname(file).toLowerCase()]||'application/octet-stream','Content-Length':size,'Cache-Control':'no-cache'});
  createReadStream(file).pipe(res);
 });
 return new Promise(ok=>server.listen(0,'127.0.0.1',()=>ok({port:server.address().port,misses,close:()=>new Promise(done=>{server.closeAllConnections?.();server.close(()=>done())})})));
}

export function findBrowser(){
 const pf=process.env.ProgramFiles||'C:\\Program Files',pf86=process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)',local=process.env.LOCALAPPDATA||'';
 const list=[process.env.SMOKE_BROWSER,join(pf86,'Microsoft\\Edge\\Application\\msedge.exe'),join(pf,'Microsoft\\Edge\\Application\\msedge.exe'),
  join(pf,'Google\\Chrome\\Application\\chrome.exe'),join(pf86,'Google\\Chrome\\Application\\chrome.exe'),join(local,'Google\\Chrome\\Application\\chrome.exe'),
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/microsoft-edge'];
 return list.find(p=>p&&existsSync(p))||null;
}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// A headless browser on a fresh profile, portrait phone size. Answers {page, close}.
export async function launch({width=420,height=860,headless=true}={}){
 const exe=findBrowser();if(!exe)throw new Error('No Edge or Chrome found (set SMOKE_BROWSER to its path)');
 const profile=mkdtempSync(join(tmpdir(),'rd-smoke-'));
 const args=[`--user-data-dir=${profile}`,'--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--disable-extensions',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required',
  '--mute-audio',`--window-size=${width},${height}`,'about:blank'];
 if(headless)args.unshift('--headless=new');
 // Edge's launcher hands off to a child process and exits, so the DevTools port is read from the file the browser
 // writes into the profile (DevToolsActivePort), not from its output, and the browser is closed over DevTools.
 const proc=spawn(exe,args,{stdio:'ignore',detached:false});
 const portFile=join(profile,'DevToolsActivePort');let base=null;
 for(let i=0;i<300&&!base;i++){try{const [port]=readFileSync(portFile,'utf8').split(/\r?\n/);if(+port)base='http://127.0.0.1:'+port}catch{}if(!base)await sleep(100)}
 if(!base)throw new Error('The browser did not open its DevTools port');
 const version=await (await fetch(base+'/json/version')).json();
 let target=null;for(let i=0;i<50&&!target;i++){try{target=(await (await fetch(base+'/json/list')).json()).find(t=>t.type==='page')}catch{}if(!target)await sleep(100)}
 if(!target)throw new Error('The browser has no page');
 const page=await connect(target.webSocketDebuggerUrl);
 await page.send('Page.enable');await page.send('Runtime.enable');await page.send('Log.enable');
 await page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const close=async()=>{try{const b=await connect(version.webSocketDebuggerUrl);await Promise.race([b.send('Browser.close'),sleep(3000)]);b.ws.close()}catch{}try{page.ws.close()}catch{}try{proc.kill()}catch{}
  // Edge lets go of the profile's files a moment after it closes: delete with retries for up to 10 s.
  for(let i=0;i<20;i++){await sleep(500);try{rmSync(profile,{recursive:true,force:true});if(!existsSync(profile))break}catch{}}};
 return {page,close,profile,base};
}

// A DevTools connection: send(method, params), on(method, fn), eval(expression) (awaits promises, answers the value).
export async function connect(url){
 const ws=new WebSocket(url);await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=()=>fail(new Error('DevTools connection failed'))});
 let id=0;const wait=new Map(),listeners=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);
  if(m.id&&wait.has(m.id)){const {ok,fail}=wait.get(m.id);wait.delete(m.id);m.error?fail(new Error(m.error.message)):ok(m.result)}
  else if(m.method)for(const fn of listeners.get(m.method)||[])fn(m.params)};
 const send=(method,params={})=>new Promise((ok,fail)=>{const n=++id;wait.set(n,{ok,fail});ws.send(JSON.stringify({id:n,method,params}))});
 const on=(method,fn)=>{if(!listeners.has(method))listeners.set(method,[]);listeners.get(method).push(fn)};
 const evaluate=async(expression,{timeout=60000}={})=>{
  const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout,userGesture:true});
  if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text||'page error').split('\n')[0]);
  return r.result.value};
 return {ws,send,on,eval:evaluate};
}
