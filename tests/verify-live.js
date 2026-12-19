// Run only after a successful GitHub Pages deployment.
import {readFile} from 'node:fs/promises';
const localHTML=await readFile(new URL('../index.html',import.meta.url),'utf8');
const directory=localHTML.match(/src="\.\/(release-[\d.]+)\/main\.js"/)?.[1];
if(!directory)throw Error('Release directory not found');
await import('../'+directory+'/release.js');
const R=globalThis.SULAN_RELEASE;
const base='https://delution.github.io/Sulan-PPL/';
const resources=['index.html','sw.js','manifest.webmanifest','icon-192.png?v=112','icon-512.png?v=112',...R.assets.map(a=>R.directory+'/'+a)];
let error;
for(let attempt=0;attempt<12;attempt++){
 try{
   for(const path of resources){
     const u=new URL(path,base);u.searchParams.set('verify',R.version+'-'+attempt);
     const response=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(15000)});
     if(!response.ok)throw Error(path+': HTTP '+response.status);
     if(path==='index.html'&&!(await response.text()).includes('data-release="'+R.version+'"'))throw Error('Published HTML is not the expected version yet');
     if(path==='sw.js'&&!(await response.text()).includes(R.directory+'/release.js'))throw Error('Wrong service worker release');
     if(path.endsWith('.js')&&!(response.headers.get('content-type')||'').includes('javascript'))throw Error('Invalid JavaScript content type: '+path);
   }
   console.log('Published release verified: '+R.version);process.exit(0);
 }catch(e){error=e;console.warn(e.message);await new Promise(r=>setTimeout(r,15000))}
}
throw error;
