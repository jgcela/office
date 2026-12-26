// Archivos que se adjuntan a los agentes. Lo comparten el navegador (que los prepara) y el servidor (que los comprueba).
// Vercel rechaza peticiones de más de 4,5 MB en este plan: los archivos y el contexto tienen que caber juntos.
export const MAX_FILES=10,MAX_BYTES=4_000_000,MAX_BODY=4_400_000,MAX_TEXT=200_000,HISTORY=12;
const media=['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif','audio/mpeg','audio/wav','audio/mp4','audio/aac','audio/ogg','audio/flac','audio/webm','video/mp4','video/quicktime','video/webm','video/mpeg','video/3gpp'];
export const accepted=type=>type==='text/plain'||media.includes(type);
const alias={'image/jpg':'image/jpeg','audio/mp3':'audio/mpeg','audio/x-m4a':'audio/mp4','audio/m4a':'audio/mp4','audio/x-wav':'audio/wav','audio/wave':'audio/wav','audio/vnd.wave':'audio/wav','audio/x-flac':'audio/flac','audio/x-aac':'audio/aac'};
// Algunos sistemas no informan del tipo; para esos casos basta la extensión.
const byExtension={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',avif:'image/avif',heic:'image/heic',heif:'image/heif',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',flac:'audio/flac',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm'};
export const extension=name=>(/\.([^.]+)$/.exec(name||'')?.[1]||'').toLowerCase();

// Devuelve cómo hay que leer el archivo. 'text' es una suposición: decodeText confirma si de verdad es texto.
export function classify(name,type=''){
 const ext=extension(name),mime=alias[type]||type||byExtension[ext]||'';
 if(['docx','xlsx','pptx'].includes(ext))return {kind:'office',ext};
 if(['doc','xls','ppt'].includes(ext))return {kind:'legacy'};
 if(mime.startsWith('image/')&&mime!=='image/svg+xml')return {kind:'image',type:mime};
 if(media.includes(mime))return {kind:'media',type:mime};
 return {kind:'text'};
}

// null si no es texto. Excel en español suele guardar los CSV en windows-1252.
export function decodeText(bytes){
 if(bytes[0]===0xff&&bytes[1]===0xfe)return new TextDecoder('utf-16le').decode(bytes);
 if(bytes[0]===0xfe&&bytes[1]===0xff)return new TextDecoder('utf-16be').decode(bytes);
 if(bytes.subarray(0,8192).some(b=>b<9||(b>13&&b<32&&b!==27)))return null;
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return new TextDecoder('windows-1252').decode(bytes)}
}

// Elige qué archivos viajan: primero los del encargo actual y después los más recientes de la conversación, mientras quepan.
// Los que no van se devuelven en `left` para que el agente sepa que existen y no invente su contenido.
export function selectFiles(current,messages,room=MAX_BYTES,has=()=>true){
 const earlier=messages.slice(-HISTORY).reverse().flatMap(m=>(m.files||[]).map(f=>({...f,earlier:true})));
 const send=[],left=[];let used=0;
 for(const f of [...current,...earlier]){if(!f.rejected&&has(f)&&used+f.size<=room&&send.length<MAX_FILES){send.push(f);used+=f.size}else left.push(f)}
 return {send,left};
}
