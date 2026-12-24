'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {LangSwitch,useLang} from './lang';
import OfficeApp,{office} from './office-app';
import {migrate} from '../lib/model.mjs';
const local=()=>{try{const s=localStorage.getItem('orbit-v1');return s?migrate(JSON.parse(s)):null}catch{return null}};
export default function Entry(){
 const {tr}=useLang();
 const [session,setSession]=useState(null),[checking,setChecking]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function enter(token,returning=false){
  const mine=local();
  try{const j=await office(token);setSession({token,initial:mine||migrate(j.state||j.seed),seeded:!mine})}
  // Con sesión ya abierta y copia local se puede seguir sin conexión: se guardará al volver.
  catch(e){if(returning&&mine&&e.status!==401){setSession({token,initial:mine,seeded:false});return}setError(e.status===401?(returning?'Your session has expired. Enter the password again.':'That password is not correct'):'Access can’t be checked right now. Try again in a moment.');if(e.status===401)forget();return}
  try{localStorage.setItem('orbit-token',token);sessionStorage.removeItem('orbit-token')}catch{}
 }
 function forget(){try{sessionStorage.removeItem('orbit-token');localStorage.removeItem('orbit-token')}catch{}}
 useEffect(()=>{let t='';try{t=localStorage.getItem('orbit-token')||sessionStorage.getItem('orbit-token')||''}catch{}(t?enter(t,true):Promise.resolve()).finally(()=>setChecking(false))},[]);
 async function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');await enter(String(f.get('password')).trim());setBusy(false)}
 if(session)return <OfficeApp {...session} onLeave={()=>{forget();setError('');setSession(null)}}/>;
 if(checking)return <div className="loading">{tr('Opening the office…')}</div>;
 return <main className="entry"><h1>Orbit Office</h1><p>{tr('Hand work to your AI agents and review what they deliver')}</p>
  <form onSubmit={submit}><input type="hidden" name="username" autoComplete="username" value="admin" readOnly/><label>{tr('Password')}<input name="password" type="password" autoComplete="current-password" required autoFocus aria-describedby="entry-error"/></label><p className="hint">{tr('Only the first time on each device')}</p><p id="entry-error" className="error" role="alert">{error&&tr(error)}</p><button className="primary" disabled={busy}>{tr(busy?'Checking…':'Enter')}</button></form>
  <div className="entry-demo"><p>{tr('Just want to see it?')}</p><Link className="secondary" href="/demo">{tr('Open the demo')}</Link></div><LangSwitch/></main>
}
