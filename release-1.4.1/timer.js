import {state,save,$,isReplacing} from './state.js';
import {animate,cancelMotion} from './motion.js';
let startedDuration=0,trackedEnd=0,timerState=null;
function start(){
  cancelMotion($('clock'));startedDuration=state.duration;state.end=Date.now()+startedDuration*1000;trackedEnd=state.end;
  save();tick();
}
function tick(){
  const remaining=Math.max(0,state.end-Date.now()),s=Math.ceil(remaining/1000);
  if(state.end!==trackedEnd){trackedEnd=state.end;startedDuration=Math.max(state.duration,remaining/1000)}
  const display=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  if($('clock').textContent!==display)$('clock').textContent=display;
  const dock=$('timer-dock'),arc=$('timer-arc'),caption=$('timer-caption');
  if(timerState!==state){timerState=state;dock.classList.toggle('timer-finished',false);caption.textContent='Vilotimer';cancelMotion($('clock'))}
  dock.classList.toggle('timer-running',s>0);
  if(s>0){dock.classList.toggle('timer-finished',false);caption.textContent='Vilotimer'}
  arc.setAttribute('stroke-dashoffset',String(100-100*Math.min(1,remaining/Math.max(1,startedDuration*1000))));
  if(!s&&state.end&&!isReplacing()){
    state.end=0;trackedEnd=0;save();
    if(!document.hidden){
      dock.classList.toggle('timer-finished',true);caption.textContent='Vilan klar';
      animate($('clock'),[{transform:'scale(1)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],{duration:560,iterations:3,easing:'ease-in-out'});
      if(navigator.vibrate)navigator.vibrate([250,100,250]);
    }
  }
}
function mountTimer(){
  $('duration').value=state.duration;
  $('duration').onchange=()=>{state.duration=Number($('duration').value);save()};
  $('start').onclick=start;$('stop').onclick=()=>{cancelMotion($('clock'));state.end=0;save();$('timer-dock').classList.toggle('timer-finished',false);$('timer-caption').textContent='Vilotimer';tick()};
  tick();setInterval(()=>{if(!document.hidden)tick()},500);document.addEventListener('visibilitychange',tick);
}
export {start,tick,mountTimer};
