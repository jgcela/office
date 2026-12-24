'use client';
import {useLang} from './lang';
import {agentStates} from '../lib/model.mjs';
import {CloudAlert,CloudCheck,CloudOff,CloudUpload,LampDesk,Pause} from 'lucide-react';
export const icon={size:16,strokeWidth:1.5,'aria-hidden':true};
export function Avatar({a,size=32}){return <span className="avatar" style={{width:size,height:size}} aria-hidden="true">{a?.name?.slice(0,2)||'?'}</span>}
// La lámpara de la mesa: encendida solo cuando el agente trabaja. El ámbar no se usa para nada más.
export function State({state}){const {tr}=useLang(),Icon=state==='paused'?Pause:LampDesk;return <span className={'state '+(state==='working'?'on':'')}><Icon {...icon}/>{tr(agentStates[state])}</span>}
const time=(t,tag)=>new Date(t).toLocaleTimeString(tag,{hour:'2-digit',minute:'2-digit'});
const cloudText=(c,{tr,tag})=>({off:tr('Only in this browser'),saving:tr('Saving…'),pending:tr('Saving…'),saved:tr('Saved to Neon · {time}',{time:time(c.at,tag)}),offline:tr('No connection to Neon · will retry'),conflict:tr('There are two different versions'),auth:tr('The password has changed'),error:tr('Could not save')+(c.detail?': '+tr(c.detail):'')}[c.state]);
export function CloudState({c,text}){const lang=useLang(),Icon={off:CloudOff,saved:CloudCheck,saving:CloudUpload,pending:CloudUpload}[c.state]||CloudAlert;return <span className={'cloud '+(Icon===CloudAlert?'alert':'')} role="status"><Icon {...icon}/>{text||cloudText(c,lang)}</span>}
// Los perfiles pueden empezar con reglas comunes; en las listas interesa solo lo propio del puesto.
export const job=prompt=>(prompt||'').split(/Tu puesto:\s*/).pop().trim();
