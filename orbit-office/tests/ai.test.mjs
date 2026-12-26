import test from 'node:test';
import assert from 'node:assert/strict';
import {AiError,GEMINI_MODEL,complete,errorCode,provider} from '../lib/ai.mjs';
const gemini=provider({GEMINI_API_KEY:' k '});
const answer=(body,status=200)=>async()=>new Response(typeof body==='string'?body:JSON.stringify(body),{status});
const rejects=(request,code)=>assert.rejects(complete(gemini,[],{fetch:request,wait:1}),e=>e instanceof AiError&&e.code===code);

test('a Gemini key alone is enough, and the model can be changed',()=>{
 assert.equal(provider({}),null);assert.equal(provider({GEMINI_API_KEY:'  '}),null);
 assert.equal(gemini.name,'gemini');assert.equal(gemini.key,'k');assert.equal(gemini.model,GEMINI_MODEL);
 assert.equal(provider({GEMINI_API_KEY:'k',GEMINI_MODEL:'other'}).model,'other');
});
test('existing n8n and custom configurations keep precedence',()=>{
 const custom={AI_BASE_URL:'https://x.test/v1/',AI_API_KEY:'a',AI_MODEL:'m',GEMINI_API_KEY:'k'};
 assert.equal(provider(custom).name,'custom');assert.equal(provider(custom).url,'https://x.test/v1');
 assert.equal(provider({...custom,N8N_WEBHOOK_URL:'https://n.test'}).name,'n8n');
});
test('the request goes to Google with the key in the header only',async()=>{
 let call;const out=await complete(gemini,[{role:'user',content:'hi'}],{fetch:async(url,init)=>{call={url:String(url),...init};return Response.json({choices:[{message:{content:'hello'}}]})}});
 assert.equal(out,'hello');assert.equal(call.url,'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
 assert.equal(call.headers.Authorization,'Bearer k');
 const body=JSON.parse(call.body);assert.equal(body.model,GEMINI_MODEL);assert.deepEqual(body.messages,[{role:'user',content:'hi'}]);assert.ok(!('key' in body));
});
test('a peak in demand is retried twice before giving up',async()=>{
 const after=n=>{let calls=0;return async()=>++calls>n?Response.json({choices:[{message:{content:'ok'}}]}):new Response('',{status:503})};
 assert.equal(await complete(gemini,[],{fetch:after(2),wait:1}),'ok');await rejects(after(3),'busy');
});
test('failures become codes without leaking the provider response',async()=>{
 await rejects(answer([{error:{code:400,message:'Please pass a valid API key'}}],400),'key');
 await rejects(answer('',429),'limit');await rejects(answer('',404),'model');await rejects(answer('',503),'busy');
 await rejects(answer('not json'),'failed');await rejects(answer({choices:[]}),'empty');
 await rejects(answer({choices:[{finish_reason:'length',message:{}}]}),'long');
 await rejects(async()=>{throw new DOMException('t','TimeoutError')},'timeout');
 await rejects(async()=>{throw new TypeError('network')},'busy');
 assert.equal(errorCode(400,'bad field'),'failed');
 await assert.rejects(complete({...gemini,url:'http://x.test'},[]),e=>e.code==='https');
});
