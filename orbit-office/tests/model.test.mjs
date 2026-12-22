import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,agentStatus,log,mockResult} from '../lib/model.mjs';
test('isolated companies and agents',()=>{let d=seed();assert.equal(d.companies.length,2);assert.notEqual(d.companies[0].agents[0].id,d.companies[1].agents[0].id);assert.ok(d.companies[0].tasks.every(t=>d.companies[0].agents.some(a=>a.id===t.agentId)))});
test('status follows actual task lifecycle',()=>{let c=seed().companies[0],a=c.agents[2],t=c.tasks[0];assert.equal(agentStatus(a,c.tasks),'Disponible');t.status='working';assert.equal(agentStatus(a,c.tasks),'Trabajando');t.status='review';assert.equal(agentStatus(a,c.tasks),'En revisión');a.paused=true;assert.equal(agentStatus(a,c.tasks),'Pausado')});
test('activity and simulated output are explicit',()=>{let c=seed().companies[0];assert.equal(log(c,'test').activity[0].message,'test');assert.match(mockResult(c.agents[0],'test','task'),/SIMULACIÓN/)});
