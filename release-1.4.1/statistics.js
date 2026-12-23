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
  const pts=state.history.slice(-24).map(w=>({date:w.date,tm:w.tm[i],est:e1rm(w.results[i])}));
  const nums=pts.flatMap(p=>[p.tm,p.est]).filter(n=>n>0);
  if(pts.length>1&&nums.length){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 320 144');svg.setAttribute('role','img');
    svg.setAttribute('aria-label','Graf över träningsmax och uppskattad 1RM, upp till 24 veckor, i kilogram');
    const min=Math.max(0,Math.floor(Math.min(...nums)/10)*10-5);
    const max=Math.max(min+10,Math.ceil(Math.max(...nums)/10)*10+5);
    const x=j=>44+j*264/(pts.length-1),y=n=>112-(n-min)/(max-min)*96;
    function elem(tag,attrs){
      const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);return el
    }
    for(const n of [min,(min+max)/2,max]){
      elem('line',{x1:44,x2:308,y1:y(n),y2:y(n),stroke:'#40535d','stroke-width':.8,'stroke-dasharray':'3 4'});
      elem('text',{x:38,y:y(n)+3.5,'text-anchor':'end',fill:'#aabcc7','font-size':9}).textContent=fmt(n);
    }
    for(const [key,color] of [['tm','#8ee0c3'],['est','#ffd27b']]){
      let prev=null;
      pts.forEach((p,j)=>{
        if(!p[key]){prev=null;return}
        const pt=[x(j),y(p[key])];
        if(prev)elem('line',{class:'history-segment',pathLength:1,style:'--draw-delay:'+Math.round(j*520/pts.length)+'ms',x1:prev[0],y1:prev[1],x2:pt[0],y2:pt[1],stroke:color,'stroke-width':2.5,'stroke-linecap':'round'});
        elem('circle',{class:'history-marker',style:'--draw-delay:'+Math.round(j*520/pts.length+180)+'ms',cx:pt[0],cy:pt[1],r:2.7,fill:color,stroke:'#14212a','stroke-width':1});
        prev=pt;
      });
    }
    for(const [j,align] of [[0,'start'],[pts.length-1,'end']]){
      elem('text',{x:x(j),y:132,'text-anchor':align,fill:'#aabcc7','font-size':10}).textContent=new Date(pts[j].date).toLocaleDateString('sv-SE',{day:'numeric',month:'short'});
    }
    graph.append(svg);
  }else{
    const empty=document.createElement('p');empty.className='chart-empty';
    empty.textContent=pts.length<2?'Grafen visas efter två sparade träningsveckor.':'Inga loggade värden för den här övningen.';graph.append(empty);
  }
  if(!last){rows.textContent='Historiken börjar när du sparar din första träningsvecka.';return}
  for(const w of [...state.history].reverse()){
    const row=document.createElement('div');row.className='history-row';const result=w.results[i];
    const date=new Date(w.date).toLocaleDateString('sv-SE');const title=document.createElement('strong');title.textContent=date;const tm=document.createElement('small');tm.className='history-tm';tm.textContent='TM: '+fmt(w.tm[i])+' kg';const rep=document.createElement('small');rep.textContent=result?fmt(result.weight)+' kg × '+result.reps+' · 1RM '+fmt(e1rm(result))+' kg':'Inget loggat 1+';
    row.append(title,tm,rep);rows.append(row);
  }
}

export {showHistory};
