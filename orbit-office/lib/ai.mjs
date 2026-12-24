// Solo servidor: elige el proveedor y habla con él. Las claves llegan por `env` y nunca salen en la respuesta.
const GEMINI_URL='https://generativelanguage.googleapis.com/v1beta/openai';
export const GEMINI_MODEL='gemini-3.5-flash-lite';
export class AiError extends Error{constructor(code){super(code);this.code=code}}

export function provider(env){
 if(env.N8N_WEBHOOK_URL)return {name:'n8n'};
 if(env.AI_BASE_URL&&env.AI_API_KEY&&env.AI_MODEL)return {name:'custom',url:env.AI_BASE_URL.replace(/\/$/,''),key:env.AI_API_KEY,model:env.AI_MODEL,options:{max_tokens:6000}};
 // Los modelos Gemini 3 siempre razonan antes de contestar: esfuerzo bajo para responder dentro del tiempo límite.
 if(env.GEMINI_API_KEY?.trim())return {name:'gemini',url:GEMINI_URL,key:env.GEMINI_API_KEY.trim(),model:env.GEMINI_MODEL?.trim()||GEMINI_MODEL,options:{max_tokens:8192,reasoning_effort:'low'}};
 return null;
}

export function errorCode(status,body=''){
 if(status===429)return 'limit';
 if(status===401||status===403||(status===400&&/api key/i.test(body)))return 'key';
 if(status===404)return 'model';
 if(status>=500)return 'busy';
 return 'failed';
}

export async function complete(p,messages,{fetch:request=fetch,timeout=110000}={}){
 const url=new URL(p.url+'/chat/completions');
 if(url.protocol!=='https:')throw new AiError('https');
 let r,body;
 try{
  r=await request(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+p.key},body:JSON.stringify({model:p.model,messages,...p.options}),signal:AbortSignal.timeout(timeout)});
  body=await r.text();
 }catch(e){throw new AiError(e?.name==='TimeoutError'?'timeout':'busy')}
 if(!r.ok)throw new AiError(errorCode(r.status,body));
 let choice;try{choice=JSON.parse(body).choices?.[0]}catch{throw new AiError('failed')}
 const output=choice?.message?.content;
 if(typeof output!=='string'||!output.trim())throw new AiError(choice?.finish_reason==='length'?'long':'empty');
 return output;
}
