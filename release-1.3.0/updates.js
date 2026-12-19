import {flush,$,isReplacing} from './state.js';
export function mountUpdates(){
  if(!('serviceWorker' in navigator)||!['https:','http:'].includes(location.protocol))return;
  let requested=false,reloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requested&&!reloading){reloading=true;location.reload()}});
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    const show=()=>{
      if(!reg.waiting||!navigator.serviceWorker.controller)return;
      $('app-update').hidden=false;
      $('apply-update').onclick=async()=>{
        if(isReplacing())return;
        $('apply-update').disabled=true;
        const saved=await flush();
        if(saved===false){$('apply-update').disabled=false;return}
        if(!reg.waiting){$('apply-update').disabled=false;return}
        requested=true;reg.waiting.postMessage({type:'SKIP_WAITING'});
        setTimeout(()=>{if(!reloading){requested=false;$('apply-update').disabled=false}},8000);
      };
    };
    show();reg.addEventListener('updatefound',()=>{reg.installing?.addEventListener('statechange',e=>{if(e.target.state==='installed')show()})});
    const check=()=>reg.update().catch(()=>{});
    check();document.addEventListener('visibilitychange',()=>{if(!document.hidden){show();check()}});
    setInterval(()=>{if(!document.hidden)check()},60000);
  }).catch(()=>{});
}
