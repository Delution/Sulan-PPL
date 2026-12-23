import {catalog} from './catalog.js';
import {MAX_WEEKS,isObj,validWeight,validRep,e1rm,cleanRecord,cleanResult,validateBackup} from './validation.js';
import {TrainingStorage,KEY} from './storage.js';
import {emptySessions,checkedCount,syncAssistSession} from './sessions.js';

export const $=id=>document.getElementById(id);
const defaults=()=>({
  tm:[0,0,0,0],done:{},day:0,duration:120,end:0,
  extra:Array.from({length:5},()=>Array.from({length:4},()=>({name:'',weight:'',reps:''}))),
  bank:{},favorites:[],recent:[],custom:[],amrap:[null,null,null,null],history:[],
  bestTM:[0,0,0,0],best:[null,null,null,null],keepAwake:false,
  dayNames:Array(5).fill(''),assistLast:{},assistSessions:emptySessions()
});
export let state=defaults();
let storage,replacing=false,externalChange=false,lastSaved='',pending=Promise.resolve();
export const isReplacing=()=>replacing;
export function status(message){
  const el=$('storage-alert');el.textContent=message;el.hidden=!message;
}
// Only missing fields from older releases get defaults. Invalid persisted fields
// are rejected rather than silently discarding data and replacing the journal.
export function normalize(source){
  if(!isObj(source))throw Error('Ogiltiga träningsdata');
  if(!['tm','done','day','duration'].every(k=>Object.hasOwn(source,k)))throw Error('Träningsdata saknas');
  const s={...defaults(),...source};
  const out=validateBackup({app:'Sulan PPL',format:1,data:s});
  out.end=Number.isFinite(s.end)&&s.end>=0?s.end:0;
  if(s._sulanRev!==undefined)out._sulanRev=s._sulanRev;
  return out;
}
function initFeatures(){
  state.amrap=Array.from({length:4},(_,i)=>{
    const x=state.amrap?.[i];return isObj(x)?{weight:validWeight(x.weight)?x.weight:null,reps:validRep(x.reps)?x.reps:null}:null;
  });
  state.history=Array.isArray(state.history)?state.history.slice(-MAX_WEEKS).map(cleanRecord).filter(Boolean):[];
  state.bestTM=Array.from({length:4},(_,i)=>Math.max(validWeight(state.bestTM?.[i])?state.bestTM[i]:0,...state.history.map(w=>w.tm[i]),state.tm[i]||0));
  state.best=Array.from({length:4},(_,i)=>{
    const old=cleanResult(state.best?.[i]);
    return [old,...state.history.map(w=>w.results[i])].filter(x=>e1rm(x)>0).reduce((a,b)=>!a||e1rm(b)>e1rm(a)?b:a,null);
  });
  state.keepAwake=state.keepAwake===true;
}
function initialize(){
  for(const row of state.extra)for(const item of row)if(item.name){
    if(!catalog.some(e=>e.n===item.name)&&!state.custom.includes(item.name))state.custom.push(item.name);
    if(!Object.hasOwn(state.bank,item.name))Object.defineProperty(state.bank,item.name,{value:{weight:item.weight,reps:item.reps},writable:true,enumerable:true,configurable:true});
  }
  initFeatures();
  for(let d=0;d<5;d++)for(let j=0;j<4;j++){
    if(state.extra[d][j].name&&checkedCount(state,d,j)>0&&!state.assistSessions[d][j]){
      syncAssistSession(state,d,j);
      // A legacy slot has no reliably recorded previous result.
      if(state.assistSessions[d][j])state.assistSessions[d][j].previous=null;
    }
  }
}
export async function loadState(){
  let local,db;
  try{local=globalThis.localStorage}catch{}
  try{db=globalThis.indexedDB}catch{}
  storage=new TrainingStorage({local,db,normalize,notify:status});
  state=await storage.load()||defaults();
  initialize();
  lastSaved=JSON.stringify(state);
  // A concurrent tab must reload before it can overwrite a newer journal.
  window.addEventListener('storage',e=>{
    if(e.key===KEY&&e.newValue!==e.oldValue){
      externalChange=true;status('Träningsdata har ändrats i ett annat fönster. Öppna om appen innan du fortsätter.');
    }
  });
}
export function save(){
  if(!storage||replacing||externalChange||storage.locked)return false;
  const serialized=JSON.stringify(state);
  if(serialized===lastSaved)return true;
  lastSaved=serialized;
  pending=storage.commit(state).then(ok=>{if(!ok&&lastSaved===serialized)lastSaved='';return ok});
  return true;
}
export async function replaceState(next,checkpoint=true,explicit=false){
  if(replacing||externalChange||storage.locked&&!explicit)return false;
  replacing=true;
  document.body.inert=true;
  const buttons=['finish-week','clear-week','restore-local','backup-file'].map($);
  const old=buttons.map(b=>b.disabled);
  buttons.forEach(b=>b.disabled=true);
  try{
    await pending;
    const reserve=checkpoint?storage.checkpoint():null;
    const saved=await storage.commit(next,{reserve,explicit});
    if(!saved)return false;
    state=next;initialize();lastSaved=JSON.stringify(state);
    return true;
  }finally{replacing=false;document.body.inert=false;buttons.forEach((b,i)=>b.disabled=old[i]);}
}
export const recovery=()=>storage?.recovery();
export const flush=()=>storage?.flush()??Promise.resolve(true);
