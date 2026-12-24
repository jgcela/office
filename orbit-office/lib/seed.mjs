// Oficina inicial del administrador. Solo se importa en el servidor: no debe llegar al navegador de un visitante.
import {agent,colors,newAgent,now,profiles,uid} from './model.mjs';
import {schoolName,schoolTeam,schoolTasks} from './stmary.mjs';
export function schoolCompany(){
 const ids={},agents=schoolTeam.map(p=>{const a={...agent(p.name,p.role,p.color,p.prompt),memory:[...p.memory]};ids[p.key]=a.id;return a});
 const tasks=schoolTasks.map(t=>({id:uid(),title:t.title,description:t.description,agentId:ids[t.key],status:'todo',priority:t.priority,created:now(),result:'',review:''}));
 return {id:uid(),name:schoolName,space:'Oficina de comunicación',agents,tasks,activity:[]};
}
export function seed(){
 const agents=profiles.map(newAgent);
 const tasks=[{id:uid(),title:'Diseñar el dashboard de una aplicación',description:'Define los flujos, jerarquía visual y estados de carga, vacío y error.',agentId:agents[1].id,status:'todo',priority:'Alta',created:now(),result:'',review:''},{id:uid(),title:'Definir arquitectura de una API',description:'Propón el contrato REST, el esquema PostgreSQL y los permisos.',agentId:agents[4].id,status:'todo',priority:'Media',created:now(),result:'',review:''}];
 return {version:4,companies:[{id:uid(),name:'Famitenly',agents,tasks,activity:[]},{id:uid(),name:'Personal',agents:[agent('Elena','Asistente personal',colors[4])],tasks:[],activity:[]},schoolCompany()]};
}
