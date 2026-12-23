import {state,save,$,flush} from './state.js';
import {days} from './program.js';
import {render} from './workouts.js';

let wake=null,wakePending=false;
async function syncWake(){
  const toggle=$('keep-awake'),status=$('wake-status');toggle.checked=state.keepAwake;
  if(!('wakeLock' in navigator)){toggle.disabled=true;status.textContent='Skärmlås stöds inte i denna webbläsare.';return}
  if(!state.keepAwake||document.hidden){if(wake){const old=wake;wake=null;try{await old.release()}catch(e){}}status.textContent=state.keepAwake?'Aktiveras när appen visas.':'Av';return}
  if(wake&&!wake.released){status.textContent='Skärmen hålls tänd.';return}
  if(wakePending)return;wakePending=true;
  try{
    const lock=await navigator.wakeLock.request('screen');
    if(!state.keepAwake||document.hidden){await lock.release();return}
    wake=lock;status.textContent='Skärmen hålls tänd.';
    lock.addEventListener('release',()=>{if(wake===lock){wake=null;status.textContent=state.keepAwake?'Pausad – återaktiveras när appen visas.':'Av'}});
  }catch(e){status.textContent='Skärmen kunde inte hållas tänd just nu. Försök igen.'}
  finally{wakePending=false}
}

function syncDayNames(){
  const target=$('day-names');target.replaceChildren();$('names-status').textContent='';
  days.forEach((day,i)=>{
    const label=document.createElement('label');label.textContent=day[0];
    const input=document.createElement('input');input.type='text';input.maxLength=24;input.placeholder=day[0];
    input.value=state.dayNames[i];input.setAttribute('aria-label','Passnamn '+day[0]);label.append(input);target.append(label);
  });
}
function mountSettings(){
  syncDayNames();
  $('save-day-names').onclick=async()=>{
    const names=[...$('day-names').querySelectorAll('input')].map(x=>x.value.trim().slice(0,24));
    if(names.length!==5)return;
    const previous=state.dayNames;state.dayNames=names;
    if(!save()){state.dayNames=previous;$('names-status').textContent='Kunde inte spara. Öppna om appen.';return}
    const ok=await flush();
    render();$('names-status').textContent=ok===false?'Kunde inte spara passnamnen.':'Passnamnen har sparats.';
  };

  $('keep-awake').onchange=e=>{state.keepAwake=e.target.checked;save();syncWake()};
  document.addEventListener('visibilitychange',syncWake);window.addEventListener('pageshow',syncWake);syncWake();
}
export {syncWake,mountSettings,syncDayNames};
