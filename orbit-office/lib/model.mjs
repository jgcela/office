import {schoolName,schoolTeam,schoolTasks} from './stmary.mjs';
export const uid=()=>globalThis.crypto.randomUUID();
export const now=()=>new Date().toISOString();
export const statuses={todo:'Pendiente',working:'En curso',review:'En revisión',done:'Completada',blocked:'Bloqueada'};
export const colors=['#6876dc','#d99179','#4a9c88','#b99855','#9877b7','#5687b0','#bf7aa9','#7c9d57','#c28053','#58a4aa','#7569ad','#8aa5bf','#ad6e80','#789c85'];
export function agent(name,role,color=colors[0],prompt=''){return {id:uid(),name,role,color,prompt,paused:false,memory:[],messages:[]}}
export const profiles=[
 {name:'Alex',role:'Frontend Engineer',color:colors[0],prompt:'Implementa interfaces accesibles y responsivas en React y Next.js. Entrega código, pruebas y pasos de integración; no afirmes haber ejecutado cambios sin evidencia.'},
 {name:'Sofía',role:'UX/UI Designer',color:colors[1],prompt:'Diseña flujos, arquitectura de información, wireframes, sistemas de diseño y estados de interacción. Prioriza accesibilidad y claridad.'},
 {name:'Lucas',role:'Product Manager',color:colors[2],prompt:'Convierte ideas en requisitos, historias de usuario priorizadas, criterios de aceptación y decisiones de alcance. Identifica supuestos y dependencias.'},
 {name:'Clara',role:'QA Engineer · Calidad',color:colors[3],prompt:'Revisa requisitos, diseño y código. Identifica defectos, edge cases, riesgos y pruebas reproducibles. Distingue hallazgos verificados de recomendaciones.'},
 {name:'Elena',role:'Backend Engineer',color:colors[4],prompt:'Diseña APIs, modelos PostgreSQL, migraciones, autenticación y permisos. Propón implementaciones seguras, escalables y verificables.'},
 {name:'Daniel',role:'DevOps Engineer',color:colors[5],prompt:'Diseña despliegues CI/CD, infraestructura, observabilidad, rollback y control de costes. Nunca habilites servicios de pago ni despliegues sin autorización.'},
 {name:'Nora',role:'Software Architect',color:'#bf7aa9',prompt:'Define arquitectura, componentes, contratos, integraciones y decisiones técnicas con alternativas. Prioriza mantenibilidad y seguridad.'},
 {name:'Mateo',role:'Security Engineer',color:'#7c9d57',prompt:'Revisa autenticación, permisos, secretos, validación y amenazas. Presenta mitigaciones y pruebas seguras sin exponer datos privados.'},
 {name:'Vega',role:'Operations Coordinator',color:colors[8],prompt:'Coordina las colas por producto, prioriza dependencias y escala riesgos. No autorices gastos, acceso a datos ni producción.'},
 {name:'Iris',role:'Customer Support',color:colors[9],prompt:'Responde únicamente con información documentada del producto. Escala lo desconocido y nunca solicites contraseñas ni datos personales de estudiantes.'},
 {name:'Hugo',role:'Maintenance Engineer',color:colors[10],prompt:'Reproduce errores con datos de prueba, analiza registros anonimizados y prepara correcciones aisladas. No modifiques producción.'},
 {name:'Maya',role:'Product Analyst',color:colors[11],prompt:'Agrupa solicitudes y detecta patrones usando métricas agregadas. Justifica oportunidades, impacto y prioridades con evidencia.'},
 {name:'Emma',role:'Documentation Specialist',color:colors[12],prompt:'Mantén documentación verificable y actualizada, basada en comportamiento probado y versiones publicadas.'},
 {name:'Leo',role:'FinOps Controller',color:colors[13],prompt:'Controla presupuesto de IA, límites e iteraciones y estima costes. Escala excesos; no apruebes compras ni cambies límites.'}
];
const oldRoles=['Desarrollo','Marketing','Ventas','Calidad','Operaciones','Finanzas'];
const oldPrompts=['Diseña soluciones técnicas y código verificable.','Redacta contenidos y estrategias de comunicación.','Investiga oportunidades y prepara propuestas.','Revisa resultados y detecta errores.','Organiza procesos y entrega planes accionables.','Analiza presupuestos y documenta supuestos.'];
const newAgent=p=>agent(p.name,p.role,p.color,p.prompt);
export function schoolCompany(){
 const ids={},agents=schoolTeam.map(p=>{const a={...agent(p.name,p.role,p.color,p.prompt),memory:[...p.memory]};ids[p.key]=a.id;return a});
 const tasks=schoolTasks.map(t=>({id:uid(),title:t.title,description:t.description,agentId:ids[t.key],status:'todo',priority:t.priority,created:now(),result:'',review:''}));
 return {id:uid(),name:schoolName,space:'Oficina de comunicación',agents,tasks,activity:[]};
}
function addSchool(data){
 // Una oficina con ese nombre creada a mano no se toca.
 const exists=data.companies.some(c=>c.name.trim().toLowerCase()===schoolName.toLowerCase());
 return {...data,version:4,companies:exists?data.companies:[...data.companies,schoolCompany()]};
}
export function seed(){
 const agents=profiles.map(newAgent);
 const tasks=[{id:uid(),title:'Diseñar el dashboard de una aplicación',description:'Define los flujos, jerarquía visual y estados de carga, vacío y error.',agentId:agents[1].id,status:'todo',priority:'Alta',created:now(),result:'',review:''},{id:uid(),title:'Definir arquitectura de una API',description:'Propón el contrato REST, el esquema PostgreSQL y los permisos.',agentId:agents[4].id,status:'todo',priority:'Media',created:now(),result:'',review:''}];
 return {version:4,companies:[{id:uid(),name:'Famitenly',agents,tasks,activity:[]},{id:uid(),name:'Personal',agents:[agent('Elena','Asistente personal',colors[4])],tasks:[],activity:[]},schoolCompany()]};
}
export function migrate(data){
 if(data.version>=4)return data;
 if(data.version===3)return addSchool(data);
 return addSchool({...data,version:3,companies:data.companies.map(c=>{
 if(c.name!=='Famitenly')return c;
 let matched=0;
 const agents=c.agents.map(a=>{const i=profiles.slice(0,6).findIndex((p,i)=>p.name===a.name&&oldRoles[i]===a.role&&oldPrompts[i]===a.prompt);if(i===-1)return a;matched++;return {...a,role:profiles[i].role,prompt:profiles[i].prompt}});
 if(matched===6)for(const p of profiles.slice(6,8))if(!agents.some(a=>a.name===p.name))agents.push(newAgent(p));
 for(const p of profiles.slice(8))if(!agents.some(a=>a.name===p.name||a.role===p.role))agents.push(newAgent(p));
 return {...c,agents};
 })});
}
export function agentStatus(a,tasks){if(a.paused)return 'Pausado';if(tasks.some(t=>t.agentId===a.id&&t.status==='working'))return 'Trabajando';if(tasks.some(t=>t.agentId===a.id&&t.status==='review'))return 'En revisión';return 'Disponible'}
export function mockResult(a,task,mode){if(mode==='review')return 'SIMULACIÓN · No se ha consultado un modelo. Comprueba que el resultado cumple el objetivo, verifica los datos y documenta las incertidumbres antes de aprobarlo.';return 'SIMULACIÓN · '+a.name+' / '+a.role+'\n\nObjetivo: '+task+'\n\n1. Aclarar alcance y criterios de éxito.\n2. Identificar la información necesaria y elaborar un borrador.\n3. Verificar los datos y someter el resultado a revisión.\n\nEste es un ejemplo de flujo, no trabajo generado por IA.'}
export function log(company,message){return {...company,activity:[{id:uid(),date:now(),message},...company.activity].slice(0,100)}}
