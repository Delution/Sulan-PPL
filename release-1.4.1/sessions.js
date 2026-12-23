// One latest completed result per exercise, plus at most 20 active snapshots.
export const emptySessions=()=>Array.from({length:5},()=>Array(4).fill(null));
export function checkedCount(s,day,slot){
  return Array.from({length:4},(_,k)=>s.done[day+'-'+(slot+2)+'-'+k]).filter(Boolean).length;
}
function last(s,name){return Object.hasOwn(s.assistLast,name)?s.assistLast[name]:null}
function put(s,name,record){
  Object.defineProperty(s.assistLast,name,{value:record,enumerable:true,writable:true,configurable:true});
}
export function previousSession(s,day,slot){
  const item=s.extra[day][slot],session=s.assistSessions[day][slot];
  if(!item.name)return null;
  return session?.name===item.name?session.previous:last(s,item.name);
}
function result(item,id){return {weight:item.weight,reps:item.reps,id}}
function revertResult(s,session){
  if(last(s,session.name)?.id!==session.id)return;
  if(session.previous)put(s,session.name,session.previous);else delete s.assistLast[session.name];
}
// Call after a checkbox changes, not when a user merely edits the planned weight.
export function syncAssistSession(s,day,slot){
  const item=s.extra[day][slot],count=checkedCount(s,day,slot);
  let session=s.assistSessions[day][slot];
  if(!item.name)return;
  if(session?.name!==item.name)session=null;
  if(count===0){
    if(session)revertResult(s,session);
    s.assistSessions[day][slot]=null;return;
  }
  if(!session){
    session={name:item.name,id:Date.now()+'-'+day+'-'+slot+'-'+Math.random().toString(36).slice(2),previous:last(s,item.name)};
    s.assistSessions[day][slot]=session;
  }
  if(count===4)put(s,item.name,result(item,session.id));
  else revertResult(s,session);
}
// Corrections to a completed slot may update its result, never a later session.
export function correctCompleted(s,day,slot){
  const item=s.extra[day][slot],session=s.assistSessions[day][slot];
  if(session?.name===item.name&&checkedCount(s,day,slot)===4&&last(s,item.name)?.id===session.id)
    put(s,item.name,result(item,session.id));
}
export function resetAssistSlot(s,day,slot){
  // Completed exercises remain in the exercise memory if you replace the slot.
  s.assistSessions[day][slot]=null;
}
