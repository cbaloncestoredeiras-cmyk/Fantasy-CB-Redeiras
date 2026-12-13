// Secondary, independently hosted read/write Fantasy interface.
// Supabase keeps the exact same auth, rosters, scores and permissions.
// This script changes only the built files in dist/; the Cloudflare build stays untouched.
import './build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const dist=resolve(import.meta.dirname,'../dist');
const prefix='/Fantasy-CB-Redeiras/';
const manifestPath=resolve(dist,'manifest.webmanifest');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
manifest.id=prefix;
manifest.start_url=prefix;
manifest.scope=prefix;
manifest.icons=(manifest.icons||[]).map(icon=>({...icon,src:prefix+(String(icon.src).startsWith('/')?String(icon.src).slice(1):String(icon.src))}));
writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');

// GitHub Pages serves this project at a sub-path, not at the web origin root.
// Keep SW disabled on the backup to avoid incorrect root-scope navigation and
// redirect intercepts. Public web, login and Fantasy remain fully functional.
const experiencePath=resolve(dist,'experience.js');
let experience=readFileSync(experiencePath,'utf8');
const registration="navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(e=>console.warn('PWA non dispoñible',e));";
if(!experience.includes(registration))throw Error('Service worker registration changed; review backup deployment first');
experience=experience.replace(registration,"// No offline SW in GitHub Pages backup; avoids stale cache and root-scope conflicts.");
writeFileSync(experiencePath,experience);

const pushPath=resolve(dist,'push.js');
let push=readFileSync(pushPath,'utf8');
const capability="return typeof navigator!=='undefined'&&'serviceWorker' in navigator&&";
if(!push.includes(capability))throw Error('Push feature detection changed; review backup deployment first');
push=push.replace(capability,"return false && typeof navigator!=='undefined'&&'serviceWorker' in navigator&&");
writeFileSync(pushPath,push);

// Serve the Supabase browser SDK locally from the backup host.
// Otherwise a Spanish ISP blocking a CDN could break both routes.
const sdkFile=resolve(dist,'supabase.min.js');
execFileSync('curl',[
 '--fail','--silent','--show-error','--location','--retry','2','--max-time','40',
 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js',
 '--output',sdkFile
],{stdio:'inherit'});
if(readFileSync(sdkFile).length<50000)throw Error('Downloaded Supabase bundle looks incomplete');
const indexPath=resolve(dist,'index.html');
let index=readFileSync(indexPath,'utf8');
const cdnTag='<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2" defer></script>';
if(!index.includes(cdnTag))throw Error('Supabase SDK script changed; review backup deployment');
index=index.replace(cdnTag,'<script src="supabase.min.js" defer></script>');
writeFileSync(indexPath,index);

// GitHub Pages doesn't need to process Jekyll assets.
writeFileSync(resolve(dist,'.nojekyll'),'');
console.log('Built independently hosted Fantasy backup for',prefix);
