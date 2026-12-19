import {days,setWeight,LIFTS} from './program.js';
import {state,save,$} from './state.js';
import {validWeight} from './validation.js';
import {renderExtra} from './exercises.js';
import {setDoneForAMRAP,addAMRAP} from './progression.js';
import {start} from './timer.js';

function progress(){let n=0,total=0;days[state.day].slice(2).forEach((lift,j)=>lift[1].split(' ').forEach((_,k)=>{total++;if(state.done[[state.day,j,k].join('-')])n++}));for(let j=0;j<4;j++)for(let k=0;k<4;k++){total++;if(state.done[[state.day,j+2,k].join('-')])n++}$('progress').textContent=n+' / '+total+' set'}function render(){ $('nav').innerHTML='';days.forEach((d,i)=>{let b=document.createElement('button');b.textContent=d[0].slice(0,3);b.className=i===state.day?'active':'';b.onclick=()=>{state.day=i;save();render()};$('nav').append(b)});let d=days[state.day];$('work').innerHTML='<h2>'+d[0]+' <small id="progress" style="float:right;font-weight:400"></small></h2><small>Assistans: '+d[1]+'</small>';d.slice(2).forEach(([name,sets],j)=>{let a=document.createElement('article');a.innerHTML='<h3>'+name+'</h3>';sets.split(' ').forEach((s,k)=>{let [w,r]=s.split(':');let key=[state.day,j,k].join('-');let l=document.createElement('label');l.className=(state.done[key]?'done ':'')+(r.includes('+')?'plus':'');l.innerHTML='<span>Set '+(k+1)+'</span><strong>'+setWeight(w,state.day,j,state.tm)+' kg × '+r+'</strong>';let c=document.createElement('input');c.type='checkbox';c.checked=!!state.done[key];c.setAttribute('aria-label',name+' set '+(k+1));c.onchange=()=>{state.done[key]=c.checked;setDoneForAMRAP(state.day,j,k,c.checked,w);if(c.checked)start();save();l.classList.toggle('done',c.checked);progress()};l.append(c);a.append(l);addAMRAP(a,state.day,j,k,w,r)});$('work').append(a)});renderExtra();progress()}

function mountTM(){
  LIFTS.forEach((name,i)=>{
    const label=document.createElement('label');label.textContent=name;
    const input=document.createElement('input'); input.type='number'; input.min=2.5;input.step=2.5;input.value=state.tm[i];
    input.oninput=()=>{const v=input.valueAsNumber;if(validWeight(v)){state.tm[i]=v;state.bestTM[i]=Math.max(state.bestTM[i],v);save();render()}};
    input.onchange=()=>{input.value=state.tm[i]};label.append(input);$('max').append(label);
  });
}
function syncTMInputs(){[...$('max').querySelectorAll('input')].forEach((x,i)=>x.value=state.tm[i])}
export {render,progress,mountTM,syncTMInputs};
