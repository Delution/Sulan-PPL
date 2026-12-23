import './release.js';
import {$,loadState,status} from './state.js';
import {mountTM,render} from './workouts.js';
import {mountTimer} from './timer.js';
import {showWeek,finishWeek,clearWeek} from './progression.js';
import {showHistory} from './statistics.js';
import {mountBackup} from './backup.js';
import {mountSettings} from './settings.js';
import {mountUpdates} from './updates.js';
const {version,date}=globalThis.SULAN_RELEASE;
$('app-version').textContent='v'+version;
$('settings-version').textContent='v'+version+'  ›';
$('latest-release').textContent='v'+version+' · '+date;
$('version-button').onclick=()=>{if($('backup-dialog').open)$('backup-dialog').close();$('changelog').showModal();$('changelog-body').scrollTop=0};
window.addEventListener('error',()=>status('Ett oväntat fel uppstod. Öppna om appen. Exportera gärna träningsdata först.'));
window.addEventListener('unhandledrejection',()=>status('Ett oväntat fel uppstod. Öppna om appen och kontrollera dina data.'));
try{
  await loadState();
  mountTM();render();mountTimer();mountBackup();mountSettings();
  $('reset').onclick=showWeek;$('finish-week').onclick=finishWeek;$('clear-week').onclick=clearWeek;
  $('open-history').onclick=()=>{showHistory();$('history-dialog').showModal();$('history-body').scrollTop=0};$('history-lift').onchange=showHistory;
  $('startup-status').hidden=true;
  mountUpdates();
}catch(e){
  $('startup-status').textContent='Appen kunde inte starta. Öppna om appen. Dina sparade träningsdata har inte raderats.';
  console.error(e);
}
