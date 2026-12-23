import test from 'node:test';
import assert from 'node:assert/strict';
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attributes={};this.classes=new Set();this.classList={toggle:(name,on)=>{if(on)this.classes.add(name);else this.classes.delete(name)},contains:name=>this.classes.has(name)};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.validity={valid:true};this._text='';}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 add(n){this.append(n)}
 set innerHTML(v){this.children=[];this._text=v}
 get innerHTML(){return this._text}
 set textContent(v){this.children=[];this._text=v}
 get textContent(){return this._text+this.children.map(c=>typeof c==='object'?c.textContent:c).join('')}
 get inert(){return !!this._inert} set inert(v){this._inert=v}
 setAttribute(k,v){this.attributes[k]=v}
 removeAttribute(k){delete this.attributes[k]}
 addEventListener(){}
 showModal(){this.open=true}
 close(){this.open=false}
 remove(){}
 click(){}
 get valueAsNumber(){return this.value===''?NaN:Number(this.value)}
 querySelectorAll(q){const all=this.children.flatMap(x=>x instanceof El?[x,...x.querySelectorAll('*')]:[]);if(q==='*')return all;if(q==='input')return all.filter(x=>x.tag==='input');if(q==='[data-exercise]')return all.filter(x=>x.dataset.exercise!==undefined);if(q==='[data-set-key]')return all.filter(x=>x.dataset.setKey!==undefined);if(q==='details.extra')return all.filter(x=>x.tag==='details'&&x.className?.split(' ').includes('extra'));return []}
 querySelector(q){let a=this.querySelectorAll('*');if(q==='input')return a.find(x=>x.tag==='input');let m=q.match(/\[aria-label="(.*)"\]/);if(m)return a.find(x=>x.attributes['aria-label']===m[1]);m=q.match(/\[data-lift="(.*)"\]/);if(m)return a.find(x=>String(x.dataset.lift)===m[1]);return null}
}
const legacy={tm:[100,100,120,55],done:{'0-0-0':true},day:1,duration:90,end:0,extra:Array.from({length:5},()=>Array.from({length:4},()=>({name:'',weight:'',reps:''}))),bank:{Latsdrag:{weight:'55',reps:'12'}},favorites:['Latsdrag'],recent:['Latsdrag'],custom:['Egen test']};
legacy.extra[1][0]={name:'Latsdrag',weight:'55',reps:'12'};
const ids=new Map(),storage=new Map([['nsuns-v1',JSON.stringify(legacy)]]);function id(k){if(!ids.has(k))ids.set(k,new El());return ids.get(k)}
globalThis.document={getElementById:id,createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),createTextNode:t=>t,body:new El(),addEventListener(){},hidden:false,contains:()=>true};

