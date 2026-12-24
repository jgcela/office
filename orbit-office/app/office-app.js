'use client';
import {useEffect,useRef,useState} from 'react';
import {agent,agentStatus,colors,log,migrate,mockResult,now,statuses,uid} from '../lib/model.mjs';
const tabs=[['office',LayoutGrid,'Oficina'],['tasks',ListChecks,'Tareas'],['team',Users,'Equipo'],['ops',Inbox,'Operaciones'],['activity',History,'Actividad'],['settings',Settings,'Configuración']];
import {ArrowUp,Check,History,Inbox,LayoutGrid,ListChecks,LogOut,Pause,Pencil,Play,Plus,Settings,Users,X} from 'lucide-react';
import {createSync} from '../lib/sync.mjs';
import {Avatar,CloudState,State,icon,job} from './ui';
import Office3D from './office3d';
import Operations from './operations';
const date=d=>new Date(d).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const failure=(message,status)=>Object.assign(Error(message),{status});
export async function office(token,init){let r,j;try{r=await fetch('/api/office',{...init,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});j=await r.json()}catch{throw failure('Sin conexión',0)}if(!r.ok)throw failure(j.error,r.status);return j}
function Office(props){return <Office3D {...props}/>;}
export default function OfficeApp({guest=false,initial,seeded=false,token='',onLeave,onReset}){
 const [activeAgent,setActiveAgent]=useState(null),[data,setData]=useState(null),[companyId,setCompanyId]=useState(''),[selected,setSelected]=useState(''),[tab,setTab]=useState('office'),[panel,setPanel]=useState('chat'),[modal,setModal]=useState(null),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[config,setConfig]=useState({}),[mode,setMode]=useState('demo'),[cloud,setCloud]=useState({state:'off'}),[filter,setFilter]=useState('all');
 const initialized=useRef(false), running=useRef(false), engine=useRef(null);
 function adoptOffice(d){const from=view.current;const c=d.companies.find(c=>c.id===from.companyId)||d.companies.find(c=>c.name===from.name)||d.companies[0];setData(d);setCompanyId(c.id);setSelected(x=>c.agents.some(a=>a.id===x)?x:c.agents[0]?.id||'')}
 const view=useRef({});
 useEffect(()=>{
  const d=initial;d.companies.forEach(c=>c.tasks.forEach(t=>{if(t.status==='working')t.status='blocked'}));
  setData(d);setCompanyId(d.companies[0].id);setSelected(d.companies[0].agents[0]?.id||'');initialized.current=true;
  if(guest)return;
  const e=createSync({api:{load:async()=>{const j=await office(token);return {enabled:j.enabled!==false,state:j.state,revision:j.revision}},save:(state,revision,options)=>{const body=JSON.stringify({state,revision});return office(token,{method:'PUT',body,keepalive:!!options?.leaving&&body.length<30000})}},storage:localStorage,migrate,onAdopt:adoptOffice,onStatus:setCloud,isBusy:()=>running.current});
  engine.current=e;e.init(d,seeded);e.connect();
  fetch('/api/run').then(r=>r.json()).then(setConfig).catch(()=>{});
  const visible=()=>document.visibilityState==='hidden'?e.flush({leaving:true}):e.check();
  document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);
  return()=>{e.stop();document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible)}
 },[]);
 useEffect(()=>{if(data&&initialized.current){localStorage.setItem(guest?'orbit-demo-v1':'orbit-v1',JSON.stringify(data));engine.current?.change(data)}},[data]);
 const company=data?.companies.find(c=>c.id===companyId)||data?.companies[0], a=company?.agents.find(x=>x.id===selected), tasks=company?.tasks||[];
 view.current={companyId:company?.id,name:company?.name};
 const displayStatus=x=>x.id===activeAgent?'Trabajando':agentStatus(x,tasks);
 function update(fn,id=company.id){setData(d=>({...d,companies:d.companies.map(c=>c.id===id?fn(c):c)}))}
 function changeCompany(id){const c=data.companies.find(c=>c.id===id);setCompanyId(id);setSelected(c.agents[0]?.id||'');setTab('office');setFilter('all');setInput('')}
 function choose(id){setSelected(id);setPanel('chat')}
 function updateAgent(id,fn,cid=company.id){update(c=>({...c,agents:c.agents.map(x=>x.id===id?fn(x):x)}),cid)}
 function updateTask(id,fn,cid=company.id){update(c=>({...c,tasks:c.tasks.map(x=>x.id===id?fn(x):x)}),cid)}
 function notify(s){setNotice(s)}
 async function execute(worker,input,kind,cid=company.id){if(mode==='demo'){await new Promise(r=>setTimeout(r,650));return mockResult(worker,input,kind)}const r=await fetch('/api/run',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({mode:kind,input,agent:worker,company:cid})});const j=await r.json();if(!r.ok)throw Error(j.error);return j.output}
 async function send(){if(!a||!input.trim()||running.current||a.paused)return;running.current=true;const worker=a,cid=company.id,message=input.trim();setInput('');setBusy(true);setActiveAgent(worker.id);updateAgent(worker.id,x=>({...x,messages:[...x.messages,{role:'user',text:message,date:now()}]}),cid);try{const out=await execute(worker,message,'chat',cid);updateAgent(worker.id,x=>({...x,messages:[...x.messages,{role:'assistant',text:out,date:now()}]}),cid);update(c=>log(c,worker.name+' respondió a un mensaje'),cid)}catch(e){notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 async function run(t){const worker=company.agents.find(a=>a.id===t.agentId);if(!worker||worker.paused||running.current){notify('Selecciona un agente activo y espera a que termine la ejecución actual.');return}running.current=true;setBusy(true);setActiveAgent(worker.id);const cid=company.id;updateTask(t.id,x=>({...x,status:'working',review:''}),cid);update(c=>log(c,worker.name+' inició '+t.title),cid);try{const out=await execute(worker,t.title+'\n'+t.description,'task',cid);updateTask(t.id,x=>({...x,status:'review',result:out}),cid);update(c=>log(c,'Resultado de '+t.title+' listo para revisar'),cid)}catch(e){updateTask(t.id,x=>({...x,status:'blocked',result:'Error: '+e.message}),cid);notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 async function review(t){const reviewer=company.agents.find(x=>x.id!==t.agentId&&!x.paused&&/calidad|quality/i.test(x.role))||company.agents.find(x=>x.id!==t.agentId&&!x.paused);if(!reviewer||running.current){notify('Necesitas otro agente activo para revisar.');return}running.current=true;setBusy(true);setActiveAgent(reviewer.id);const cid=company.id;try{const out=await execute(reviewer,'Objetivo: '+t.title+'\n'+t.description+'\nResultado: '+t.result+'\nEvalúa exactitud, requisitos, riesgos y mejoras.','review',cid);updateTask(t.id,x=>({...x,review:reviewer.name+': '+out}),cid);update(c=>log(c,reviewer.name+' revisó '+t.title),cid)}catch(e){notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 const cloudNow=useRef(cloud);cloudNow.current=cloud;
 // Al salir se borra la copia de este navegador, salvo que haya cambios que Neon todavía no tiene.
 async function leave(){await engine.current.flush();await new Promise(r=>setTimeout(r,50));if(cloudNow.current.state==='saved')['orbit-v1','orbit-sync','orbit-seed','orbit-backup'].forEach(k=>localStorage.removeItem(k));onLeave()}
 function saveModal(e){e.preventDefault();const f=new FormData(e.currentTarget);if(modal.type==='company'){const c={id:uid(),name:f.get('name').trim(),agents:[],tasks:[],activity:[]};setData(d=>({...d,companies:[...d.companies,c]}));setCompanyId(c.id);setSelected('');setTab('office')}if(modal.type==='agent'){const item=modal.item;const obj={name:f.get('name').trim(),role:f.get('role').trim(),color:f.get('color'),prompt:f.get('prompt')};if(item)updateAgent(item.id,x=>({...x,...obj}));else{const n={...agent(obj.name,obj.role,obj.color,obj.prompt)};update(c=>log({...c,agents:[...c.agents,n]},n.name+' se incorporó al equipo'));setSelected(n.id)}}if(modal.type==='task'){const t={id:uid(),title:f.get('title').trim(),description:f.get('description'),agentId:f.get('agentId'),priority:f.get('priority'),status:'todo',created:now(),result:'',review:''};update(c=>log({...c,tasks:[t,...c.tasks]},'Tarea creada: '+t.title));setTab('tasks')}setModal(null)}
 if(!company)return <div className="loading">Cargando la oficina…</div>;
 const demo=mode==='demo', shown=t=>filter==='all'||filter===t.agentId;
 const counts={active:company.agents.filter(x=>displayStatus(x)==='Trabajando').length};
 for(const s of Object.keys(statuses))counts[s]=tasks.filter(t=>t.status===s).length;
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 const togglePause=x=>updateAgent(x.id,y=>({...y,paused:!y.paused}));
 const cardTask=t=>{const owner=company.agents.find(x=>x.id===t.agentId);return <article className="task-card" key={t.id}>
  <h3>{t.title}</h3>{t.description&&<p>{t.description}</p>}
  <div className="task-person"><Avatar a={owner} size={24}/><span>{owner?.name||'Sin asignar'}</span><span>{t.priority==='Alta'?<strong>Prioridad alta</strong>:'Prioridad '+t.priority.toLowerCase()}</span>{t.status==='working'&&<State state="Trabajando"/>}</div>
  {t.result&&<details><summary>Ver resultado</summary><pre>{t.result}</pre></details>}
  {t.review&&<details open><summary>Control de calidad</summary><pre>{t.review}</pre></details>}
  <div className="task-actions">
   {['todo','blocked'].includes(t.status)&&<button className="secondary small" disabled={busy} onClick={()=>run(t)}><Play {...icon}/>Ejecutar</button>}
   {t.status==='review'&&<><button className="secondary small" disabled={busy} onClick={()=>review(t)}>Revisión IA</button><button className="primary small" disabled={busy||!t.review} title={t.review?undefined:'Pasa antes la revisión IA'} onClick={()=>{updateTask(t.id,x=>({...x,status:'done'}));update(c=>log(c,'Aprobada: '+t.title))}}>Aprobar</button><button className="text-button small" disabled={busy} onClick={()=>updateTask(t.id,x=>({...x,status:'todo'}))}>Devolver</button></>}
   {t.status==='done'&&<span className="success"><Check {...icon}/>Aprobada</span>}
  </div></article>};
 const board=['todo','working','review','done','blocked'].map(s=>({s,items:tasks.filter(t=>t.status===s&&shown(t))}));
 const mine=a?tasks.filter(t=>t.agentId===a.id):[], next=mine.find(t=>t.status==='todo');
 return <div className="app">
 <aside className="sidebar">
  <div className="brand">Orbit Office</div>
  <div className="group-label" id="company-label">Empresa</div>
  <select className="company-select" aria-labelledby="company-label" value={company.id} onChange={e=>changeCompany(e.target.value)}>{data.companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
  <button className="new-company" aria-label="Nueva empresa" onClick={()=>setModal({type:'company'})}><Plus {...icon}/><span>Nueva empresa</span></button>
  <div className="group-label">Espacio de trabajo</div>
  <nav>{tabs.filter(t=>!guest||t[0]!=='settings').map(([id,Icon,txt])=><button key={id} className={tab===id?'nav active':'nav'} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}><Icon {...icon}/>{txt}{id==='tasks'&&counts.review>0&&<span className="count" title="Entregas por revisar">{counts.review}</span>}</button>)}</nav>
  <div className="sidebar-bottom"><div className="mode-indicator">{guest?'Demostración con una empresa inventada':demo?'Respuestas simuladas · sin consumo de IA':'IA real · bajo demanda'}</div>{guest?<button className="secondary small" onClick={onReset}>Reiniciar la demo</button>:<div className="profile"><Avatar a={{name:'JC'}}/><div><strong>Director</strong><small>Administrador</small></div><button className="icon-button" title="Salir" aria-label="Salir" onClick={leave}><LogOut {...icon}/></button></div>}</div>
 </aside>
 <main>
 <header><div><div className="breadcrumb"><span>{company.name}</span>{guest?<span>Los cambios se quedan en tu navegador</span>:<CloudState c={cloud}/>}</div><h1>{tabs.find(t=>t[0]===tab)[2]}</h1></div><div className="header-actions"><button className="secondary" onClick={()=>setModal({type:'agent'})}><Plus {...icon}/>Empleado</button><button className="primary" disabled={!company.agents.length} onClick={()=>setModal({type:'task'})}><Plus {...icon}/>Nueva tarea</button></div></header>
 {cloud.state==='conflict'&&<div className="notice conflict" role="alert"><div><strong>Hay cambios distintos en Neon y en este dispositivo.</strong> No se guardará nada hasta que elijas.</div><div className="task-actions"><button className="secondary" onClick={()=>engine.current.resolve('local')}>Conservar la de este dispositivo</button><button className="primary" onClick={()=>engine.current.resolve('remote')}>Usar la versión de Neon</button></div></div>}
 {notice&&<div className="notice" role="status">{notice}<button className="icon-button" aria-label="Cerrar aviso" onClick={()=>setNotice('')}><X {...icon}/></button></div>}

 {tab==='office'&&<>
  <dl className="facts">{[[company.agents.length===1?'empleado':'empleados',company.agents.length],['trabajando',counts.active],[counts.todo===1?'tarea pendiente':'tareas pendientes',counts.todo],['en revisión',counts.review],[counts.done===1?'completada':'completadas',counts.done]].map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
  <div className="office-layout">
   <section className="office-main"><Office key={company.id} company={company} chosen={selected} choose={choose} activeAgent={activeAgent}/>
    <div className="section-heading"><h2>Equipo</h2><button className="text-button" onClick={()=>setTab('team')}>Ver perfiles</button></div>
    <div className="people">{company.agents.map(x=><button className={'employee '+(selected===x.id?'selected':'')} aria-pressed={selected===x.id} key={x.id} onClick={()=>choose(x.id)}><Avatar a={x}/><span><strong>{x.name}</strong><small>{x.role}</small></span><State state={displayStatus(x)}/></button>)}</div>
   </section>
   <section className="inspector" aria-label="Empleado seleccionado">{a?<>
    <div className="inspector-head"><Avatar a={a} size={40}/><div><h2>{a.name}</h2><p>{a.role}</p><State state={displayStatus(a)}/></div><button className="icon-button" title="Editar empleado" aria-label={'Editar a '+a.name} onClick={()=>setModal({type:'agent',item:a})}><Pencil {...icon}/></button></div>
    <div className="panel-tabs">{[['chat','Chat'],['memory','Memoria'],['work','Tareas']].map(([id,label])=><button key={id} className={panel===id?'active':''} aria-pressed={panel===id} onClick={()=>{setPanel(id);setInput('')}}>{label}</button>)}</div>
    {panel==='chat'?<>
     <div className="messages">{!a.messages.length&&<div className="empty-chat"><p>Aún no habéis hablado. {a.memory.length?'Tiene '+plural(a.memory.length,'nota','notas')+' en su memoria.':'Su memoria está vacía.'}</p>{next&&<button className="next-task" onClick={()=>setPanel('work')}><small>Su siguiente tarea</small>{next.title}</button>}</div>}
      {a.messages.map((m,i)=><div className={'message '+m.role} key={i}><small>{m.role==='user'?'Tú':a.name} · {date(m.date)}</small><div>{m.text}</div></div>)}{activeAgent===a.id&&<State state="Trabajando"/>}</div>
     <form className="composer" onSubmit={e=>{e.preventDefault();send()}}><textarea aria-label={'Mensaje para '+a.name} placeholder={a.paused?'Empleado pausado':'Mensaje para '+a.name} value={input} onChange={e=>setInput(e.target.value)} disabled={a.paused}/><button className="primary" aria-label="Enviar" disabled={busy||a.paused||!input.trim()}><ArrowUp {...icon}/></button></form></>
    :panel==='memory'?<div className="panel-body"><p className="muted">Lo que {a.name} tiene en cuenta en cada encargo</p>{a.memory.map((m,i)=><div className="memory" key={i}><span>{m}</span><button className="icon-button" aria-label="Borrar nota" title="Borrar nota" onClick={()=>updateAgent(a.id,x=>({...x,memory:x.memory.filter((_,j)=>j!==i)}))}><X {...icon}/></button></div>)}<form onSubmit={e=>{e.preventDefault();if(input.trim())updateAgent(a.id,x=>({...x,memory:[...x.memory,input.trim()]}));setInput('')}}><textarea aria-label="Nueva nota" value={input} onChange={e=>setInput(e.target.value)} placeholder="Dato o instrucción"/><button className="primary">Guardar nota</button></form></div>
    :<div className="panel-body">{mine.map(cardTask)}{!mine.length&&<p className="muted">No tiene tareas asignadas</p>}</div>}
    <div className="inspector-footer"><button className="text-button" onClick={()=>togglePause(a)}>{a.paused?<Play {...icon}/>:<Pause {...icon}/>}{a.paused?'Reactivar':'Pausar'}</button><span>{demo?'Respuestas simuladas':'IA real'}</span></div></>
    :<div className="messages muted">Añade un empleado para empezar</div>}</section>
  </div></>}

 {tab==='tasks'&&<><div className="section-heading"><h2>Tablero de trabajo</h2><select aria-label="Filtrar por empleado" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los empleados</option>{company.agents.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
  <div className="board" style={{gridTemplateColumns:board.map(b=>b.items.length?`minmax(312px,${Math.min(b.items.length,3)}fr)`:'104px').join(' ')}}>{board.map(({s,items})=><section key={s} className={items.length?'':'empty'}><div className="column-head"><span>{statuses[s]}</span><span>{items.length}</span></div>{items.length>0&&<div className="stack">{items.map(cardTask)}</div>}</section>)}</div></>}

 {tab==='team'&&<div className="team-grid">{company.agents.map(x=><article className="team-card" key={x.id}>
  <div className="team-head"><Avatar a={x} size={40}/><div><h2>{x.name}</h2><p>{x.role}</p></div></div>
  <p className="job">{job(x.prompt)||'Sin instrucciones'}</p>
  <div className="meta"><State state={displayStatus(x)}/><span>{plural(tasks.filter(t=>t.agentId===x.id&&t.status==='todo').length,'pendiente','pendientes')}</span><span>{plural(x.memory.length,'nota','notas')}</span></div>
  <div className="task-actions"><button className="secondary small" onClick={()=>{choose(x.id);setTab('office')}}>Conversar</button><button className="secondary small" onClick={()=>setModal({type:'agent',item:x})}>Editar</button><button className="text-button small" onClick={()=>togglePause(x)}>{x.paused?'Reactivar':'Pausar'}</button></div></article>)}</div>}

 {tab==='ops'&&<Operations key={company.id} company={company} token={token} guest={guest}/>}

 {tab==='activity'&&<section className="settings-card"><h2>Historial de {company.name}</h2>{company.activity.length?company.activity.map(x=><div className="activity" key={x.id}><span>{x.message}</span><time dateTime={x.date}>{date(x.date)}</time></div>):<p className="muted">Aquí aparecerá lo que haga el equipo</p>}</section>}

 {tab==='settings'&&<div className="settings">
  <section className="settings-card"><h2>Motor de ejecución</h2><p>En demostración no se hacen llamadas a modelos ni se consumen créditos. Configura un proveedor en el servidor para ejecutar IA real.</p><label>Modo<select value={mode} onChange={e=>setMode(e.target.value)}><option value="demo">Demostración gratuita</option><option value="live" disabled={!config.configured}>IA real{config.configured?'':' (sin configurar)'}</option></select></label><div className="statusline">Proveedor de IA: {config.configured?'configurado':'pendiente'}</div></section>
  <section className="settings-card"><h2>Guardado automático en Neon</h2><p>Una vez conectada, la oficina guarda cada cambio y carga la última versión al abrirla. Si dos dispositivos tienen cambios distintos, te pregunta cuál conservar.</p><div className="statusline"><CloudState c={cloud} text={config.neon||cloud.state!=='off'?undefined:'Base de datos: pendiente'}/></div><div className="task-actions">{cloud.state==='auth'?<button className="primary" onClick={leave}>Volver a entrar</button>:['off','error'].includes(cloud.state)?<button className="primary" disabled={busy} onClick={()=>engine.current.connect()}>Conectar</button>:<button className="secondary" disabled={busy||cloud.state==='conflict'} onClick={()=>engine.current.connect()}>Sincronizar ahora</button>}</div></section>
  <section className="settings-card"><h2>Accesos</h2><p>Con tu contraseña abres la oficina en cualquier dispositivo, y queda conectada hasta que salgas. Para enseñarla, comparte la demo: usa una empresa inventada, no gasta IA y no ve tus datos.</p><code>{location.origin}/demo</code><div className="task-actions"><button className="secondary" onClick={()=>navigator.clipboard.writeText(location.origin+'/demo').then(()=>notify('Enlace de la demo copiado'),()=>notify('No se pudo copiar. Selecciona el enlace.'))}>Copiar enlace</button><button className="text-button" onClick={leave}>Salir de este dispositivo</button></div></section>
  <section className="settings-card"><h2>Integración n8n</h2><p>Configura N8N_WEBHOOK_URL y N8N_WEBHOOK_TOKEN en Vercel. El webhook recibe el contexto de una ejecución y devuelve un JSON con el campo output. No se ejecutan acciones externas sin configurar el workflow.</p><code>POST /api/run</code><p>Modos: task, chat, review</p></section>
 </div>}
 </main>
 {modal&&<div className="overlay" onClick={()=>setModal(null)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={saveModal}><div className="section-heading"><h2>{modal.type==='company'?'Nueva empresa':modal.type==='agent'?(modal.item?'Editar empleado':'Nuevo empleado'):'Nueva tarea'}</h2><button type="button" className="icon-button" aria-label="Cerrar" onClick={()=>setModal(null)}><X {...icon}/></button></div>
  {modal.type==='company'?<label>Nombre<input name="name" required maxLength={60} autoFocus/></label>
  :modal.type==='agent'?<><label>Nombre<input required name="name" maxLength={40} defaultValue={modal.item?.name} autoFocus/></label><label>Puesto<input required name="role" defaultValue={modal.item?.role}/></label><label>Color de su mesa<select name="color" defaultValue={modal.item?.color||colors[0]}>{colors.map((c,i)=><option value={c} key={c}>{['Índigo','Coral','Verde','Ocre','Violeta','Azul','Rosa','Oliva','Cobre','Turquesa','Lavanda','Acero','Malva','Menta'][i]}</option>)}</select></label><label>Instrucciones<textarea name="prompt" rows={8} defaultValue={modal.item?.prompt} placeholder="Qué hace, cómo lo entrega y qué no debe hacer"/></label></>
  :<><label>Título<input name="title" required autoFocus/></label><label>Descripción<textarea name="description" rows={4}/></label><label>Empleado<select name="agentId" required defaultValue={a?.id}>{company.agents.map(x=><option key={x.id} value={x.id}>{x.name} · {x.role}</option>)}</select></label><label>Prioridad<select name="priority"><option>Media</option><option>Alta</option><option>Baja</option></select></label></>}
  <button className="primary" type="submit">Guardar</button></form></div>}
 </div>
}
