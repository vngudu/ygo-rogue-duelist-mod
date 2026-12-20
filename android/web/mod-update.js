// This edition's own update check (user, 2026-12-11: "I would add an Update Button/Symbol in the Main Menu Corner.
// Clicking it would go to: Check Update? Will connect to Internet. X MB will be downloaded, please confirm. or No Update
// available"). The game stays offline: nothing connects until the player confirms the check, and nothing is downloaded
// until they confirm again. Releases are tagged v<base VERSION>-tcg-<edition version> (v0.2.56-tcg-1.0.4) with the
// Android APK ending in -Android.apk and the PC folder ending in -PC.zip (data/mod-edition.json "updates").

import {filesAsset} from './files-update.js';

// [base major, minor, patch, edition major, minor, patch]; an edition version missing counts as 0.0.0.
export function versionParts(v){
 const m=/^v?(\d+)\.(\d+)\.(\d+)(?:-tcg-(\d+)\.(\d+)\.(\d+))?$/.exec(String(v||'').trim());
 return m?m.slice(1).map(x=>Number(x||0)):null;
}
export function isNewer(remote,local){
 const a=versionParts(remote),b=versionParts(local);if(!a||!b)return false;
 for(let i=0;i<6;i++)if(a[i]!==b[i])return a[i]>b[i];
 return false;
}
// "1.0.5 (base game 0.2.57)" for a release tag.
export function versionLabel(tag){const p=versionParts(tag);return p?`${p.slice(3).join('.')} (base game ${p.slice(0,3).join('.')})`:String(tag||'')}
export const releaseAsset=(release,android)=>(release?.assets||[]).find(a=>String(a.name||'').endsWith(android?'-Android.apk':'-PC.zip'))||null;
export function sizeText(bytes){const n=Number(bytes)||0;return n>=1e9?`${(n/1073741824).toFixed(1)} GB`:n>=1e6?`${Math.round(n/1048576)} MB`:`${Math.max(1,Math.round(n/1024))} KB`}

// The latest release of repo ("owner/name") from GitHub's API: {tag, page, asset} or an Error with a message to show.
export async function latestRelease(repo,{android=false,fetcher=fetch}={}){
 let r;
 try{r=await fetcher(`https://api.github.com/repos/${repo}/releases/latest`,{cache:'no-store',headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)})}
 catch{throw Error('Could not reach GitHub. Check your internet connection and try again.')}
 if(r.status===403||r.status===429)throw Error('GitHub allows only a few checks an hour from one network. Please try again later.');
 if(r.status===404)throw Error('No release has been published yet.');
 if(!r.ok)throw Error('Could not check for updates. Please try again later.');
 const release=await r.json();
 if(release.draft||release.prerelease||!versionParts(release.tag_name))throw Error('No release has been published yet.');
 return {tag:release.tag_name,page:release.html_url||`https://github.com/${repo}/releases/latest`,asset:releaseAsset(release,android),files:filesAsset(release,android)};
}
