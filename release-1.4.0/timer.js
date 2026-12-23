import {state,save,$,isReplacing} from './state.js';

function start(){state.end=Date.now()+state.duration*1000;save();tick()}function tick(){let s=Math.max(0,Math.ceil((state.end-Date.now())/1000));const display=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if($('clock').textContent!==display)$('clock').textContent=display;$('timer-dock').classList.toggle('timer-running',s>0);if(!s&&state.end&&!isReplacing()){state.end=0;save();if(navigator.vibrate&&!document.hidden)navigator.vibrate([250,100,250])}}function mountTimer(){
$('duration').value=state.duration;
$('duration').onchange=()=>{state.duration=Number($('duration').value);save()};$('start').onclick=start;$('stop').onclick=()=>{state.end=0;save();tick()};
  tick();setInterval(()=>{if(!document.hidden)tick()},500);document.addEventListener("visibilitychange",tick);
}
export {start,tick,mountTimer};
