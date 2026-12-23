// Visual effects only. No training data, persistent timers or external libraries.
export const motionAllowed=()=>typeof matchMedia!=='function'||!matchMedia('(prefers-reduced-motion: reduce)').matches;
const supports=el=>motionAllowed()&&typeof el?.animate==='function';
const running=new WeakMap();
export function cancelMotion(el){running.get(el)?.cancel();running.delete(el)}
export function animate(el,frames,options,finished){
  if(!supports(el)){finished?.();return null}
  cancelMotion(el);
  const a=el.animate(frames,options);running.set(el,a);
  a.finished.then(()=>{if(running.get(el)===a){running.delete(el);finished?.()}},()=>{});
  return a;
}
export function completedSet(label,checked){
  if(checked)animate(label.querySelector('input'),[{transform:'scale(.82)'},{transform:'scale(1.13)',offset:.62},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});
}
let traveling=null;
export function moveNext(work,before,after){
  traveling?.remove();traveling=null;
  if(before===after||!after||!supports(after))return;
  const from=before?.getBoundingClientRect(),to=after.getBoundingClientRect();
  if(from?.width&&from.height&&to.width&&to.height&&before.closest('article')===after.closest('article')&&Math.abs(from.y-to.y)<400){
    const bounds=work.getBoundingClientRect(),marker=document.createElement('span');
    marker.className='next-travel';marker.setAttribute('aria-hidden','true');
    Object.assign(marker.style,{left:(to.left-bounds.left)+'px',top:(to.top-bounds.top)+'px',width:to.width+'px',height:to.height+'px'});
    work.append(marker);traveling=marker;
    animate(marker,[{transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px)',opacity:.85},{transform:'translate(0,0)',opacity:0}],{duration:230,easing:'ease-out'},()=>{marker.remove();if(traveling===marker)traveling=null});
  }else animate(after,[{boxShadow:'inset 3px 0 #8ee0c3',filter:'brightness(1.22)'},{filter:'brightness(1)'}],{duration:230,easing:'ease-out'});
}
export function clearNextMotion(){traveling?.remove();traveling=null}
export function rollWeight(el,oldText){
  const next=el.textContent;
  if(!oldText||oldText===next||!supports(el))return;
  const fresh=document.createElement('span'),old=document.createElement('span');
  fresh.textContent=next;fresh.className='weight-new';
  old.textContent=oldText;old.className='weight-old';old.setAttribute('aria-hidden','true');
  el.classList.add('rolling-weight');el.replaceChildren(fresh,old);
  animate(old,[{transform:'translateY(0)'},{transform:'translateY(-110%)'}],{duration:240,easing:'ease-in-out'});
  animate(fresh,[{transform:'translateY(110%)'},{transform:'translateY(0)'}],{duration:240,easing:'ease-in-out'},()=>{el.textContent=next;el.classList.remove('rolling-weight')});
}
// Native details remains the fallback for older browsers and reduced motion.
const folding=new WeakMap();
export function togglePanel(panel,wantOpen){
  const pending=folding.get(panel);
  if(!supports(panel)){
    if(pending){pending.animation.cancel();folding.delete(panel);panel.style.removeProperty('overflow')}
    panel.open=wantOpen;return;
  }
  if(!pending&&panel.open===wantOpen)return;
  const start=panel.getBoundingClientRect().height;
  pending?.animation.cancel();
  panel.open=true;
  const end=wantOpen?panel.scrollHeight:panel.querySelector('summary').getBoundingClientRect().height;
  panel.style.overflow='hidden';
  const animation=panel.animate([{height:start+'px'},{height:end+'px'}],{duration:210,easing:'cubic-bezier(.2,.7,.25,1)'});
  folding.set(panel,{animation,wantOpen});
  animation.finished.then(()=>{
    if(folding.get(panel)?.animation!==animation)return;
    folding.delete(panel);panel.open=wantOpen;panel.style.removeProperty('overflow');
  },()=>{});
}
export function mountFold(panel,summary){
  summary.addEventListener('click',event=>{
    if(!supports(panel))return;
    event.preventDefault();
    togglePanel(panel,!(folding.get(panel)?.wantOpen??panel.open));
  });
}
let toastTimeout;
export function celebrate(kind,message,detail=''){
  const toast=document.getElementById('training-toast');
  if(!toast)return;
  clearTimeout(toastTimeout);
  const icon=document.createElement('span');icon.className='toast-icon';icon.setAttribute('aria-hidden','true');icon.textContent=kind==='record'?'★':'✓';
  const body=document.createElement('span'),title=document.createElement('strong');title.textContent=message;body.append(title);
  if(detail){const caption=document.createElement('small');caption.textContent=detail;body.append(caption)}
  toast.replaceChildren(icon,body);toast.className='training-toast '+kind+' visible';
  animate(toast,[{transform:'translate(-50%,8px)',opacity:0},{transform:'translate(-50%,0)',opacity:1}],{duration:260,easing:'ease-out'});
  animate(icon,[{transform:'scale(.65)'},{transform:'scale(1.1)',offset:.7},{transform:'scale(1)'}],{duration:300,easing:'ease-out'});
  toastTimeout=setTimeout(()=>{toast.className='';toast.replaceChildren()},2400);
}
