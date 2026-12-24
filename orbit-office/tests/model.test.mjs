import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,agentStatus,log,mockResult,migrate,profiles} from '../lib/model.mjs';
test('isolated companies and agents',()=>{let d=seed();assert.equal(d.companies.length,2);assert.notEqual(d.companies[0].agents[0].id,d.companies[1].agents[0].id);assert.ok(d.companies[0].tasks.every(t=>d.companies[0].agents.some(a=>a.id===t.agentId)))});
test('status follows actual task lifecycle',()=>{let c=seed().companies[0],t=c.tasks[0],a=c.agents.find(a=>a.id===t.agentId);assert.equal(agentStatus(a,c.tasks),'Disponible');t.status='working';assert.equal(agentStatus(a,c.tasks),'Trabajando');t.status='review';assert.equal(agentStatus(a,c.tasks),'En revisión');a.paused=true;assert.equal(agentStatus(a,c.tasks),'Pausado')});
test('activity and simulated output are explicit',()=>{let c=seed().companies[0];assert.equal(log(c,'test').activity[0].message,'test');assert.match(mockResult(c.agents[0],'test','task'),/SIMULACIÓN/)});

test('new team has fourteen software development specialists',()=>{const c=seed().companies[0];assert.equal(c.agents.length,14);assert.ok(c.agents.some(a=>a.role.includes('UX/UI')));assert.ok(c.agents.some(a=>a.role.includes('Security')))});
test('migration preserves custom profiles and existing messages',()=>{const d={version:1,companies:[{name:'Famitenly',agents:[{id:'a',name:'Alex',role:'Desarrollo',prompt:'Diseña soluciones técnicas y código verificable.',messages:[{text:'previous'}]},{id:'b',name:'Custom',role:'Design',prompt:'custom'}],tasks:[],activity:[]}]};const m=migrate(d);assert.equal(m.companies[0].agents[0].role,'Frontend Engineer');assert.equal(m.companies[0].agents[0].messages[0].text,'previous');assert.equal(m.companies[0].agents[1].prompt,'custom');assert.equal(m.version,3)});
