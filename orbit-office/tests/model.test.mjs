import test from 'node:test';
import assert from 'node:assert/strict';
import {agentStatus,log,mockResult,migrate,profiles} from '../lib/model.mjs';
import {seed} from '../lib/seed.mjs';
import {demoOffice} from '../lib/demo.mjs';
import {translator} from '../lib/i18n.mjs';
import {readFileSync} from 'node:fs';
test('isolated companies and agents',()=>{let d=seed();assert.equal(d.companies.length,3);assert.notEqual(d.companies[0].agents[0].id,d.companies[1].agents[0].id);assert.ok(d.companies[0].tasks.every(t=>d.companies[0].agents.some(a=>a.id===t.agentId)))});
test('status follows actual task lifecycle',()=>{let c=seed().companies[0],t=c.tasks[0],a=c.agents.find(a=>a.id===t.agentId);assert.equal(agentStatus(a,c.tasks),'available');t.status='working';assert.equal(agentStatus(a,c.tasks),'working');t.status='review';assert.equal(agentStatus(a,c.tasks),'review');a.paused=true;assert.equal(agentStatus(a,c.tasks),'paused')});
test('activity and simulated output are explicit',()=>{let c=seed().companies[0];assert.equal(log(c,'test').activity[0].message,'test');assert.match(mockResult(c.agents[0],'test','task',translator('es')),/SIMULACIÓN/)});

test('new team has fourteen software development specialists',()=>{const c=seed().companies[0];assert.equal(c.agents.length,14);assert.ok(c.agents.some(a=>a.role.includes('UX/UI')));assert.ok(c.agents.some(a=>a.role.includes('Security')))});
test('migration preserves custom profiles and existing messages',()=>{const d={version:1,companies:[{name:'Famitenly',agents:[{id:'a',name:'Alex',role:'Desarrollo',prompt:'Diseña soluciones técnicas y código verificable.',messages:[{text:'previous'}]},{id:'b',name:'Custom',role:'Design',prompt:'custom'}],tasks:[],activity:[]}]};const m=migrate(d);assert.equal(m.companies[0].agents[0].role,'Frontend Engineer');assert.equal(m.companies[0].agents[0].messages[0].text,'previous');assert.equal(m.companies[0].agents[1].prompt,'custom');assert.equal(m.version,4)});

test('v3 data keeps everything and moves to v4',()=>{const d={version:3,companies:[{id:'f',name:'Famitenly',agents:[{id:'x',messages:[{text:'hola'}]}],tasks:[{id:'t'}],activity:[]}]};const m=migrate(d);assert.equal(m.version,4);assert.deepEqual(m.companies,d.companies);assert.equal(migrate(m),m)});
test('school team: eight agents, valid task owners, quality reviewer',()=>{const c=seed().companies.find(c=>c.name==='St Mary School');assert.equal(c.agents.length,8);assert.equal(new Set(c.agents.map(a=>a.color)).size,8);assert.ok(c.tasks.every(t=>c.agents.some(a=>a.id===t.agentId)));assert.equal(c.agents.find(a=>/calidad|quality/i.test(a.role)).name,'Inés');assert.ok(c.agents.every(a=>a.memory.length&&a.prompt.includes('menores')))});
test('demo is a fictional company with nothing from the real offices',()=>{for(const lang of ['en','es']){const d=demoOffice(lang),text=JSON.stringify(d);assert.equal(d.companies.length,1);assert.doesNotMatch(text,/st\.? ?mary|famitenly|messenger|facts|flocknote|littleton/i);const c=d.companies[0];assert.ok(c.tasks.every(t=>c.agents.some(a=>a.id===t.agentId)));assert.deepEqual([...new Set(c.tasks.map(t=>t.status))].sort(),['done','review','todo'])}});
test('private seed is imported only by the server',()=>{for(const f of ['app/office-app.js','app/page.js','app/demo/page.js','app/operations.js','app/office3d.js','app/ui.js','lib/model.mjs','lib/demo.mjs','lib/sync.mjs','lib/i18n.mjs','lib/es.mjs','app/lang.js'])assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/stmary\.mjs|seed\.mjs/)});
