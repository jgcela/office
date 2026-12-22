export const uid=()=>globalThis.crypto.randomUUID();
export const now=()=>new Date().toISOString();
export const statuses={todo:'Pendiente',working:'En curso',review:'En revisión',done:'Completada',blocked:'Bloqueada'};
export const colors=['#6876dc','#d99179','#4a9c88','#b99855','#9877b7','#5687b0'];
export function agent(name,role,color=colors[0],prompt=''){return {id:uid(),name,role,color,prompt,paused:false,memory:[],messages:[]}}
export function seed(){
 const agents=[agent('Alex','Desarrollo',colors[0],'Diseña soluciones técnicas y código verificable.'),agent('Sofía','Marketing',colors[1],'Redacta contenidos y estrategias de comunicación.'),agent('Lucas','Ventas',colors[2],'Investiga oportunidades y prepara propuestas.'),agent('Clara','Calidad',colors[3],'Revisa resultados y detecta errores.'),agent('Elena','Operaciones',colors[4],'Organiza procesos y entrega planes accionables.'),agent('Daniel','Finanzas',colors[5],'Analiza presupuestos y documenta supuestos.')];
 const tasks=[{id:uid(),title:'Preparar propuesta para colegios piloto',description:'Diseñar un esquema de propuesta comercial para Famitenly.',agentId:agents[2].id,status:'todo',priority:'Alta',created:now(),result:'',review:''},{id:uid(),title:'Plan de contenidos de enero',description:'Proponer ideas para el calendario mensual.',agentId:agents[1].id,status:'todo',priority:'Media',created:now(),result:'',review:''}];
 return {version:1,companies:[{id:uid(),name:'Famitenly',agents,tasks,activity:[]},{id:uid(),name:'Personal',agents:[agent('Elena','Asistente personal',colors[4])],tasks:[],activity:[]}]};
}
export function agentStatus(a,tasks){if(a.paused)return 'Pausado';if(tasks.some(t=>t.agentId===a.id&&t.status==='working'))return 'Trabajando';if(tasks.some(t=>t.agentId===a.id&&t.status==='review'))return 'En revisión';return 'Disponible'}
export function mockResult(a,task,mode){if(mode==='review')return 'SIMULACIÓN · No se ha consultado un modelo. Comprueba que el resultado cumple el objetivo, verifica los datos y documenta las incertidumbres antes de aprobarlo.';return 'SIMULACIÓN · '+a.name+' / '+a.role+'\n\nObjetivo: '+task+'\n\n1. Aclarar alcance y criterios de éxito.\n2. Identificar la información necesaria y elaborar un borrador.\n3. Verificar los datos y someter el resultado a revisión.\n\nEste es un ejemplo de flujo, no trabajo generado por IA.'}
export function log(company,message){return {...company,activity:[{id:uid(),date:now(),message},...company.activity].slice(0,100)}}
