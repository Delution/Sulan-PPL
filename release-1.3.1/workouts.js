import {days,setWeight,LIFTS} from './program.js';
import {state,save,$} from './state.js';
import {validWeight} from './validation.js';
import {renderExtra} from './exercises.js';
import {setDoneForAMRAP,addAMRAP} from './progression.js';
import {start} from './timer.js';
import {setCount,doneCount,createPanel,markNext} from './panels.js';

let renderedDay=-1,renderedState=null;
function progress(){
  let count=0,total=0;
  for(let j=0;j<6;j++){count+=doneCount(state,state.day,j);total+=setCount(state.day,j)}
  $('progress').textContent=count+' / '+total+' set';
  markNext($('work'),state);
}
function render(){
  const day=state.day;
  const work=$('work'),openPanels=new Map();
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
  const heading=document.createElement('h2');heading.textContent=state.dayNames[day]||d[0];
  const counter=document.createElement('small');counter.id='progress';counter.style.cssText='float:right;font-weight:400';heading.append(counter);
  const focus=document.createElement('small');focus.textContent='Assistans: '+d[1];work.append(heading,focus);
  d.slice(2).forEach(([name,sets],j)=>{
    const a=document.createElement('article');
    const {panel,setProgress}=createPanel(j,name,setCount(day,j),doneCount(state,day,j),openPanels.get(j));
    sets.split(' ').forEach((s,k)=>{
      const [w,r]=s.split(':'),key=[day,j,k].join('-');
      const l=document.createElement('label');
      l.dataset.setKey=key;
      l.className=(state.done[key]?'done ':'')+(r.includes('+')?'plus':'');
      const number=document.createElement('span');number.textContent='Set '+(k+1);
      const weight=document.createElement('strong');weight.textContent=setWeight(w,day,j,state.tm)+' kg × '+r;
      const c=document.createElement('input');c.type='checkbox';c.checked=!!state.done[key];
      c.setAttribute('aria-label',name+' set '+(k+1));
      c.onchange=()=>{
        state.done[key]=c.checked;setDoneForAMRAP(day,j,k,c.checked,w);
        if(c.checked)start();save();l.classList.toggle('done',c.checked);
        setProgress(doneCount(state,day,j),c.checked);progress();
      };
      l.append(number,weight,c);panel.append(l);addAMRAP(panel,day,j,k,w,r);
    });
    a.append(panel);work.append(a);
  });
  renderExtra(openPanels);progress();
}
function mountTM(){
  LIFTS.forEach((name,i)=>{
    const label=document.createElement('label');label.textContent=name;
    const input=document.createElement('input');input.type='number';input.min=2.5;input.step=2.5;input.value=state.tm[i];
    input.oninput=()=>{const v=input.valueAsNumber;if(validWeight(v)){state.tm[i]=v;state.bestTM[i]=Math.max(state.bestTM[i],v);save();render()}};
    input.onchange=()=>{input.value=state.tm[i]};label.append(input);$('max').append(label);
  });
}
function syncTMInputs(){[...$('max').querySelectorAll('input')].forEach((x,i)=>x.value=state.tm[i])}
export {render,progress,mountTM,syncTMInputs};
