import {state,$,replaceState,recovery} from './state.js';
import {validateBackup} from './validation.js';
import {render,syncTMInputs} from './workouts.js';
import {tick} from './timer.js';
import {syncWake,syncDayNames} from './settings.js';
import './release.js';
function exportBackup(){
  const payload={app:'Sulan PPL',format:1,version:globalThis.SULAN_RELEASE.version,exportedAt:new Date().toISOString(),data:state};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='SulanPPL-sakerhetskopia-'+new Date().toLocaleDateString('sv-SE')+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function refresh(){
  syncTMInputs();$('duration').value=state.duration;render();tick();syncWake();syncDayNames();describeRecovery();
}
async function restore(next){
  const status=$('backup-status');
  if(!confirm('Återställa träningsdata? Nuvarande data ersätts. Exportera först om du vill behålla dem.')){status.textContent='Återställningen avbröts.';return}
  if(!await replaceState(next,true,true))throw Error('Kunde inte spara säkerhetskopian. Befintliga data har inte ersatts.');
  refresh();status.textContent='Säkerhetskopian har återställts.';
}
async function importBackup(file){
  try{
    if(!file||file.size>2*1024*1024)throw Error('Välj en JSON-säkerhetskopia på högst 2 MB.');
    await restore(validateBackup(JSON.parse(await file.text())));
  }catch(e){$('backup-status').textContent='Kunde inte återställa: '+e.message}
  finally{$('backup-file').value=''}
}
function describeRecovery(){
  const point=recovery();$('restore-local').disabled=!point;
  $('local-backup-note').textContent=point?'En lokal återställningspunkt finns från före den senaste större ändringen. Den ersätter inte en exporterad fil.':'En lokal återställningspunkt skapas vid uppdatering, veckoavslut, nollställning eller återställning.';
}
function mountBackup(){
  $('export-backup').onclick=exportBackup;
  $('backup-file').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0])};
  $('restore-local').onclick=async()=>{
    try{const point=recovery();if(!point)throw Error('Ingen lokal reservkopia finns.');
      await restore(validateBackup({app:'Sulan PPL',format:1,data:point}));
    }catch(e){$('backup-status').textContent='Kunde inte återställa: '+e.message}
  };
  $('open-backup').onclick=()=>{$('backup-status').textContent='';describeRecovery();syncDayNames();$('backup-dialog').showModal();$('settings-body').scrollTop=0};
}
export {mountBackup,exportBackup,importBackup};
