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
