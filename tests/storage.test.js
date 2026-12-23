import test from 'node:test';
import assert from 'node:assert/strict';
import {TrainingStorage,KEY,RESERVE,REV} from '../release-1.4.1/storage.js';
import {normalize} from '../release-1.4.1/state.js';
import {validateBackup} from '../release-1.4.1/validation.js';
const legacy=()=>({tm:[100,100,120,55],done:{'1-0-0':true},day:1,duration:90,end:Date.now()+90000,extra:Array.from({length:5},()=>Array.from({length:4},()=>({name:'',weight:'',reps:''}))),bank:{Latsdrag:{weight:'55',reps:'12'}},favorites:['Latsdrag'],recent:['Latsdrag'],custom:['Egen test']});
const local=initial=>{const values=new Map(Object.entries(initial));return {values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
// Minimal asynchronous IDB test double: requests finish before transaction completion.
function database(){
 const records=new Map();let fail=false;
 const db={close(){},objectStoreNames:{contains:()=>true},transaction(){
   if(fail)throw Error('offline');let outstanding=0,ended=false,staged=new Map(records);
   const tx={abort(){ended=true;tx.onabort?.()},objectStore(){return {
     get(key){const req={};outstanding++;queueMicrotask(()=>{if(ended)return;req.result=structuredClone(staged.get(key));req.onsuccess?.();outstanding--;complete()});return req},
     put(value,key){staged.set(key,structuredClone(value))}
   }}};
   function complete(){if(!outstanding&&!ended){ended=true;records.clear();for(const [k,v] of staged)records.set(k,v);tx.oncomplete?.()}}
   return tx;
 }};
 return {records,fail:()=>{fail=true},open(){const req={result:db};queueMicrotask(()=>req.onsuccess?.());return req}};
}
test('legacy migration preserves weights, checkboxes, timer, favourites, history and original checkpoint',async()=>{
 const original=legacy();original.extra[1][0]={name:'Latsdrag',weight:'55',reps:'12'};
 const ls=local({[KEY]:JSON.stringify(original)}),db=database();const store=new TrainingStorage({local:ls,db,normalize});
 const s=await store.load();assert.deepEqual(s.tm,original.tm);assert.equal(s.done['1-0-0'],true);assert.equal(s.end,original.end);assert.equal(s.extra[1][0].weight,'55');assert.deepEqual(s.favorites,['Latsdrag']);assert.equal(db.records.get('current').tm[0],100);assert.equal(db.records.get('reserve').tm[0],100);
 s.tm[0]=110;assert.equal(await store.commit(s),true);assert.equal(db.records.get('current').tm[0],110);
 const fresh=new TrainingStorage({local:ls,db,normalize});assert.equal((await fresh.load()).tm[0],110);
 assert.equal(fresh.recovery().tm[0],100);
});
test('destructive change keeps exactly one checkpoint and recovers it',async()=>{
 const ls=local({[KEY]:JSON.stringify(legacy())}),db=database(),store=new TrainingStorage({local:ls,db,normalize});
 let s=await store.load();s.tm[0]=125;await store.commit(s);let before=store.checkpoint();s.tm[0]=150;await store.commit(s,{reserve:before});
 assert.equal(store.recovery().tm[0],125);assert.equal(JSON.parse(ls.getItem(RESERVE)).tm[0],125);assert.equal(db.records.size,2);
 await store.commit(store.recovery(),{reserve:store.checkpoint(),explicit:true});assert.equal(store.checkpoint().tm[0],125);assert.equal(store.recovery().tm[0],150);
});
test('newest journal wins and IndexedDB rescues missing local journal',async()=>{
 const ls=local({[KEY]:JSON.stringify(legacy())}),db=database(),store=new TrainingStorage({local:ls,db,normalize});
 const s=await store.load();s.tm[0]=115;await store.commit(s);
 ls.values.delete(KEY);
 const recovered=new TrainingStorage({local:ls,db,normalize});assert.equal((await recovered.load()).tm[0],115);
 const j=JSON.parse(ls.getItem(KEY));j.tm[0]=120;j[REV]+=100;ls.setItem(KEY,JSON.stringify(j));
 const newest=new TrainingStorage({local:ls,db,normalize});assert.equal((await newest.load()).tm[0],120);
});
test('fallback if IndexedDB unavailable; corrupt journal cannot be silently overwritten',async()=>{
 const ls=local({[KEY]:JSON.stringify(legacy())});const store=new TrainingStorage({local:ls,normalize});
 const s=await store.load();s.tm[0]=105;assert.equal(await store.commit(s),true);assert.equal(JSON.parse(ls.getItem(KEY)).tm[0],105);
 const broken=local({[KEY]:'{broken'});const locked=new TrainingStorage({local:broken,normalize});
 assert.equal(await locked.load(),null);assert.equal(await locked.commit(s),false);assert.equal(broken.getItem(KEY),'{broken');
 assert.equal(await locked.commit(s,{explicit:true}),true);
});
test('IDB-only save survives localStorage error; double failure returns false',async()=>{
 const ls=local({[KEY]:JSON.stringify(legacy())}),db=database(),store=new TrainingStorage({local:ls,db,normalize});
 const s=await store.load();ls.setItem=()=>{throw Error('quota')};s.tm[0]=130;
 assert.equal(await store.commit(s),true);assert.equal(db.records.get('current').tm[0],130);
 db.fail();s.tm[0]=140;assert.equal(await store.commit(s),false);assert.equal(store.checkpoint().tm[0],130);
});
test('strict import validation and previous export name',()=>{
 const state=normalize(legacy()),payload={app:'Sulan 5/3/1',format:1,data:state};
 assert.equal(validateBackup(payload).tm[0],100);assert.equal(validateBackup(payload).end,0);
 for(const mutate of [s=>s.tm[0]=-1,s=>s.done['0-7-0']=true,s=>s.extra[0][0].weight='bad',s=>s.history=[{date:'bad'}]]){
   const data=structuredClone(state);mutate(data);assert.throws(()=>validateBackup({...payload,data}));
 }
});
