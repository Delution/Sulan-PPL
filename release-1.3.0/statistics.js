import {state,$} from './state.js';
import {fmt,e1rm} from './validation.js';
import {currentResult} from './progression.js';

function showHistory(){
  const i=Number($('history-lift').value);
  const rows=$('history-rows');rows.replaceChildren();
  const last=state.history.at(-1),current=currentResult(i);
  const best=[state.best[i],current].filter(x=>e1rm(x)>0).reduce((a,b)=>!a||e1rm(b)>e1rm(a)?b:a,null);
  $('best-tm').textContent=fmt(Math.max(state.bestTM[i],state.tm[i]))+' kg';
  $('best-1rm').textContent=best?fmt(e1rm(best))+' kg':'–';
  $('best-result').textContent=best?fmt(best.weight)+' kg × '+best.reps+' reps':'Inga loggade resultat';
  $('history-now').textContent=current?'Aktuell vecka: '+fmt(current.weight)+' kg × '+current.reps+' reps · uppskattad 1RM '+fmt(e1rm(current))+' kg':'Aktuell vecka: inget loggat 1+-resultat.';
  const graph=$('history-chart');graph.replaceChildren();
  const pts=state.history.slice(-24).map(w=>({tm:w.tm[i],est:e1rm(w.results[i])}));
  if(pts.length>1){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 130');svg.setAttribute('role','img');svg.setAttribute('aria-label','Graf över träningsmax och uppskattad 1RM, upp till 24 veckor');
    const nums=pts.flatMap(p=>[p.tm,p.est]).filter(n=>n>0);const min=nums.length?Math.max(0,Math.floor(Math.min(...nums)/10)*10-5):0;const max=nums.length?Math.max(min+10,Math.ceil(Math.max(...nums)/10)*10+5):10;
    const x=j=>38+j*272/(pts.length-1),y=n=>110-(n-min)/(max-min)*94;
    function elem(tag,attrs){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);return el}
    for(const n of [min,(min+max)/2,max]){elem('line',{x1:38,x2:310,y1:y(n),y2:y(n),stroke:'#49606c','stroke-width':0.7});elem('text',{x:33,y:y(n)+4,'text-anchor':'end',fill:'#aabcc7','font-size':10}).textContent=fmt(n)}
    for(const [key,color] of [['tm','#8ee0c3'],['est','#ffd27b']]){let prev=null;pts.forEach((p,j)=>{if(!p[key]){prev=null;return}const pt=[x(j),y(p[key])];if(prev)elem('line',{x1:prev[0],y1:prev[1],x2:pt[0],y2:pt[1],stroke:color,'stroke-width':2});elem('circle',{cx:pt[0],cy:pt[1],r:3,fill:color});prev=pt})}
    graph.append(svg);
  }
  if(!last){rows.textContent='Historiken börjar när du sparar din första träningsvecka.';return}
  for(const w of [...state.history].reverse()){
    const row=document.createElement('div');row.className='history-row';const result=w.results[i];
    const date=new Date(w.date).toLocaleDateString('sv-SE');const title=document.createElement('strong');title.textContent=date;const tm=document.createElement('small');tm.textContent='TM: '+fmt(w.tm[i])+' kg';const rep=document.createElement('small');rep.textContent=result?fmt(result.weight)+' kg × '+result.reps+' · 1RM '+fmt(e1rm(result))+' kg':'Inget loggat 1+';
    row.append(title,tm,rep);rows.append(row);
  }
}

export {showHistory};
