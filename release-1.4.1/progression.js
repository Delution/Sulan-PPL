import {emptySessions} from './sessions.js';
import {days,roundWeight,setWeight,LIFTS,AMRAP_DAYS} from './program.js';
import {state,save,$,replaceState} from './state.js';
import {MAX_WEEKS,fmt,validWeight,validRep,cleanResult,e1rm,emptyFour} from './validation.js';
import {render,syncTMInputs} from './workouts.js';
import {tick} from './timer.js';
import {celebrate} from './motion.js';

function currentResult(i){
  const x=state.amrap[i],day=AMRAP_DAYS[i];
  return state.done[day+'-0-2']?cleanResult(x):null;
}
// Compare actual logged 1+ results to saved estimated 1RM records.
let recordState=null,shownRecords=[];
function maybeRecord(day,previousEstimate=0){
  const i=AMRAP_DAYS.indexOf(day);if(i<0)return false;
  if(recordState!==state){recordState=state;shownRecords=Array(4).fill(0)}
  const result=currentResult(i),estimate=e1rm(result);
  const previous=Math.max(e1rm(state.best[i]),...state.history.map(w=>e1rm(w.results[i])),shownRecords[i]||0,previousEstimate||0);
  if(!(estimate>previous))return false;
  shownRecords[i]=estimate;
  celebrate('record','Nytt uppskattat 1RM-rekord!',LIFTS[i]+' · '+fmt(estimate)+' kg');
  return true;
}
function setDoneForAMRAP(day,j,k,checked,w){
  if(j!==0||k!==2||!AMRAP_DAYS.includes(day))return;
  const i=AMRAP_DAYS.indexOf(day);
  if(checked&&!validWeight(state.amrap[i]?.weight)){
    const weight=Number(setWeight(w,day,j,state.tm).replace(',','.'));
    state.amrap[i]={weight:validWeight(weight)?weight:null,reps:state.amrap[i]?.reps??null};
  }
}
function addAMRAP(a,day,j,k,w,r){
  if(j!==0||k!==2||r!=='1+'||!AMRAP_DAYS.includes(day))return;
  const i=AMRAP_DAYS.indexOf(day);
  const fields=document.createElement('div');fields.className='amrap-fields';
  const actual=state.amrap[i];const key=day+'-0-2';
  for(const [prop,label,max,step] of [['weight','Utförd vikt (kg)',2000,'0.5'],['reps','Utförda reps',100,'1']]){
    const l=document.createElement('label');l.textContent=label;
    const input=document.createElement('input');input.type='number';input.inputMode=prop==='reps'?'numeric':'decimal';input.min=prop==='reps'?'0':'0.5';input.max=max;input.step=step;input.setAttribute('aria-label',LIFTS[i]+' '+label);
    input.value=actual?.[prop]??'';input.placeholder=prop==='weight'?setWeight(w,day,j,state.tm):'–';
    input.oninput=()=>{
      const v=input.valueAsNumber;if(input.value!==''&&!(prop==='weight'?validWeight(v):validRep(v)))return;
      const obj=state.amrap[i]??{weight:null,reps:null};
      obj[prop]=input.value===''?null:v;
      // Record the actual planned weight at the time reps are logged, even without editing weight.
      if(prop==='reps'&&validRep(v)&&!validWeight(obj.weight)){
        const n=Number(setWeight(w,day,j,state.tm).replace(',','.'));obj.weight=validWeight(n)?n:null;
        const wi=fields.querySelector('input');if(wi)wi.value=obj.weight??'';
      }
      state.amrap[i]=obj;save();
    };
    let previousEstimate=e1rm(currentResult(i))||0;
    input.onfocus=()=>{previousEstimate=e1rm(currentResult(i))||0};
    input.onchange=()=>{input.value=state.amrap[i]?.[prop]??'';maybeRecord(day,previousEstimate);previousEstimate=e1rm(currentResult(i))||0};
    l.append(input);fields.append(l);
  }
  const note=document.createElement('small');note.textContent='Logga faktiskt resultat för progression. Kryssa även i setet.';note.style.gridColumn='1 / -1';fields.append(note);a.append(fields);
  // A checkbox can capture the weight without rebuilding the exercise view.
  a.querySelector('input[aria-label="'+days[day][2][0]+' set 3"]').addEventListener('change',()=>{
    const wi=fields.querySelector('input');
    queueMicrotask(()=>{if(document.contains(wi))wi.value=state.amrap[i]?.weight??''});
  });
}
function recommend(i){
  const result=currentResult(i),day=AMRAP_DAYS[i];
  const complete=days[day][2][1].split(' ').every((_,k)=>state.done[day+'-0-'+k]);
  const planned=Number(setWeight(days[day][2][1].split(' ')[2].split(':')[0],day,0,state.tm).replace(',','.'));
  if(!result)return {next:state.tm[i],reason:'Inget loggat 1+-resultat.'};
  if(!complete)return {next:state.tm[i],reason:'Alla huvudset måste vara klara.'};
  if(!validWeight(state.tm[i])||result.weight<planned)return {next:state.tm[i],reason:'Utförd vikt lägre än nuvarande målvikt eller TM saknas.'};
  const add=result.reps>=6?5:result.reps>=2?2.5:0;
  const next=roundWeight(state.tm[i]+add);
  return {next:validWeight(next)&&add?next:state.tm[i],reason:result.reps<2?'Behåll nuvarande TM.':fmt(result.weight)+' kg × '+result.reps+' reps'};
}
function showWeek(){
  const target=$('week-options');target.replaceChildren();
  const completed=AMRAP_DAYS.map((_,i)=>currentResult(i));
  for(let i=0;i<4;i++){
    const {next,reason}=recommend(i);const l=document.createElement('label');l.className='week-choice';
    const info=document.createElement('span');const title=document.createElement('strong');title.textContent=LIFTS[i];const desc=document.createElement('small');
    desc.textContent=fmt(state.tm[i])+' → '+fmt(next)+' kg · '+reason;info.append(title,desc);
    const c=document.createElement('input');c.type='checkbox';c.checked=next>state.tm[i];c.disabled=!c.checked;c.dataset.lift=i;c.dataset.next=next;c.setAttribute('aria-label','Godkänn höjning för '+LIFTS[i]);l.append(info,c);target.append(l);
  }
  $('week-note').textContent=completed.filter(Boolean).length+' av 4 loggade 1+-resultat. Även en delvis genomförd vecka kan sparas.';
  $('finish-week').disabled=!Object.values(state.done).some(Boolean);
  $('week-dialog').showModal();
}
async function finishWeek(){
  const next=JSON.parse(JSON.stringify(state));const results=Array.from({length:4},(_,i)=>currentResult(i));
  if(!Object.values(state.done).some(Boolean))return;
  next.history.push({date:new Date().toISOString(),tm:[...state.tm],results});
  next.history=next.history.slice(-MAX_WEEKS);
  for(let i=0;i<4;i++){
    const result=results[i],old=next.best[i];
    if(e1rm(result)>0&&(!old||e1rm(result)>e1rm(old)))next.best[i]=result;
    const choice=$('week-options').querySelector('[data-lift="'+i+'"]');
    if(choice?.checked&&!choice.disabled)next.tm[i]=recommend(i).next;
    next.bestTM[i]=Math.max(next.bestTM[i]||0,next.tm[i]||0);
  }
  next.amrap=emptyFour();next.done={};next.assistSessions=emptySessions();next.end=0;next.day=0;
  if(!await replaceState(next,true))return;$('week-dialog').close();syncTMInputs();render();tick();
}
async function clearWeek(){
  if(!confirm('Nollställa set och aktuella 1+-resultat utan att spara veckan i historiken?'))return;
  const next={...state,done:{},amrap:emptyFour(),assistSessions:emptySessions(),end:0};
  if(await replaceState(next,true)){$('week-dialog').close();render();tick()}
}

export {maybeRecord,currentResult,setDoneForAMRAP,addAMRAP,recommend,showWeek,finishWeek,clearWeek};
