'use client';
import {useEffect,useRef,useState} from 'react';
import {File as FileIcon,FileText,Image as ImageIcon,Film,Music,Paperclip,X} from 'lucide-react';
import {MAX_BODY,MAX_BYTES,MAX_FILES,MAX_TEXT,HISTORY,classify,decodeText,selectFiles} from '../lib/files.mjs';
import {uid} from '../lib/model.mjs';
import {icon} from './ui';
import {useLang} from './lang';

// El contenido se guarda en este navegador (IndexedDB). En la oficina, y por tanto en Neon, solo quedan nombre, tipo y tamaño.
// Si IndexedDB no está disponible, los archivos duran lo que dure la página abierta.
export function createStore(name){
 const memory=new Map();let opening;
 const open=()=>opening??=new Promise((done,fail)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>done(r.result);r.onerror=()=>fail(r.error)});
 async function run(mode,action){
  try{const db=await open();return await new Promise((done,fail)=>{const t=db.transaction('files',mode),r=action(t.objectStore('files'));t.oncomplete=()=>done(r?.result);t.onerror=t.onabort=()=>fail(t.error)})}catch{return undefined}
 }
 return {
  put:(id,blob)=>{memory.set(id,blob);return run('readwrite',s=>s.put(blob,id))},
  get:async id=>memory.get(id)??await run('readonly',s=>s.get(id)),
  drop:id=>{memory.delete(id);return run('readwrite',s=>s.delete(id))},
  clear:()=>{memory.clear();return run('readwrite',s=>s.clear())},
  // Borra lo que ya no aparece en ningún mensaje ni tarea, como los adjuntos que no se llegaron a enviar.
  prune:async ids=>{const keep=new Set(ids),keys=await run('readonly',s=>s.getAllKeys())||[];await Promise.all(keys.filter(k=>!keep.has(k)&&!memory.has(k)).map(k=>run('readwrite',s=>s.delete(k))))}
 };
}

const refuse=code=>{throw Object.assign(Error(code),{code})};
const MAX_SIDE=2048,LIGHT=1_000_000,MAX_READ=50_000_000;
// Una foto de móvil pesa varios MB y el modelo no aprovecha tanta resolución: se reduce y se guarda como JPEG.
async function image(file,type){
 let bitmap;try{bitmap=await createImageBitmap(file)}catch{if(/hei[cf]$/.test(type))return new Blob([file],{type});refuse('damaged')}
 const scale=Math.min(1,MAX_SIDE/Math.max(bitmap.width,bitmap.height));
 if(scale===1&&file.size<=LIGHT&&['image/jpeg','image/png','image/webp'].includes(type)){bitmap.close();return new Blob([file],{type})}
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 return await new Promise(done=>canvas.toBlob(done,'image/jpeg',.85))||refuse('damaged');
}
async function prepare(file){
 if(!file.size)refuse('empty');
 const {kind,type,ext}=classify(file.name,file.type);
 if(kind==='legacy')refuse('legacy');
 if(kind==='image')return {blob:await image(file,type)};
 if(kind==='media')return {blob:new Blob([file],{type})};
 if(file.size>MAX_READ)refuse('large');
 const bytes=new Uint8Array(await file.arrayBuffer());let text;
 if(kind==='office'){
  const {officeText}=await import('../lib/doc-text.mjs');
  try{text=officeText(bytes,ext)}catch{refuse('damaged')}
  if(!text.replace(/\[(Slide|Sheet) [^\]]*\]/g,'').trim())refuse('blank');
 }else{text=decodeText(bytes);if(text===null)refuse('type')}
 return {blob:new Blob([text.slice(0,MAX_TEXT)],{type:'text/plain'}),...(text.length>MAX_TEXT?{cut:true}:{}),...(kind==='office'?{extracted:true,original:file.size}:{})};
}

// `change` recibe una función, como setState, para no perder cambios mientras se prepara un archivo.
export function useAttach(store,files,change){
 const {tr}=useLang(),[busy,setBusy]=useState(false),[errors,setErrors]=useState([]);
 const explain={
  empty:name=>tr('{name}: this file is empty.',{name}),
  type:name=>tr('{name}: this type of file can’t be read. Try a PDF, a photo, a document or a text file.',{name}),
  legacy:name=>tr('{name}: old Office format. Save it as .docx, .xlsx, .pptx or PDF.',{name}),
  damaged:name=>tr('{name}: it could not be opened. It may be damaged or have a password.',{name}),
  blank:name=>tr('{name}: there is no text in this document. Save it as a PDF so its images can be read.',{name}),
  large:name=>tr('{name}: too large. The files sent together can add up to 4 MB.',{name}),
  many:name=>tr('{name}: you can attach up to 10 files.',{name})
 };
 async function add(list){
  if(busy)return;
  // La lista del selector se vacía al limpiarlo, así que se copia antes de esperar nada.
  const chosen=[...list],failed=[];let count=files.length,used=files.reduce((n,f)=>n+f.size,0);
  setBusy(true);setErrors([]);
  for(const file of chosen){
   try{
    if(count>=MAX_FILES)refuse('many');
    const {blob,...extra}=await prepare(file);
    if(used+blob.size>MAX_BYTES)refuse('large');
    const f={id:uid(),name:file.name,type:blob.type,size:blob.size,...extra};
    await store.put(f.id,blob);count++;used+=f.size;change(all=>[...all,f]);
   }catch(e){failed.push([Object.hasOwn(explain,e.code||'')?e.code:'damaged',file.name])}
  }
  setErrors(failed);setBusy(false);
 }
 return {busy,add,
  remove:id=>{setErrors([]);change(all=>all.filter(f=>f.id!==id));store.drop(id)},
  reset:()=>setErrors([]),
  message:busy?<p className="attach-note" role="status">{tr('Preparing files…')}</p>:errors.length>0&&<div className="attach-error" role="alert">{errors.map(([code,name],i)=><p key={i}>{explain[code](name)}</p>)}</div>};
}

