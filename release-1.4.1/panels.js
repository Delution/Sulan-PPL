import {days} from './program.js';
import {animate,mountFold,togglePanel} from './motion.js';
export function setCount(day,exercise){
  return exercise<2?days[day][exercise+2][1].split(' ').length:4;
}
export function doneCount(s,day,exercise){
  return Array.from({length:setCount(day,exercise)},(_,k)=>s.done[day+'-'+exercise+'-'+k]).filter(Boolean).length;
}
export function nextSet(s,day=s.day){
  for(let exercise=0;exercise<6;exercise++){
    for(let k=0;k<setCount(day,exercise);k++){
      const key=day+'-'+exercise+'-'+k;
      if(!s.done[key])return {key,exercise};
    }
  }
  return null;
}
export function createPanel(exercise,title,total,complete,open,extra=false){
  const panel=document.createElement('details');
  panel.className=extra?'exercise-panel extra':'exercise-panel main-lift';
  panel.dataset.exercise=String(exercise);
  const summary=document.createElement('summary');
  const label=document.createElement('span');label.className='exercise-title';label.textContent=title;
  const count=document.createElement('small');count.className='exercise-count';
  summary.append(label,count);panel.append(summary);
  function setProgress(n,collapse=false){
    const wasComplete=panel.classList.contains('exercise-complete');
    count.textContent=n+'/'+total+' set';
    panel.classList.toggle('exercise-complete',n===total);
    if(collapse&&n===total){if(!wasComplete)animate(summary,[{backgroundColor:'#35664e',boxShadow:'0 0 12px #77cf9b66'},{backgroundColor:'transparent',boxShadow:'none'}],{duration:650,easing:'ease-out'});togglePanel(panel,false)}
  }
  setProgress(complete);
  panel.open=open??(!extra&&complete<total);
  mountFold(panel,summary);
  return {panel,setProgress};
}
export function markNext(work,s){
  const next=nextSet(s);
  for(const label of work.querySelectorAll('[data-set-key]')){
    const selected=label.dataset.setKey===next?.key;
    label.classList.toggle('next-set',selected);
    if(selected)label.setAttribute('aria-current','step');else label.removeAttribute('aria-current');
  }
  for(const panel of work.querySelectorAll('[data-exercise]'))
    panel.classList.toggle('next-exercise',Number(panel.dataset.exercise)===next?.exercise);
}
