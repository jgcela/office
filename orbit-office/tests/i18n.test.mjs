import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import es from '../lib/es.mjs';
import {defaultLang,pickLang,translator} from '../lib/i18n.mjs';
import {agentStates,log,mockResult,priorities,statuses} from '../lib/model.mjs';
import {labels,sourceNames} from '../lib/ops-model.mjs';
import {demoOffice} from '../lib/demo.mjs';
const root=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8');
const ui=readdirSync(new URL('app/',root),{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>'app/'+f.replaceAll('\\','/'));
const literals=s=>[...s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m=>m[1].replaceAll('\\n','\n'));
// Contenido de cada llamada fn(…), respetando paréntesis y cadenas.
function calls(source,fn){const out=[];for(const m of source.matchAll(new RegExp('(?<![\\w.])'+fn+'\\(','g'))){let i=m.index+m[0].length,depth=1,quote=false;const from=i;for(;depth&&i<source.length;i++){const c=source[i];if(c==='\\')i++;else if(c==="'")quote=!quote;else if(!quote&&c==='(')depth++;else if(!quote&&c===')')depth--}out.push(source.slice(from,i-1))}return out}
// Dentro de tr(…) también hay comparaciones ('company', 'todo'): no son textos.
const shown=call=>literals(call.replace(/[=!]==?\s*'[^']*'/g,'').replace(/,\s*\{[\s\S]*$/,''));
test('English is the default and unknown languages fall back to it',()=>{assert.equal(defaultLang,'en');for(const x of [undefined,'','fr','constructor'])assert.equal(pickLang(x),'en');assert.equal(pickLang('es'),'es');assert.equal(translator('en')('Tasks'),'Tasks');assert.equal(translator('es')('Tasks'),'Tareas')});
test('every interface text and server error has a Spanish translation',()=>{
 const missing=[];
 for(const f of [...ui,'lib/model.mjs','lib/ops-model.mjs','lib/card.mjs']){const s=read(f);
  for(const call of calls(s,'tr'))for(const k of shown(call))if(!(k in es))missing.push(f+': '+k);
  for(const m of s.matchAll(/log\((?:c|\{[^}]*\}),'([^']+)'/g))if(!(m[1] in es))missing.push(f+': '+m[1]);
  if(!/tick|worker/.test(f))for(const m of s.matchAll(/error:'([^']+)'/g))if(!(m[1] in es))missing.push(f+': '+m[1]);
 }
 for(const map of [statuses,agentStates,priorities,labels,sourceNames])for(const k of Object.values(map))if(!(k in es))missing.push(k);
 assert.deepEqual(missing,[]);
});
test('the dictionary has no leftovers and keeps every placeholder',()=>{
 const source=[...ui,'lib/model.mjs','lib/ops-model.mjs','lib/card.mjs'].map(read).join('\n').replaceAll('\\n','\n');
 const slots=s=>(s.match(/\{\w+\}/g)||[]).sort();
 for(const [k,v] of Object.entries(es)){assert.ok(source.includes("'"+k+"'"),'unused: '+k);assert.deepEqual(slots(v),slots(k),k)}
});
test('no Spanish text is left in the interface code',()=>{for(const f of ui){const code=read(f).replace(/^\s*\/\/.*$/gm,'').replaceAll('Café Alameda','').replaceAll('cafés','');assert.doesNotMatch(code,/[áéíóúñ¿¡]/i,f)}});
test('activity is shown in the reader’s language; older entries stay as written',()=>{
 const entry=log({activity:[]},'{name} started {task}',{name:'Vera',task:'Plan {name}'}).activity[0];
 assert.equal(translator('en')(entry.message,entry.params),'Vera started Plan {name}');assert.equal(translator('es')(entry.message,entry.params),'Vera inició Plan {name}');
 assert.equal(translator('en')('Vera inició Plan',undefined),'Vera inició Plan');
});
test('simulated work is marked as such in both languages',()=>{const a={name:'Vera',role:'QA'};for(const mode of ['task','chat','review']){assert.match(mockResult(a,'x',mode,translator('en')),/^SIMULATION/);assert.match(mockResult(a,'x',mode,translator('es')),/^SIMULACIÓN/)}});
test('the demo office is the same in both languages',()=>{
 const shape=lang=>{const c=demoOffice(lang).companies[0];return {agents:c.agents.map(a=>[a.name,a.color,a.memory.length]),tasks:c.tasks.map(t=>[c.agents.find(a=>a.id===t.agentId).name,t.status,t.priority,!!t.result,!!t.review])}};
 assert.deepEqual(shape('en'),shape('es'));
 // La revisión busca a quien lleve la calidad.
 for(const lang of ['en','es'])assert.equal(demoOffice(lang).companies[0].agents.find(a=>/calidad|quality/i.test(a.role)).name,'Samuel');
});
