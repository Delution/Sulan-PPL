import {days,setWeight,LIFTS} from './program.js';
import {state,save,$} from './state.js';
import {validWeight} from './validation.js';
import {renderExtra} from './exercises.js';
import {setDoneForAMRAP,addAMRAP,maybeRecord} from './progression.js';
import {start} from './timer.js';
import {setCount,doneCount,createPanel,markNext} from './panels.js';
import {animate,completedSet,rollWeight,moveNext,clearNextMotion,celebrate} from './motion.js';

let renderedDay=-1,renderedState=null;
let sessionWasComplete=false;
function progress(userAction=false){
  let count=0,total=0;
  for(let j=0;j<6;j++){count+=doneCount(state,state.day,j);total+=setCount(state.day,j)}
  $('progress').textContent=count+' / '+total+' set';
  const bar=$('session-progress');bar.max=total;bar.value=count;
  const fill=$('session-progress-fill');fill.style.width=(total?100*count/total:0)+'%';
  const work=$('work'),before=[...work.querySelectorAll('[data-set-key]')].find(l=>l.classList.contains('next-set'));
  markNext(work,state);
  if(userAction){const after=[...work.querySelectorAll('[data-set-key]')].find(l=>l.classList.contains('next-set'));moveNext(work,before,after);if(count===total&&!sessionWasComplete)celebrate('complete','Passet klart!','Alla '+total+' set genomförda.')}
  sessionWasComplete=count===total;
}
function render(animateWeights=false){
  const day=state.day;
  const work=$('work'),openPanels=new Map(),oldWeights=new Map();
  const oldDay=renderedDay,dayChanged=oldDay>=0&&oldDay!==day&&renderedState===state;
  clearNextMotion();
  if(animateWeights&&renderedDay===day&&renderedState===state){for(const label of work.querySelectorAll('[data-set-key]')){const weight=label.querySelector('.set-weight');if(weight)oldWeights.set(label.dataset.setKey,weight.querySelector('.weight-new')?.textContent??weight.textContent)}}
  if(renderedDay===day&&renderedState===state){
    for(const panel of work.querySelectorAll('[data-exercise]'))openPanels.set(Number(panel.dataset.exercise),panel.open);
  }
  renderedDay=day;renderedState=state;
  $('nav').replaceChildren();
  days.forEach((d,i)=>{
    const b=document.createElement('button'),name=state.dayNames[i]||d[0];
    b.textContent=name===d[0]?d[0].slice(0,3):name;
    b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(i===day));
    b.className=i===day?'active':'';
    b.onclick=()=>{state.day=i;save();render()};
    $('nav').append(b);
  });
  const d=days[day];
  work.replaceChildren();
  const overview=document.createElement('div');overview.className='session-overview';
  const heading=document.createElement('h2');heading.textContent=state.dayNames[day]||d[0];
  const counter=document.createElement('small');counter.id='progress';
  const row=document.createElement('div');row.className='session-heading';row.append(heading,counter);
  const focus=document.createElement('small');focus.className='session-focus';focus.textContent='Assistans: '+d[1];
  const bar=document.createElement('progress');bar.id='session-progress';bar.setAttribute('aria-label','Genomförda set i dagens pass');
  const track=document.createElement('div');track.className='session-progress-track';track.setAttribute('aria-hidden','true');
  const fill=document.createElement('div');fill.id='session-progress-fill';track.append(fill);
  overview.append(row,focus,bar,track);work.append(overview);
  d.slice(2).forEach(([name,sets],j)=>{
    const a=document.createElement('article');a.className='lift-card';
    const {panel,setProgress}=createPanel(j,name,setCount(day,j),doneCount(state,day,j),openPanels.get(j));
    const columns=document.createElement('div');columns.className='set-columns';columns.setAttribute('aria-hidden','true');
    for(const text of ['Set','Vikt','Reps','Klar']){const el=document.createElement('span');el.textContent=text;columns.append(el)}
    panel.append(columns);
    sets.split(' ').forEach((s,k)=>{
      const [w,r]=s.split(':'),key=[day,j,k].join('-');
      const l=document.createElement('label');
      l.dataset.setKey=key;
      l.className='set-row '+(state.done[key]?'done ':'')+(r.includes('+')?'plus':'');
      const number=document.createElement('span');number.className='set-number';number.textContent=String(k+1);
      const weight=document.createElement('strong');weight.className='set-weight';weight.textContent=setWeight(w,day,j,state.tm)+' kg';
      const reps=document.createElement('span');reps.className='set-reps';reps.textContent=r;
      const c=document.createElement('input');c.type='checkbox';c.checked=!!state.done[key];
      c.setAttribute('aria-label',name+' set '+(k+1));
      c.onchange=()=>{
        state.done[key]=c.checked;setDoneForAMRAP(day,j,k,c.checked,w);
        if(c.checked)start();save();l.classList.toggle('done',c.checked);completedSet(l,c.checked);
        setProgress(doneCount(state,day,j),c.checked);if(c.checked&&j===0&&k===2)maybeRecord(day);progress(true);
      };
      l.append(number,weight,reps,c);panel.append(l);if(oldWeights.has(key))rollWeight(weight,oldWeights.get(key));addAMRAP(panel,day,j,k,w,r);
    });
    a.append(panel);work.append(a);
  });
  renderExtra(openPanels);progress();
  if(dayChanged){const x=day>oldDay?8:-8;animate(work,[{transform:'translateX('+x+'px)',opacity:.65},{transform:'translateX(0)',opacity:1}],{duration:230,easing:'ease-out'})}
}
function mountTM(){
  LIFTS.forEach((name,i)=>{
    const label=document.createElement('label');label.textContent=name;
    const input=document.createElement('input');input.type='number';input.min=2.5;input.step=2.5;input.value=state.tm[i];
    input.oninput=()=>{const v=input.valueAsNumber;if(validWeight(v)){state.tm[i]=v;state.bestTM[i]=Math.max(state.bestTM[i],v);save();render(true)}};
    input.onchange=()=>{input.value=state.tm[i]};label.append(input);$('max').append(label);
  });
}
function syncTMInputs(){[...$('max').querySelectorAll('input')].forEach((x,i)=>x.value=state.tm[i])}
export {render,progress,mountTM,syncTMInputs};
