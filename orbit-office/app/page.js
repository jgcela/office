'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import OfficeApp,{office} from './office-app';
import {migrate} from '../lib/model.mjs';
const local=()=>{try{const s=localStorage.getItem('orbit-v1');return s?migrate(JSON.parse(s)):null}catch{return null}};
export default function Entry(){
 const [session,setSession]=useState(null),[checking,setChecking]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function enter(token,returning=false){
  const mine=local();
  try{const j=await office(token);setSession({token,initial:mine||migrate(j.state||j.seed),seeded:!mine})}
  // Con sesión ya abierta y copia local se puede seguir sin conexión: se guardará al volver.
  catch(e){if(returning&&mine&&e.status!==401){setSession({token,initial:mine,seeded:false});return}setError(e.status===401?(returning?'La sesión ha caducado. Vuelve a escribir la contraseña.':'Esa contraseña no es correcta'):'No se puede comprobar el acceso ahora. Inténtalo en un momento.');if(e.status===401)forget();return}
  try{localStorage.setItem('orbit-token',token);sessionStorage.removeItem('orbit-token')}catch{}
 }
 function forget(){try{sessionStorage.removeItem('orbit-token');localStorage.removeItem('orbit-token')}catch{}}
 useEffect(()=>{let t='';try{t=localStorage.getItem('orbit-token')||sessionStorage.getItem('orbit-token')||''}catch{}(t?enter(t,true):Promise.resolve()).finally(()=>setChecking(false))},[]);
 async function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');await enter(String(f.get('password')).trim());setBusy(false)}
 if(session)return <OfficeApp {...session} onLeave={()=>{forget();setError('');setSession(null)}}/>;
 if(checking)return <div className="loading">Abriendo la oficina…</div>;
 return <main className="entry"><h1>Orbit Office</h1><p>Reparte trabajo a tus agentes de IA y revisa lo que entregan</p>
  <form onSubmit={submit}><input type="hidden" name="username" autoComplete="username" value="admin" readOnly/><label>Contraseña<input name="password" type="password" autoComplete="current-password" required autoFocus aria-describedby="entry-error"/></label><p className="hint">Solo la primera vez en cada dispositivo</p><p id="entry-error" className="error" role="alert">{error}</p><button className="primary" disabled={busy}>{busy?'Comprobando…':'Entrar'}</button></form>
  <div className="entry-demo"><p>¿Solo quieres verla?</p><Link className="secondary" href="/demo">Abrir la demo</Link></div></main>
}
