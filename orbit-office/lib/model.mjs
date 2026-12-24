export const uid=()=>globalThis.crypto.randomUUID();
export const now=()=>new Date().toISOString();
export const statuses={todo:'To do',working:'In progress',review:'In review',done:'Done',blocked:'Blocked'};
export const agentStates={paused:'Paused',working:'Working',review:'In review',available:'Available'};
// Los valores guardados siguen en español para no migrar las oficinas que ya existen; solo se traduce la etiqueta.
export const priorities={Media:'Medium',Alta:'High',Baja:'Low'};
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
export const newAgent=p=>agent(p.name,p.role,p.color,p.prompt);
export function migrate(data){
 if(data.version>=4)return data;
 if(data.version===3)return {...data,version:4};
 return {...data,version:4,companies:data.companies.map(c=>{
 if(c.name!=='Famitenly')return c;
 let matched=0;
 const agents=c.agents.map(a=>{const i=profiles.slice(0,6).findIndex((p,i)=>p.name===a.name&&oldRoles[i]===a.role&&oldPrompts[i]===a.prompt);if(i===-1)return a;matched++;return {...a,role:profiles[i].role,prompt:profiles[i].prompt}});
 if(matched===6)for(const p of profiles.slice(6,8))if(!agents.some(a=>a.name===p.name))agents.push(newAgent(p));
 for(const p of profiles.slice(8))if(!agents.some(a=>a.name===p.name||a.role===p.role))agents.push(newAgent(p));
 return {...c,agents};
 })};
}
export function agentStatus(a,tasks){if(a.paused)return 'paused';if(tasks.some(t=>t.agentId===a.id&&t.status==='working'))return 'working';if(tasks.some(t=>t.agentId===a.id&&t.status==='review'))return 'review';return 'available'}
export function mockResult(a,task,mode,tr){if(mode==='review')return tr('SIMULATION · No model was consulted. Check that the result meets the goal, verify the data and document any uncertainty before approving it.');return [tr('SIMULATION')+' · '+a.name+' / '+a.role,tr('Goal: {task}',{task}),tr('1. Clarify the scope and success criteria.')+'\n'+tr('2. Identify the information needed and prepare a draft.')+'\n'+tr('3. Verify the data and submit the result for review.'),tr('This is an example of the workflow, not work generated by AI.')].join('\n\n')}
// Se guarda la frase en inglés con sus datos aparte, para mostrar el historial en el idioma de quien lo lee.
export function log(company,message,params){return {...company,activity:[{id:uid(),date:now(),message,params},...company.activity].slice(0,100)}}
