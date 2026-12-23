import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const directory=read('index.html').match(/src="\.\/(release-[\d.]+)\/main\.js"/)?.[1];
await import('../'+directory+'/release.js');
const R=globalThis.SULAN_RELEASE;
test('release metadata, complete offline asset list and changelog match',()=>{
 const html=read('index.html'),sw=read('sw.js'),manifest=JSON.parse(read('manifest.webmanifest'));
 assert.ok(html.includes('data-release="'+R.version+'"'));
 assert.ok(html.includes(R.directory+'/main.js'));assert.ok(html.includes(R.directory+'/styles.css'));
 assert.ok(sw.includes(R.directory+'/release.js'));assert.ok(read('CHANGELOG.md').includes('## ['+R.version+']'));
 assert.equal(manifest.name,'Sulan PPL');assert.equal(manifest.start_url,'./');
 assert.deepEqual([...R.assets].sort(),readdirSync(new URL('../'+R.directory,import.meta.url)).sort());
 for(const asset of R.assets){
   const data=read(R.directory+'/'+asset);
   for(const m of data.matchAll(/(?:from |import )['"]\.\/(.+?)['"]/g))assert.ok(R.assets.includes(m[1]),m[1]);
 }
});
test('service worker caches a complete release before installation and rejects mixed version',async()=>{
 const registrations=new Map(),assets=new Map();let deleted=false;
 const scope='https://example.test/Sulan-PPL/';
 const cache={
   async addAll(reqs){for(const req of reqs)assets.set(req.url,{text:async()=>read('index.html')})},
   async match(url){return assets.get(typeof url==='string'?url:url.url)}
 };
 const self={registration:{scope},SULAN_RELEASE:R,addEventListener:(name,fn)=>registrations.set(name,fn)};
 const sandbox={self,URL,Request,importScripts(){},caches:{open:async()=>cache,delete:async()=>{deleted=true}}};
 vm.runInNewContext(read('sw.js'),sandbox);
 async function install(){let promise;registrations.get('install')({waitUntil:p=>promise=p});return promise}
 await install();assert.ok(assets.has(scope+R.directory+'/storage.js'));assert.equal(assets.size,R.assets.length+4);
 cache.match=async()=>({text:async()=>'<html data-release="old">'});await assert.rejects(install(),/Release/);assert.equal(deleted,true);
});
test('changelog close button stays outside the scrolling content and opens at newest entry',()=>{
 const html=read('index.html'),css=read(R.directory+'/styles.css'),main=read(R.directory+'/main.js');
 assert.match(html,/<dialog id="changelog"[^>]*><header class="changelog-header">.*?<form method="dialog"><button class="changelog-close"[^>]*aria-label="Stäng ändringsloggen"[^>]*>×<\/button><\/form><\/header><div id="changelog-body">/s);
 assert.match(css,/#changelog\[open\]\{display:flex;flex-direction:column\}/);
 assert.match(css,/#changelog-body\{[^}]*overflow-y:auto/);
 assert.match(main,/\$\('changelog-body'\)\.scrollTop=0/);
});
test('mobile layout keeps all essential controls reachable and preserves changelog navigation',()=>{
 const html=read('index.html'),css=read(R.directory+'/styles.css'),main=read(R.directory+'/main.js'),workouts=read(R.directory+'/workouts.js');
 for(const id of ['app-version','open-history','open-backup','version-button','clock','duration','start','stop','backup-file','export-backup','keep-awake','day-names','restore-local']){
   assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 }
 assert.match(html,/<dialog id="backup-dialog"[^>]*>.*?id="version-button"/s);
 assert.match(main,/if\(\$\('backup-dialog'\)\.open\)\$\('backup-dialog'\)\.close\(\);\$\('changelog'\)\.showModal/);
 assert.match(workouts,/bar\.max=total;bar\.value=count/);
 assert.match(workouts,/l\.append\(number,weight,reps,c\)/);
 assert.match(css,/\.timer-dock\{position:fixed/);
 assert.match(css,/\.set-row\.done\{/);
 assert.match(css,/\.set-row\.plus \.set-reps\{/);
});