export function AttachButton({attach,disabled,label,quiet}){
 const {tr}=useLang(),input=useRef(null),text=tr('Attach files');
 return <><input ref={input} type="file" multiple hidden onChange={e=>{attach.add(e.target.files);e.target.value=''}}/>
  <button type="button" className={label?(quiet?'text-button small':'secondary small'):'icon-button'} title={label?undefined:text} aria-label={label?undefined:text} disabled={disabled||attach.busy} onClick={()=>input.current.click()}><Paperclip {...icon}/>{label&&text}</button></>;
}

const size=(n,tag)=>n<1000?n+' B':n<1e6?Math.round(n/1000)+' KB':(n/1e6).toLocaleString(tag,{maximumFractionDigits:1})+' MB';
const iconFor=type=>type.startsWith('image/')?ImageIcon:type.startsWith('audio/')?Music:type.startsWith('video/')?Film:type==='application/pdf'||type==='text/plain'?FileText:FileIcon;
function FileChip({file,store,onRemove}){
 const {tr,tag}=useLang(),[url,setUrl]=useState(),[broken,setBroken]=useState(false);
 useEffect(()=>{let live=true,made;store.get(file.id).then(blob=>{if(!live)return;made=blob&&URL.createObjectURL(blob);setUrl(made||null)});return()=>{live=false;if(made)URL.revokeObjectURL(made)}},[file.id,store]);
 const Icon=iconFor(file.type),details=[url===null?tr('not on this device'):size(file.original??file.size,tag),file.cut&&tr('first part only'),file.rejected&&tr('could not be read')].filter(Boolean).join(' · ');
 const Tag=url?'a':'span';
 return <li className="file"><Tag className="file-open" title={file.name} {...(url?{href:url,target:'_blank',rel:'noreferrer'}:{})}>
  <span className="file-icon">{url&&file.type.startsWith('image/')&&!broken?<img src={url} alt="" onError={()=>setBroken(true)}/>:<Icon {...icon}/>}</span>
  <span style={{minWidth:0}}><span className="file-name">{file.name}</span><small>{details}</small></span></Tag>
  {onRemove&&<button type="button" className="icon-button" aria-label={tr('Remove {name}',{name:file.name})} onClick={()=>onRemove(file.id)}><X {...icon}/></button>}</li>;
}
export function FileList({files,store,onRemove}){return files.length>0&&<ul className="files">{files.map(f=><FileChip key={f.id} file={f} store={store} onRemove={onRemove}/>)}</ul>}

// Estas notas las lee el modelo, no la persona.
const noteFor=f=>[f.extracted&&'text extracted from the document; its images and layout are not included',f.cut&&'only the first '+MAX_TEXT+' characters are included'].filter(Boolean).join('; ');
// Prepara la llamada a /api/run. En el chat también viajan los archivos recientes, para poder seguir preguntando por ellos.
export async function packRequest(store,request,files,tr){
 const messages=request.mode==='chat'?request.agent.messages.slice(-HISTORY):[],blobs=new Map();
 for(const f of [...files,...messages.flatMap(m=>m.files||[])]){const blob=await store.get(f.id);if(blob)blobs.set(f.id,blob)}
 const lost=files.filter(f=>!blobs.has(f.id));
 if(lost.length)throw Error(tr('These files are not on this device: {files}. Open the office where you attached them, or attach them again.',{files:lost.map(f=>f.name).join(', ')}));
 const base={...request,agent:{...request.agent,messages:request.agent.messages.slice(-HISTORY)}},room=MAX_BODY-new Blob([JSON.stringify(base)]).size;
 const {send,left}=selectFiles(files,messages,Math.min(MAX_BYTES,room),f=>blobs.has(f.id));
 if(left.some(f=>!f.earlier))throw Error(tr('The files are too large to send together. Remove one and try again.'));
 const body={...base,...(left.length?{missing:left.map(f=>f.name)}:{})};
 if(!send.length)return {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
 const form=new FormData();
 form.append('request',JSON.stringify({...body,files:send.map(f=>({name:f.name,type:f.type,note:noteFor(f),earlier:!!f.earlier}))}));
 for(const f of send)form.append('file',blobs.get(f.id),f.name);
 return {headers:{},body:form};
}
