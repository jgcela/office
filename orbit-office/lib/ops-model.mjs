export const kinds=['question','bug','feature','monitor'];
export const sources=['customer','monitor','internal'];
export const sourceNames={customer:'customer',monitor:'monitoring',internal:'internal'};
export const risk={question:'low',bug:'medium',feature:'high',monitor:'medium'};
export const labels={question:'Question',bug:'Bug',feature:'Improvement',monitor:'Alert',queued:'Queued',working:'In progress',review:'In review',approval:'Needs approval',answered:'Answered',ready:'Development authorized',coding:'In development',pr:'PR to review',closed:'Closed',failed:'Blocked'};
export function parseTicket(input){
 if(!input||typeof input!=='object'||!kinds.includes(input.kind))throw Error('Invalid request type.');
 const message=typeof input.message==='string'?input.message.trim():'';
 if(message.length<8||message.length>3000)throw Error('Write between 8 and 3000 characters.');
 return {kind:input.kind,message};
}
export function validateProduct(input){
 const name=typeof input?.name==='string'?input.name.trim():'',slug=typeof input?.slug==='string'?input.slug.trim():'',repo=typeof input?.repo==='string'?input.repo.trim():'',knowledge=typeof input?.knowledge==='string'?input.knowledge.trim():'';
 if(!name||name.length>80||!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)||repo&&!/^[\w.-]+\/[\w.-]+$/.test(repo)||knowledge.length>12000)throw Error('Check the name, slug, owner/repo repository and documentation (12,000 characters max.).');
 return {name,slug,repo,knowledge,publicIntake:input.publicIntake===true,autoSupport:input.autoSupport===true,autoDev:input.autoDev===true};
}
export function parseDraft(raw){
 const clean=String(raw).trim().replace(/^```(?:json)?\s*|\s*```$/g,'');let obj;try{obj=JSON.parse(clean)}catch{throw Error('Invalid agent output.')}
 if(typeof obj.answer!=='string'||typeof obj.plan!=='string'||typeof obj.evidence!=='string')throw Error('Invalid proposal format.');
 return {answer:obj.answer.slice(0,4500),plan:obj.plan.slice(0,6500),evidence:obj.evidence.slice(0,1500)};
}
export function parseReview(raw){
 let obj;try{obj=JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*|\s*```$/g,''))}catch{throw Error('Invalid QA output.')}
 if(typeof obj.pass!=='boolean'||typeof obj.notes!=='string')throw Error('Invalid review format.');
 return {pass:obj.pass,notes:obj.notes.slice(0,2500)};
}
// Never allow a customer request to grant permission to publish code.
export function nextState(ticket,product,review){
 return ticket.kind==='question'&&product.autoSupport&&review.pass&&ticket.draft?.answer&&ticket.draft?.evidence&&product.knowledge.includes(ticket.draft.evidence)&&ticket.draft.evidence.trim().length>=14?'answered':ticket.kind!=='question'&&product.autoDev&&product.repo&&review.pass?'ready':'approval';
}
export function demoDraft(t,p,tr){
 const fragment=p.knowledge?.split('\n').find(x=>x.trim().length>=14)||'';
 return t.kind==='question'?{answer:fragment?tr('SIMULATION')+' · '+fragment:tr('There is not enough documented information; it needs review.'),plan:tr('Verify against the product documentation.'),evidence:fragment}:{answer:'',plan:tr('SIMULATION · Reproduce the need with synthetic data, define acceptance criteria, prepare an isolated branch and test it. No code has been changed.'),evidence:''};
}
