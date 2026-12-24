'use client';
import {CloudAlert,CloudCheck,CloudOff,CloudUpload,LampDesk,Pause} from 'lucide-react';
export const icon={size:16,strokeWidth:1.5,'aria-hidden':true};
export function Avatar({a,size=32}){return <span className="avatar" style={{width:size,height:size}} aria-hidden="true">{a?.name?.slice(0,2)||'?'}</span>}
// La lámpara de la mesa: encendida solo cuando el agente trabaja. El ámbar no se usa para nada más.
export function State({state}){const Icon=state==='Pausado'?Pause:LampDesk;return <span className={'state '+(state==='Trabajando'?'on':'')}><Icon {...icon}/>{state}</span>}
const time=t=>new Date(t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
export const cloudText=c=>({off:'Solo en este navegador',saving:'Guardando…',pending:'Guardando…',saved:'Guardado en Neon · '+time(c.at),offline:'Sin conexión con Neon · se reintentará',conflict:'Hay dos versiones distintas',auth:'La contraseña ha cambiado',error:'No se pudo guardar'+(c.detail?': '+c.detail:'')}[c.state]);
export function CloudState({c,text}){const Icon={off:CloudOff,saved:CloudCheck,saving:CloudUpload,pending:CloudUpload}[c.state]||CloudAlert;return <span className={'cloud '+(Icon===CloudAlert?'alert':'')} role="status"><Icon {...icon}/>{text||cloudText(c)}</span>}
// Los perfiles pueden empezar con reglas comunes; en las listas interesa solo lo propio del puesto.
export const job=prompt=>(prompt||'').split(/Tu puesto:\s*/).pop().trim();
