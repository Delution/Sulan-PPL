import {state,save,$} from './state.js';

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

function mountSettings(){
  $('keep-awake').onchange=e=>{state.keepAwake=e.target.checked;save();syncWake()};
  document.addEventListener('visibilitychange',syncWake);window.addEventListener('pageshow',syncWake);syncWake();
}
export {syncWake,mountSettings};
