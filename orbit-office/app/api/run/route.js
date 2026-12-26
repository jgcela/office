import {authorized,json} from '../../../lib/server';
import {AiError,complete,messages,provider} from '../../../lib/ai.mjs';
import {MAX_BODY,MAX_FILES,accepted} from '../../../lib/files.mjs';
export const runtime='nodejs';
export const maxDuration=120;
const failures={
 key:{error:'The AI provider rejected the key. Check it in Vercel and redeploy.'},
 limit:{error:'The AI usage limit has been reached. Wait a minute; if it continues, you have used up the quota of your plan.'},
 model:{error:'The configured AI model is not available. Check its name in Vercel.'},
 busy:{error:'The AI provider is not responding. Try again in a few minutes.'},
 timeout:{error:'The AI took too long to answer. Try a shorter request.'},
 long:{error:'The answer did not fit in the length limit. Split the request into smaller parts.'},
 empty:{error:'The AI returned no text. Rephrase the request and try again.'},
 file:{error:'The AI could not read one of the files. Check that they open and attach them again.'},
 https:{error:'The AI address must use HTTPS'},
 none:{error:'No provider configured'},
 failed:{error:'The provider did not return a valid result. Try again.'}
};
const fail=(code,status=502)=>json({...failures[code],code},status);

export async function GET(){
 const p=provider(process.env);
 return json({configured:!!(process.env.OFFICE_ADMIN_TOKEN&&p),provider:p?.name??null,neon:!!process.env.DATABASE_URL});
}

async function callN8n(p,files){
 const url=new URL(process.env.N8N_WEBHOOK_URL);
 if(url.protocol!=='https:')throw new AiError('https');
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(process.env.N8N_WEBHOOK_TOKEN?{Authorization:'Bearer '+process.env.N8N_WEBHOOK_TOKEN}:{})},body:JSON.stringify(files.length?{...p,files:files.map(({data,...f})=>f.type==='text/plain'?{...f,text:data.toString('utf8')}:{...f,data:data.toString('base64')})}:p),signal:AbortSignal.timeout(50000)});
 if(!r.ok)throw new AiError('failed');
 const {output}=await r.json();
 if(typeof output!=='string'||!output.trim())throw new AiError('failed');
 return output;
}

// Con archivos la petición llega como formulario: 'request' con los datos y un 'file' por cada entrada de request.files.
async function read(req){
 if(!req.headers.get('content-type')?.startsWith('multipart/form-data'))return {p:await req.json(),files:[]};
 const form=await req.formData(),{files:info,...p}=JSON.parse(form.get('request')),blobs=form.getAll('file');
 if(!Array.isArray(info)||info.length!==blobs.length||blobs.length>MAX_FILES||blobs.reduce((n,b)=>n+b.size,0)>MAX_BODY||info.some(f=>typeof f?.name!=='string'||!accepted(f.type)))return {};
 const files=await Promise.all(info.map(async({name,type,note,earlier},i)=>({name:name.slice(0,200),type,note:typeof note==='string'?note.slice(0,200):'',earlier:!!earlier,data:Buffer.from(await blobs[i].arrayBuffer())})));
 return {p,files};
}

export async function POST(req){
 if(!authorized(req))return json({error:'Enter a valid administrator token'},401);
 try{
  const {p,files}=await read(req);
  if(!p?.agent?.name||typeof p.input!=='string'||p.input.length>20000||!['task','chat','review'].includes(p.mode))return json({error:'Invalid request'},400);
  const ai=provider(process.env);
  if(!ai)return fail('none',503);
  const output=ai.name==='n8n'?await callN8n(p,files):await complete(ai,messages(ai,p,files));
  return json({output:output.slice(0,50000)});
 }catch(e){
  const code=e instanceof AiError?e.code:'failed';
  console.error('[run] AI request failed:',code);
  return fail(code);
 }
}
