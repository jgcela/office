// Guardado automático en Neon. Regla: nunca sustituir en silencio cambios que no estén guardados en el otro lado.
export function stable(v){if(Array.isArray(v))return '['+v.map(x=>stable(x===undefined?null:x)).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';return JSON.stringify(v)}
// cyrb53: huella corta para detectar cambios, no es un hash de seguridad.
export function fingerprint(v){const s=stable(v);let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return s.length+'-'+(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const META='orbit-sync',SEED='orbit-seed',BACKUP='orbit-backup';
export function createSync({api,storage,migrate=x=>x,onAdopt,onStatus,isBusy=()=>false,delay=1500,retry=15000}){
 let current=null,connected=false,conflict=null,timer=null,queue=Promise.resolve(),stopped=false;
 const read=k=>{try{return JSON.parse(storage.getItem(k))}catch{return null}};
 const write=(k,v)=>{try{storage.setItem(k,JSON.stringify(v))}catch{}};
 const dirty=()=>read(META)?.print!==fingerprint(current);
 const status=(state,detail='')=>{if(!stopped)onStatus({state,detail,at:Date.now()})};
 const lock=fn=>queue=queue.then(()=>stopped?undefined:fn(),()=>stopped?undefined:fn());
 function schedule(ms=delay){clearTimeout(timer);if(!stopped)timer=setTimeout(()=>lock(save),ms)}
 function fail(e){if(e.status===401||e.status===403){connected=false;status('auth',e.message);return}if(e.status>=400&&e.status<500){status('error',e.message);return}status('offline',e.message);if(connected)schedule(retry)}
 function adopt(state,revision){const print=fingerprint(state);write(BACKUP,current);current=migrate(state);write(META,{revision,print});onAdopt(current);if(dirty())schedule(0);else status('saved')}
 async function save(options){
  if(!connected||conflict)return;
  if(!dirty()){status('saved');return}
  if(isBusy()){schedule();return}
  const sent=current,print=fingerprint(sent);status('saving');
  try{const r=await api.save(sent,read(META)?.revision??0,options);write(META,{revision:r.revision,print});if(fingerprint(current)===print)status('saved');else{status('pending');schedule()}}
  catch(e){if(e.status===409)await compare();else fail(e)}
 }
 async function compare(){
  let r;try{r=await api.load()}catch(e){fail(e);return}
  if(!r.enabled){connected=false;status('off');return}
  connected=true;
  if(!r.state){write(META,{revision:r.revision,print:''});await save();return}
  const meta=read(META),mine=fingerprint(current),theirs=fingerprint(r.state);
  if(mine===theirs){write(META,{revision:r.revision,print:theirs});conflict=null;status('saved');return}
  if(meta?.revision===r.revision){conflict=null;await save();return}
  if(meta?meta.print===mine:read(SEED)===mine){conflict=null;adopt(r.state,r.revision);return}
  conflict=r;status('conflict');
 }
 return {
  // seeded: la oficina se acaba de crear en este navegador y todavía no contiene trabajo.
  init(data,seeded){current=data;if(seeded)write(SEED,fingerprint(data))},
  change(data){current=data;if(connected&&!conflict&&dirty()){status('pending');schedule()}},
  connect:()=>{status('saving');return lock(compare)},
  check:()=>connected&&!conflict&&!isBusy()?lock(compare):queue,
  flush:options=>{clearTimeout(timer);return lock(()=>save(options))},
  resolve:choice=>lock(async()=>{if(!conflict)return;const r=conflict;conflict=null;if(choice==='remote')adopt(r.state,r.revision);else{write(BACKUP,r.state);write(META,{revision:r.revision,print:''});await save()}}),
  disconnect(){connected=false;conflict=null;clearTimeout(timer);status('off')},
  stop(){stopped=true;clearTimeout(timer)}
 };
}
