import {catalog} from './catalog.js';
import {state,save,$} from './state.js';
import {render,progress} from './workouts.js';
import {start} from './timer.js';
import {createPanel} from './panels.js';
import {completedSet} from './motion.js';
import {checkedCount,previousSession,syncAssistSession,correctCompleted,resetAssistSlot} from './sessions.js';

function remember(item){
  if(!item.name)return;
  Object.defineProperty(state.bank,item.name,{value:{weight:item.weight,reps:item.reps},writable:true,enumerable:true,configurable:true});
  state.recent=[item.name,...state.recent.filter(n=>n!==item.name)].slice(0,12);
}
function renderExtra(openPanels=new Map()){
  const day=state.day;
  const heading=document.createElement('h2');heading.className='section-heading';heading.textContent='Assistansövningar';$('work').append(heading);
  state.extra[day].forEach((item,j)=>{
    const exercise=j+2,a=document.createElement('article');a.className='lift-card accessory-card';
    const {panel:d,setProgress}=createPanel(exercise,item.name||'Extraövning '+(j+1),4,checkedCount(state,day,j),openPanels.get(exercise),true);
    const search=document.createElement('input');search.type='text';search.placeholder='Sök övning eller muskelgrupp';search.setAttribute('aria-label','Sök övning');
    const select=document.createElement('select');select.style.width='100%';select.setAttribute('aria-label','Välj övning');
    function options(){
      select.replaceChildren();select.add(new Option('Välj övning…',''));
      const q=search.value.toLocaleLowerCase('sv'),all=[...catalog,...state.custom.map(n=>({n,g:'Egna övningar'}))];
      const groups=new Map(all.map(e=>[e.n,e.g])),seen=new Set();
      for(const n of [...state.favorites,...state.recent,...groups.keys()]){
        if(seen.has(n))continue;seen.add(n);const g=groups.get(n)||'';
        if(!(`${n} ${g}`.toLocaleLowerCase('sv').includes(q))&&n!==item.name)continue;
        select.add(new Option((state.favorites.includes(n)?'★ ':state.recent.includes(n)?'↻ ':'')+n+' · '+g,n));
      }
      select.value=item.name;
    }
    options();search.oninput=options;
    const last=document.createElement('small');last.className='previous-session';
    function showLast(){
      const v=previousSession(state,day,j);
      const display=x=>x===''||x==null?'–':String(x).replace('.',',');
      last.textContent=!item.name?'Välj en övning':v?'Förra passet: '+display(v.weight)+' kg × '+display(v.reps)+' reps':'Förra passet: inget loggat än';
    }
    function choose(n){
      if(n===item.name)return;
      const keys=Array.from({length:4},(_,k)=>[day,exercise,k].join('-'));
      if(keys.some(k=>state.done[k])&&!confirm('Byta övning och nollställa dess fyra set?')){options();return}
      for(const k of keys)delete state.done[k];
      resetAssistSlot(state,day,j);item.name=n;
      const v=Object.hasOwn(state.bank,n)?state.bank[n]:{};
      item.weight=v.weight??'';item.reps=v.reps??'';
      save();render();
      const panels=$('work').querySelectorAll('details.extra');panels[j].open=true;
    }
    select.onchange=()=>choose(select.value);
    const actions=document.createElement('div');actions.className='exercise-actions';
    const add=document.createElement('button');add.textContent='+ Egen övning';
    add.onclick=()=>{
      const n=(prompt('Övningsnamn')||'').trim().slice(0,80);if(!n)return;
      if(!catalog.some(e=>e.n===n)&&!state.custom.includes(n)){state.custom.push(n);save()}
      choose(n);
    };
    const fav=document.createElement('button');fav.textContent=state.favorites.includes(item.name)?'★ Favorit':'☆ Favorit';fav.disabled=!item.name;
    fav.onclick=()=>{
      state.favorites=state.favorites.includes(item.name)?state.favorites.filter(n=>n!==item.name):[...state.favorites,item.name];
      save();options();fav.textContent=state.favorites.includes(item.name)?'★ Favorit':'☆ Favorit';
    };
    actions.append(add,fav);showLast();d.addEventListener('toggle',showLast);d.append(search,select,actions,last);
    const fields=document.createElement('div');fields.className='fields';
    for(const [key,label,step] of [['weight','Vikt (kg)','0.5'],['reps','Reps','1']]){
      const l=document.createElement('label');l.textContent=label;
      const x=document.createElement('input');x.type='number';x.min='0';x.max='9999';x.step=step;x.value=item[key];
      x.oninput=()=>{
        if(x.value===''||(x.validity.valid&&Number.isFinite(x.valueAsNumber))){
          item[key]=x.value;remember(item);correctCompleted(state,day,j);showLast();save();
        }
      };
      x.onchange=()=>{x.value=item[key]};l.append(x);fields.append(l);
    }
    d.append(fields);
    const checks=document.createElement('div');checks.className='checks';
    for(let k=0;k<4;k++){
      const key=[day,exercise,k].join('-'),l=document.createElement('label'),c=document.createElement('input');
      l.dataset.setKey=key;c.type='checkbox';c.checked=!!state.done[key];l.classList.toggle('done',c.checked);
      c.setAttribute('aria-label',(item.name||'Extraövning '+(j+1))+' set '+(k+1));
      c.onchange=()=>{
        if(c.checked&&!item.name){c.checked=false;alert('Välj en övning först');return}
        state.done[key]=c.checked;syncAssistSession(state,day,j);
        if(c.checked){remember(item);start()}
        showLast();save();l.classList.toggle('done',c.checked);completedSet(l,c.checked);
        setProgress(checkedCount(state,day,j),c.checked);progress(true);
      };
      l.append(c,document.createTextNode('Set '+(k+1)));checks.append(l);
    }
    d.append(checks);a.append(d);$('work').append(a);
  });
}
export {renderExtra,remember};
