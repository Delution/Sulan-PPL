import {emptySessions} from './sessions.js';
const MAX_WEEKS=104;
const fmt=n=>Number.isFinite(n)?Number(n.toFixed(1)).toLocaleString('sv-SE',{maximumFractionDigits:1}):'–';
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const validWeight=x=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=2000;
const validRep=x=>Number.isInteger(x)&&x>=0&&x<=100;
const validResult=x=>isObj(x)&&validWeight(x.weight)&&validRep(x.reps);
const emptyFour=()=>[null,null,null,null];
const e1rm=x=>!validResult(x)||x.reps<1?null:Math.round((x.reps===1?x.weight:x.weight*(1+x.reps/30))*10)/10;
const cleanResult=x=>validResult(x)?{weight:x.weight,reps:x.reps}:null;
function cleanRecord(x){
  if(!isObj(x)||typeof x.date!=='string'||!Number.isFinite(Date.parse(x.date))||!Array.isArray(x.tm)||x.tm.length!==4||!x.tm.every(n=>n===0||validWeight(n))||!Array.isArray(x.results)||x.results.length!==4)return null;
  return {date:x.date,tm:[...x.tm],results:x.results.map(cleanResult)};
}

function validateBackup(data){
  if(!isObj(data)||!['Sulan PPL','Sulan 5/3/1'].includes(data.app)||data.format!==1||!isObj(data.data))throw Error('Filen är inte en kompatibel Sulan-säkerhetskopia.');
  const s=data.data;
  if(!Array.isArray(s.tm)||s.tm.length!==4||!s.tm.every(n=>n===0||validWeight(n))||!isObj(s.done)||!Number.isInteger(s.day)||s.day<0||s.day>4||![60,90,120,180].includes(s.duration))throw Error('Träningsdata i filen är ogiltiga.');
  const str=(v,max)=>typeof v==='string'&&v.length<=max;
  const valueOK=v=>str(v,24)&&(v===''||(Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=9999))||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=9999;
  const extraOK=x=>isObj(x)&&str(x.name,80)&&valueOK(x.weight)&&valueOK(x.reps);
  if(!Array.isArray(s.extra)||s.extra.length!==5||!s.extra.every(a=>Array.isArray(a)&&a.length===4&&a.every(extraOK)))throw Error('Assistansövningarna är ogiltiga.');
  const bank=Object.create(null);
  if(!isObj(s.bank))throw Error('Övningsbanken är ogiltig.');
  for(const [k,x] of Object.entries(s.bank)){if(!str(k,80)||!isObj(x)||!valueOK(x.weight)||!valueOK(x.reps))throw Error('Övningsbanken är ogiltig.');bank[k]={weight:x.weight,reps:x.reps}}
  const list=k=>{if(!Array.isArray(s[k])||!s[k].every(x=>str(x,80)))throw Error('Övningslistan är ogiltig.');return [...new Set(s[k])]};
  const done={};for(const [key,v] of Object.entries(s.done)){const [d,j,k]=key.split('-').map(Number);if(!/^[0-4]-[0-5]-[0-8]$/.test(key)||typeof v!=='boolean'||(j>=2&&k>=4)||(j===1&&k>=8))throw Error('Ogiltiga setmarkeringar.');if(v)done[key]=true}
  if(!Array.isArray(s.history)||s.history.length>MAX_WEEKS||!s.history.every(x=>cleanRecord(x)&&x.results.every(r=>r===null||validResult(r))))throw Error('Historiken är ogiltig.');
  if(!Array.isArray(s.amrap)||s.amrap.length!==4||!s.amrap.every(x=>x===null||isObj(x)&&(x.weight===null||validWeight(x.weight))&&(x.reps===null||validRep(x.reps))))throw Error('1+-resultaten är ogiltiga.');
  if(!Array.isArray(s.best)||s.best.length!==4||!s.best.every(x=>x===null||validResult(x))||!Array.isArray(s.bestTM)||s.bestTM.length!==4||!s.bestTM.every(n=>n===0||validWeight(n)))throw Error('Rekorden är ogiltiga.');
  // Optional fields allow all format-1 backups from 1.2.0 and older.
  const dayNames=s.dayNames===undefined?Array(5).fill(''):s.dayNames;
  if(!Array.isArray(dayNames)||dayNames.length!==5||!dayNames.every(x=>str(x,24)))throw Error('Passnamnen är ogiltiga.');
  const validSessionRecord=x=>isObj(x)&&valueOK(x.weight)&&valueOK(x.reps)&&str(x.id,100)&&x.id.length>0;
  const copySessionRecord=x=>({weight:x.weight,reps:x.reps,id:x.id});
  const assistLast=Object.create(null),rawLast=s.assistLast===undefined?{}:s.assistLast;
  if(!isObj(rawLast))throw Error('Föregående pass är ogiltiga.');
  for(const [name,record] of Object.entries(rawLast)){
    if(!str(name,80)||!name||!validSessionRecord(record))throw Error('Föregående pass är ogiltiga.');
    assistLast[name]=copySessionRecord(record);
  }
  const slots=s.assistSessions===undefined?emptySessions():s.assistSessions;
  if(!Array.isArray(slots)||slots.length!==5||!slots.every(a=>Array.isArray(a)&&a.length===4))throw Error('Assistanspass är ogiltiga.');
  const assistSessions=slots.map((row,d)=>row.map((x,j)=>{
    if(x===null)return null;
    if(!isObj(x)||!str(x.name,80)||!x.name||x.name!==s.extra[d][j].name||!str(x.id,100)||!x.id.length||!(x.previous===null||validSessionRecord(x.previous)))throw Error('Assistanspass är ogiltiga.');
    return {name:x.name,id:x.id,previous:x.previous===null?null:copySessionRecord(x.previous)};
  }));
  return {tm:[...s.tm],done,day:s.day,duration:s.duration,end:0,extra:s.extra.map(a=>a.map(x=>({name:x.name,weight:x.weight,reps:x.reps}))),bank,custom:list('custom'),favorites:list('favorites'),recent:list('recent').slice(0,12),history:s.history.map(cleanRecord),amrap:s.amrap.map(x=>x===null?null:{weight:x.weight,reps:x.reps}),best:s.best.map(cleanResult),bestTM:[...s.bestTM],keepAwake:s.keepAwake===true,dayNames:dayNames.map(x=>x.trim()),assistLast,assistSessions};
}

export {MAX_WEEKS,fmt,isObj,validWeight,validRep,validResult,emptyFour,e1rm,cleanResult,cleanRecord,validateBackup};