globalThis.window={addEventListener(){}};
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
globalThis.confirm=()=>true;globalThis.alert=()=>{};
globalThis.Option=class extends El{constructor(t,v){super('option');this.textContent=t;this.value=v}};
const stateModule=await import('../release-1.4.3/state.js');
const {maybeRecord,setDoneForAMRAP,recommend,showWeek,finishWeek,clearWeek}=await import('../release-1.4.3/progression.js');
const {showHistory}=await import('../release-1.4.3/statistics.js');
const {setWeight,days,baseTM}=await import('../release-1.4.3/program.js');
const {e1rm}=await import('../release-1.4.3/validation.js');
const {mountTM,render}=await import('../release-1.4.3/workouts.js');
const {remember}=await import('../release-1.4.3/exercises.js');
const {mountSettings}=await import('../release-1.4.3/settings.js');
const {nextSet}=await import('../release-1.4.3/panels.js');
test('all original prescribed weights remain unchanged with the original TM',()=>{
 for(let d=0;d<days.length;d++)for(let j=0;j<2;j++)for(const item of days[d][j+2][1].split(' ')){
   const w=item.split(':')[0];assert.equal(setWeight(w,d,j,baseTM),w.replace('.',','));
 }
 assert.equal(setWeight('92.5',1,0,[100,100,120,55]),'95');
 assert.equal(setWeight('92.5',1,0,[120,100,120,55]),'115');
});
test('mobile training flow: load, render, exercise memory, progression, history, reset and recovery',async()=>{
 await stateModule.loadState();mountTM();render();
 let s=stateModule.state;
 assert.equal(s.tm[0],100);assert.equal(s.done['0-0-0'],true);assert.equal(s.extra[1][0].weight,'55');assert.equal(s.bank.Latsdrag.reps,'12');
 assert.match(id('work').textContent,/Tisdag/);
 const work=id('work'),panels=()=>work.querySelectorAll('[data-exercise]'),sets=()=>work.querySelectorAll('[data-set-key]');
 let first=sets()[0];assert.equal(first.dataset.setKey,'1-0-0');assert.ok(first.classList.contains('next-set'));assert.equal(id('session-progress').max,33);assert.equal(id('session-progress').value,0);assert.equal(first.children.length,4);assert.equal(panels()[0].open,true);
 first.querySelector('input').checked=true;first.querySelector('input').onchange();
 assert.equal(id('session-progress').value,1);assert.equal(id('session-progress-fill').style.width,(100/33)+'%');assert.ok(Number(id('timer-arc').attributes['stroke-dashoffset'])<1);assert.ok(!first.classList.contains('next-set'));assert.ok(sets()[1].classList.contains('next-set'));
 for(let k=1;k<9;k++){const cb=sets()[k].querySelector('input');cb.checked=true;cb.onchange()}
 assert.equal(id('session-progress').value,9);assert.equal(panels()[0].open,false);assert.equal(panels()[0].classList.contains('exercise-complete'),true);
 assert.equal(nextSet(s).key,'1-1-0');
 panels()[0].open=true;render();assert.equal(panels()[0].open,true);
 // Day labels are independent of fixed program and are stored as plain text.
 mountSettings();id('day-names').querySelectorAll('input')[1].value='Ben A';await id('save-day-names').onclick();
 assert.equal(s.dayNames[1],'Ben A');assert.match(work.textContent,/Ben A/);assert.equal(id('nav').children[1].textContent,'Ben A');
 id('day-names').querySelectorAll('input')[1].value='';await id('save-day-names').onclick();assert.match(work.textContent,/Tisdag/);

 remember({name:'Latsdrag',weight:'60',reps:'10'});stateModule.save();assert.equal(s.bank.Latsdrag.weight,'60');
 for(let k=0;k<9;k++)s.done['1-0-'+k]=true;
 setDoneForAMRAP(1,0,2,true,'92.5');s.amrap[0].reps=6;stateModule.save();
 assert.equal(s.amrap[0].weight,95);assert.equal(recommend(0).next,105);assert.equal(maybeRecord(1),true);assert.match(id('training-toast').textContent,/Nytt uppskattat 1RM-rekord/);assert.equal(maybeRecord(1),false);
 s.amrap[0].reps=3;assert.equal(recommend(0).next,102.5);assert.equal(maybeRecord(1),false);
 s.amrap[0].reps=1;assert.equal(recommend(0).next,100);
 s.amrap[0].reps=6;s.done['1-0-8']=false;assert.equal(recommend(0).next,100);
 s.done['1-0-8']=true;s.amrap[0].weight=90;assert.equal(recommend(0).next,100);
 s.amrap[0].weight=95;stateModule.save();showWeek();await finishWeek();
 s=stateModule.state;assert.equal(s.tm[0],105);assert.equal(s.history[0].tm[0],100);assert.equal(s.history[0].results[0].reps,6);assert.deepEqual(s.done,{});assert.equal(s.best[0].weight,95);assert.equal(s.duration,90);assert.equal(s.bank.Latsdrag.weight,'60');assert.equal(e1rm(s.best[0]),114);
 id('history-lift').value='0';showHistory();assert.match(id('best-1rm').textContent,/114/);
 s.history=Array.from({length:104},(_,i)=>({date:new Date(2024,0,i+1).toISOString(),tm:[100,100,120,55],results:[{weight:95,reps:6},null,null,null]}));
 s.done={'0-0-0':true};stateModule.save();showWeek();await finishWeek();s=stateModule.state;assert.equal(s.history.length,104);assert.equal(s.best[0].weight,95);
 showHistory();assert.ok(id('history-chart').children.length>0);
 s.done={'1-0-2':true};s.amrap[0]={weight:100,reps:3};stateModule.save();await clearWeek();s=stateModule.state;assert.equal(s.history.length,104);assert.deepEqual(s.done,{});assert.deepEqual(s.amrap,[null,null,null,null]);
 assert.equal(stateModule.recovery().done['1-0-2'],true);
 const stored=JSON.parse(storage.get('nsuns-v1'));assert.equal(stored.history.length,104);assert.equal(stored.tm[0],105);
});
