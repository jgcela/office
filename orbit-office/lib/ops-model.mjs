export const kinds=['question','bug','feature','monitor'];
export const sources=['customer','monitor','internal'];
export const risk={question:'low',bug:'medium',feature:'high',monitor:'medium'};
export const labels={question:'Consulta',bug:'Incidencia',feature:'Mejora',monitor:'Alerta',queued:'En cola',working:'En curso',review:'En revisión',approval:'Requiere aprobación',answered:'Respondida',ready:'Desarrollo autorizado',coding:'En desarrollo',pr:'PR para revisar',closed:'Cerrada',failed:'Bloqueada'};
export function parseTicket(input){
 if(!input||typeof input!=='object'||!kinds.includes(input.kind))throw Error('Tipo de solicitud inválido.');
 const message=typeof input.message==='string'?input.message.trim():'';
 if(message.length<8||message.length>3000)throw Error('Escribe entre 8 y 3000 caracteres.');
 return {kind:input.kind,message};
}
export function validateProduct(input){
 const name=typeof input?.name==='string'?input.name.trim():'',slug=typeof input?.slug==='string'?input.slug.trim():'',repo=typeof input?.repo==='string'?input.repo.trim():'',knowledge=typeof input?.knowledge==='string'?input.knowledge.trim():'';
 if(!name||name.length>80||!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)||repo&&!/^[\w.-]+\/[\w.-]+$/.test(repo)||knowledge.length>12000)throw Error('Revisa nombre, slug, repositorio owner/repo y documentación (máx. 12.000 caracteres).');
 return {name,slug,repo,knowledge,publicIntake:input.publicIntake===true,autoSupport:input.autoSupport===true,autoDev:input.autoDev===true};
}
export function parseDraft(raw){
 const clean=String(raw).trim().replace(/^```(?:json)?\s*|\s*```$/g,'');let obj;try{obj=JSON.parse(clean)}catch{throw Error('Salida del agente no válida.')}
 if(typeof obj.answer!=='string'||typeof obj.plan!=='string'||typeof obj.evidence!=='string')throw Error('Formato de propuesta inválido.');
 return {answer:obj.answer.slice(0,4500),plan:obj.plan.slice(0,6500),evidence:obj.evidence.slice(0,1500)};
}
export function parseReview(raw){
 let obj;try{obj=JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*|\s*```$/g,''))}catch{throw Error('Salida de QA no válida.')}
 if(typeof obj.pass!=='boolean'||typeof obj.notes!=='string')throw Error('Formato de revisión inválido.');
 return {pass:obj.pass,notes:obj.notes.slice(0,2500)};
}
// Never allow a customer request to grant permission to publish code.
export function nextState(ticket,product,review){
 return ticket.kind==='question'&&product.autoSupport&&review.pass&&ticket.draft?.answer&&ticket.draft?.evidence&&product.knowledge.includes(ticket.draft.evidence)&&ticket.draft.evidence.trim().length>=14?'answered':ticket.kind!=='question'&&product.autoDev&&product.repo&&review.pass?'ready':'approval';
}
export function demoDraft(t,p){
 const fragment=p.knowledge?.split('\n').find(x=>x.trim().length>=14)||'';
 return t.kind==='question'?{answer:fragment?'SIMULACIÓN · '+fragment:'No hay información documentada suficiente; requiere revisión.',plan:'Verificar con documentación del producto.',evidence:fragment}:{answer:'',plan:'SIMULACIÓN · Reproducir la necesidad con datos sintéticos, definir criterios de aceptación, preparar una rama aislada y probarla. No se ha modificado código.',evidence:''};
}
