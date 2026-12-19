// IndexedDB stores one current snapshot and one recovery point. The compatible
// localStorage journal also survives an abrupt app close, before an IDB write finishes.
const KEY='nsuns-v1', RESERVE='sulan-recovery-v1', DB='sulan-ppl', STORE='snapshots';
const REV='_sulanRev';
const clone=value=>JSON.parse(JSON.stringify(value));
function bounded(p,ms=3500){
  let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Lagringen svarade inte.')),ms)})]).finally(()=>clearTimeout(timer));
}
function openDatabase(factory){
  if(!factory)return Promise.reject(Error('IndexedDB saknas.'));
  return new Promise((resolve,reject)=>{
    const req=factory.open(DB,1);let expired=false;
    const timeout=setTimeout(()=>{expired=true;reject(Error('IndexedDB svarade inte.'))},2000);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
    req.onsuccess=()=>{clearTimeout(timeout);if(expired){req.result.close();return}const db=req.result;db.onversionchange=()=>db.close();resolve(db)};
    req.onerror=()=>{clearTimeout(timeout);expired=true;reject(req.error||Error('IndexedDB svarade inte.'))};
    req.onblocked=()=>{clearTimeout(timeout);expired=true;reject(Error('IndexedDB är blockerad.'))};
  });
}
function readDatabase(db){
  const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE);
  return bounded(new Promise((resolve,reject)=>{
    const a=store.get('current'),b=store.get('reserve');
    tx.oncomplete=()=>resolve({current:a.result,reserve:b.result});
    tx.onabort=tx.onerror=()=>reject(tx.error||Error('Läsning misslyckades.'));
  }));
}
function writeDatabase(db,current,reserve){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
    const timeout=setTimeout(()=>{try{tx.abort()}catch{}},3500);
    tx.oncomplete=()=>{clearTimeout(timeout);resolve()};
    tx.onabort=tx.onerror=()=>{clearTimeout(timeout);reject(tx.error||Error('Skrivning misslyckades.'))};
    // Prevent an older queued commit from replacing a newer snapshot from another tab.
    const request=store.get('current');
    request.onsuccess=()=>{
      if((request.result?.[REV]||0)>(current[REV]||0)){tx.abort();return}
      if(reserve)store.put(reserve,'reserve');
      store.put(current,'current');
    };
  });
}
export class TrainingStorage{
  constructor({local,db,normalize,notify=()=>{}}){
    this.local=local;this.dbFactory=db;this.normalize=normalize;this.notify=notify;
    this.queue=Promise.resolve();this.current=null;this.reserve=null;this.db=null;this.locked=false;this.revision=0;this.lastMessage='';
  }
  readLocal(key){
    try{return {raw:this.local?.getItem(key)??null}}catch{return {raw:null,failed:true}}
  }
  decode(raw){
    if(raw==null)return null;
    try{const source=typeof raw==='string'?JSON.parse(raw):raw;const data=this.normalize(source);data[REV]=Number.isSafeInteger(source[REV])&&source[REV]>=0?source[REV]:0;return data}catch{return null}
  }
  latest(a,b){return !b||a&&(a[REV]>=b[REV])?a:b}
  async load(){
    const local=this.readLocal(KEY),localReserve=this.readLocal(RESERVE);
    const original=this.decode(local.raw);let dbData={};
    try{this.db=await openDatabase(this.dbFactory);dbData=await readDatabase(this.db)}catch{this.db?.close();this.db=null}
    const dbCurrent=this.decode(dbData.current);
    const chosen=this.latest(original,dbCurrent);
    this.reserve=this.latest(this.decode(localReserve.raw),this.decode(dbData.reserve));
    this.revision=Math.max(chosen?.[REV]||0,this.reserve?.[REV]||0);
    if(chosen){
      this.current=clone(chosen);
      // A one-time migration checkpoint also protects data from older app versions.
      const migration=!this.reserve&&original;
      if(migration)this.reserve=clone(original);
      // Do not block opening on a slow journal write, but do await first migration.
      if(migration||!original||this.db&&(!dbCurrent||JSON.stringify(original)!==JSON.stringify(dbCurrent)))
        await this.commit(chosen,{reserve:migration?this.reserve:null});
      else if(!this.db)this.notify('IndexedDB är inte tillgänglig. Dina data har sparats lokalt.');
      return clone(this.current);
    }
    if(this.reserve){
      this.current=clone(this.reserve);
      await this.commit(this.current);
      this.notify('Träningsdata återställdes från den lokala reservkopian. Kontrollera dina senaste värden.');
      return clone(this.current);
    }
    if(local.raw!==null||dbData.current!=null||local.failed&&!this.db||!this.local&&!this.db){
      this.locked=true;
      this.notify('Träningsdata kunde inte läsas. Befintliga data skrivs inte över. Återställ från en säkerhetskopia.');
    }
    return null;
  }
  async commit(value,{reserve=null,explicit=false}={}){
    if(this.locked&&!explicit)return false;
    const snapshot=clone(value);snapshot[REV]=this.revision=Math.max(Date.now(),this.revision+1);
    const previous=this.current;
    this.current=snapshot;
    let localOK=false,reserveOK=!reserve;
    try{
      if(!this.local)throw Error('LocalStorage saknas');
      if(reserve){this.local.setItem(RESERVE,JSON.stringify(reserve));reserveOK=true}
      this.local.setItem(KEY,JSON.stringify(snapshot));localOK=true;
    }catch{}
    // Serialize writes; the local journal is already durable on supported browsers.
    const job=async()=>{
      let dbOK=false;
      if(this.db)try{await writeDatabase(this.db,snapshot,reserve);dbOK=true}catch{}
      const success=dbOK||(localOK&&reserveOK);
      if(success){
        if(reserve)this.reserve=clone(reserve);
        if(explicit)this.locked=false;
        if(!dbOK||!localOK)this.notify('En av lagringarna är inte tillgänglig. Dina data har sparats, men exportera gärna en säkerhetskopia.');
        else this.notify('');
      }else{
        if(this.current===snapshot)this.current=previous;
        this.notify('Dina ändringar kunde inte sparas. Kontrollera ledigt utrymme och exportera en säkerhetskopia.');
      }
      return success;
    };
    const result=this.queue.then(job,job);
    this.queue=result.catch(()=>false);
    return result;
  }
  checkpoint(){return this.current?clone(this.current):null}
  recovery(){return this.reserve?clone(this.reserve):null}
  flush(){return this.queue}
}
export {KEY,RESERVE,DB,STORE,REV};
