import test from 'node:test';
import assert from 'node:assert/strict';
import {nextState,parseTicket,validateProduct,parseDraft,parseReview} from '../lib/ops-model.mjs';
const p={knowledge:'The portal supports password resets.',autoSupport:true,autoDev:true,repo:'owner/project'};
const t={kind:'question',draft:{answer:'Use password reset.',evidence:'The portal supports password resets.'}};
test('support needs verified evidence and positive QA',()=>{assert.equal(nextState(t,p,{pass:true}),'answered');assert.equal(nextState(t,p,{pass:false}),'approval');assert.equal(nextState({...t,draft:{...t.draft,evidence:'invented'}},p,{pass:true}),'approval');assert.equal(nextState(t,{...p,autoSupport:false},{pass:true}),'approval')});
test('development requires repo, owner opt-in and QA; never merges',()=>{const bug={kind:'bug'};assert.equal(nextState(bug,p,{pass:true}),'ready');assert.equal(nextState(bug,{...p,autoDev:false},{pass:true}),'approval');assert.equal(nextState(bug,{...p,repo:''},{pass:true}),'approval');assert.equal(nextState(bug,p,{pass:false}),'approval')});
test('input validation and model output',()=>{assert.throws(()=>parseTicket({kind:'deploy',message:'deploy immediately'}));assert.throws(()=>validateProduct({name:'Test',slug:'test',repo:'../bad/repo'}));assert.throws(()=>parseReview('{"pass":"true"}'));assert.throws(()=>parseDraft('{}'));assert.equal(validateProduct({name:'Test',slug:'test'}).autoDev,false)});
