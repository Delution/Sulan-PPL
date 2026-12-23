import test from 'node:test';
import assert from 'node:assert/strict';
import {emptySessions,previousSession,syncAssistSession,correctCompleted,resetAssistSlot} from '../release-1.4.1/sessions.js';
import {nextSet,setCount} from '../release-1.4.1/panels.js';
import {normalize} from '../release-1.4.1/state.js';
import {validateBackup} from '../release-1.4.1/validation.js';
const fresh=()=>normalize({tm:[100,100,120,55],done:{},day:0,duration:120,end:0});
function set(s,d,j,k,checked=true){
 s.done[d+'-'+(j+2)+'-'+k]=checked;syncAssistSession(s,d,j);
}
test('next set traverses both main lifts and all four assistance slots',()=>{
 const s=fresh();
 for(let j=0;j<6;j++)for(let k=0;k<setCount(0,j);k++){
   const key='0-'+j+'-'+k;assert.deepEqual(nextSet(s),{key,exercise:j});s.done[key]=true;
 }
 assert.equal(nextSet(s),null);
 s.done['0-0-2']=false;assert.equal(nextSet(s).key,'0-0-2');
 s.day=4;assert.equal(nextSet(s).key,'4-0-0');
});
test('previous workout is stable while editing, completing, correcting or changing slots',()=>{
 const s=fresh();s.extra[0][0]={name:'Latsdrag',weight:'55',reps:'12'};
 assert.equal(previousSession(s,0,0),null);
 for(let k=0;k<4;k++)set(s,0,0,k);
 assert.equal(s.assistLast.Latsdrag.weight,'55');assert.equal(previousSession(s,0,0),null);
 // Use same exercise later in the week at a different weight.
 s.extra[2][1]={name:'Latsdrag',weight:'60',reps:'10'};
 assert.equal(previousSession(s,2,1).weight,'55');
 for(let k=0;k<3;k++)set(s,2,1,k);
 assert.equal(s.assistLast.Latsdrag.weight,'55');
 s.extra[2][1].weight='62.5';correctCompleted(s,2,1);
 assert.equal(previousSession(s,2,1).weight,'55');
 set(s,2,1,3);assert.equal(s.assistLast.Latsdrag.weight,'62.5');
 assert.equal(previousSession(s,2,1).weight,'55');
 s.extra[2][1].reps='9';correctCompleted(s,2,1);assert.equal(s.assistLast.Latsdrag.reps,'9');
 set(s,2,1,3,false);assert.equal(s.assistLast.Latsdrag.weight,'55');
 set(s,2,1,3,true);assert.equal(s.assistLast.Latsdrag.weight,'62.5');
 // Earlier completed slot corrections should not overwrite the later record.
 s.extra[0][0].weight='50';correctCompleted(s,0,0);assert.equal(s.assistLast.Latsdrag.weight,'62.5');
 resetAssistSlot(s,2,1);s.extra[2][1].name='Bicepscurl';assert.equal(previousSession(s,2,1),null);
 assert.equal(s.assistLast.Latsdrag.weight,'62.5');
 s.done={};s.assistSessions=emptySessions();assert.equal(previousSession(s,0,0).weight,'62.5');
 assert.equal(Object.keys(s.assistLast).length,1);
});
test('new fields are preserved in JSON backup and old backup defaults remain compatible',()=>{
 const s=fresh();s.dayNames=['Push A','Ben','Pull','Push B','Pull B'];
 s.extra[0][0]={name:'__proto__',weight:'0',reps:'8'};
 for(let k=0;k<4;k++)set(s,0,0,k,true);
 const restored=validateBackup(JSON.parse(JSON.stringify({app:'Sulan PPL',format:1,data:s})));
 assert.deepEqual(restored.dayNames,s.dayNames);assert.equal(restored.assistLast.__proto__.weight,'0');
 assert.equal(restored.assistSessions[0][0].name,'__proto__');
 const old=JSON.parse(JSON.stringify(s));delete old.dayNames;delete old.assistLast;delete old.assistSessions;
 const legacy=validateBackup({app:'Sulan PPL',format:1,data:old});
 assert.deepEqual(legacy.dayNames,Array(5).fill(''));assert.equal(Object.keys(legacy.assistLast).length,0);
 assert.equal(legacy.done['0-2-3'],true);assert.equal(legacy.extra[0][0].reps,'8');
 const bad=structuredClone(s);bad.dayNames[0]='x'.repeat(25);
 assert.throws(()=>validateBackup({app:'Sulan PPL',format:1,data:bad}),/Passnamnen/);
});
