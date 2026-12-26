'use client';
import {useEffect,useRef,useState} from 'react';
import {agent,agentStatus,colors,log,migrate,mockResult,now,priorities,statuses,uid} from '../lib/model.mjs';
const tabs=[['office',LayoutGrid,'Office'],['tasks',ListChecks,'Tasks'],['team',Users,'Team'],['ops',Inbox,'Operations'],['activity',History,'Activity'],['settings',Settings,'Settings']];
import {ArrowUp,Check,History,Inbox,LayoutGrid,ListChecks,LogOut,Pause,Pencil,Play,Plus,Settings,Users,X} from 'lucide-react';
import {createSync} from '../lib/sync.mjs';
import {Avatar,CloudState,State,icon,job} from './ui';
import Office3D from './office3d';
import Operations from './operations';
import {LangSwitch,useLang} from './lang';
import {AttachButton,FileList,createStore,packRequest,useAttach} from './files';
const colorNames=['Indigo','Coral','Green','Ochre','Violet','Blue','Pink','Olive','Copper','Turquoise','Lavender','Steel','Mauve','Mint'];
const failure=(message,status)=>Object.assign(Error(message),{status});
export async function office(token,init){let r,j;try{r=await fetch('/api/office',{...init,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});j=await r.json()}catch{throw failure('No connection',0)}if(!r.ok)throw failure(j.error,r.status);return j}
function Office(props){return <Office3D {...props}/>;}
// Los archivos de una tarea solo se cambian antes de ejecutarla: después forman parte de lo que se entregó.
function TaskFiles({store,task,disabled,note,onChange}){
 const attach=useAttach(store,task.files||[],onChange),open=['todo','blocked'].includes(task.status);
 if(!open&&!task.files?.length)return null;
 return <div className="attach-field"><FileList store={store} files={task.files||[]} onRemove={open&&!disabled?attach.remove:undefined}/>{open&&task.files?.length>0&&note}{open&&<AttachButton attach={attach} disabled={disabled} label quiet/>}{attach.message}</div>;
}
export default function OfficeApp({guest=false,storageKey='orbit-v1',initial,seeded=false,token='',onLeave,onReset}){
 const {lang,tr,date}=useLang();
 const [activeAgent,setActiveAgent]=useState(null),[data,setData]=useState(null),[companyId,setCompanyId]=useState(''),[selected,setSelected]=useState(''),[tab,setTab]=useState('office'),[panel,setPanel]=useState('chat'),[modal,setModal]=useState(null),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[config,setConfig]=useState({}),[chosenMode,setMode]=useState(null),[cloud,setCloud]=useState({state:'off'}),[filter,setFilter]=useState('all'),[pending,setPending]=useState([]),[taskFiles,setTaskFiles]=useState([]);
 const store=useRef(null);store.current??=createStore(guest?'orbit-demo-files':'orbit-files');
 const attach=useAttach(store.current,pending,setPending),taskAttach=useAttach(store.current,taskFiles,setTaskFiles);
 // Con un proveedor en el servidor se empieza con IA real; la demo pública siempre simula.
 const mode=guest||!config.configured?'demo':chosenMode||'live';
 const initialized=useRef(false), running=useRef(false), engine=useRef(null);
 function adoptOffice(d){const from=view.current;const c=d.companies.find(c=>c.id===from.companyId)||d.companies.find(c=>c.name===from.name)||d.companies[0];setData(d);setCompanyId(c.id);setSelected(x=>c.agents.some(a=>a.id===x)?x:c.agents[0]?.id||'')}
 const view=useRef({});
 useEffect(()=>{
  const d=initial;d.companies.forEach(c=>c.tasks.forEach(t=>{if(t.status==='working')t.status='blocked'}));
  setData(d);setCompanyId(d.companies[0].id);setSelected(d.companies[0].agents[0]?.id||'');initialized.current=true;
  store.current.prune(d.companies.flatMap(c=>[...c.tasks,...c.agents.flatMap(x=>x.messages)]).flatMap(x=>(x.files||[]).map(f=>f.id)));
  if(guest)return;
  const e=createSync({api:{load:async()=>{const j=await office(token);return {enabled:j.enabled!==false,state:j.state,revision:j.revision}},save:(state,revision,options)=>{const body=JSON.stringify({state,revision});return office(token,{method:'PUT',body,keepalive:!!options?.leaving&&body.length<30000})}},storage:localStorage,migrate,onAdopt:adoptOffice,onStatus:setCloud,isBusy:()=>running.current});
  engine.current=e;e.init(d,seeded);e.connect();
  fetch('/api/run').then(r=>r.json()).then(setConfig).catch(()=>{});
  const visible=()=>document.visibilityState==='hidden'?e.flush({leaving:true}):e.check();
  document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);
  return()=>{e.stop();document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible)}
 },[]);
 useEffect(()=>{if(data&&initialized.current){localStorage.setItem(storageKey,JSON.stringify(data));engine.current?.change(data)}},[data]);
 const company=data?.companies.find(c=>c.id===companyId)||data?.companies[0], a=company?.agents.find(x=>x.id===selected), tasks=company?.tasks||[];
 const thread=useRef(null);
 useEffect(()=>{const el=thread.current;if(el)el.scrollTop=el.scrollHeight},[selected,companyId,tab,panel,a?.messages.length]);
 view.current={companyId:company?.id,name:company?.name};
 const displayStatus=x=>x.id===activeAgent?'working':agentStatus(x,tasks);
 function update(fn,id=company.id){setData(d=>({...d,companies:d.companies.map(c=>c.id===id?fn(c):c)}))}
 function changeCompany(id){const c=data.companies.find(c=>c.id===id);setCompanyId(id);setSelected(c.agents[0]?.id||'');setTab('office');setFilter('all');setInput('');setPending([])}
 function choose(id){setSelected(id);setPanel('chat')}
 function updateAgent(id,fn,cid=company.id){update(c=>({...c,agents:c.agents.map(x=>x.id===id?fn(x):x)}),cid)}
 function updateTask(id,fn,cid=company.id){update(c=>({...c,tasks:c.tasks.map(x=>x.id===id?fn(x):x)}),cid)}
 function notify(s){setNotice(s)}
 async function execute(worker,input,kind,cid=company.id,files=[]){
  if(mode==='demo'){await new Promise(r=>setTimeout(r,650));return mockResult(worker,input,kind,tr)+(files.length?'\n\n'+tr('Files received: {files}. A simulation does not read them.',{files:files.map(f=>f.name).join(', ')}):'')}
  const {headers,body}=await packRequest(store.current,{mode:kind,input,agent:worker,company:cid,lang},files,tr);
  const r=await fetch('/api/run',{method:'POST',headers:{...headers,Authorization:'Bearer '+token},body});
  if(r.status===413)throw Error(tr('The files are too large to send together. Remove one and try again.'));
  const j=await r.json();if(!r.ok)throw Object.assign(Error(tr(j.error)),{code:j.code});return j.output}
 async function send(){if(!a||!(input.trim()||pending.length)||attach.busy||running.current||a.paused)return;running.current=true;const worker=a,cid=company.id,message=input.trim(),files=pending;setInput('');setPending([]);setBusy(true);setActiveAgent(worker.id);updateAgent(worker.id,x=>({...x,messages:[...x.messages,{role:'user',text:message,date:now(),...(files.length?{files}:{})}]}),cid);try{const out=await execute(worker,message,'chat',cid,files);updateAgent(worker.id,x=>({...x,messages:[...x.messages,{role:'assistant',text:out,date:now()}]}),cid);update(c=>log(c,'{name} replied to a message',{name:worker.name}),cid)}catch(e){
  // Si no, el archivo dañado volvería a enviarse con cada mensaje y la conversación quedaría bloqueada.
  if(e.code==='file')updateAgent(worker.id,x=>({...x,messages:x.messages.map(m=>m.files?{...m,files:m.files.map(f=>files.some(y=>y.id===f.id)?{...f,rejected:true}:f)}:m)}),cid);
  notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 async function run(t){const worker=company.agents.find(a=>a.id===t.agentId);if(!worker||worker.paused||running.current){notify(tr('Choose an active agent and wait for the current run to finish.'));return}running.current=true;setBusy(true);setActiveAgent(worker.id);const cid=company.id;updateTask(t.id,x=>({...x,status:'working',review:''}),cid);update(c=>log(c,'{name} started {task}',{name:worker.name,task:t.title}),cid);try{const out=await execute(worker,t.title+'\n'+t.description,'task',cid,t.files);updateTask(t.id,x=>({...x,status:'review',result:out}),cid);update(c=>log(c,'Result of {task} ready to review',{task:t.title}),cid)}catch(e){updateTask(t.id,x=>({...x,status:'blocked',result:tr('Error: {detail}',{detail:e.message})}),cid);notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 async function review(t){const reviewer=company.agents.find(x=>x.id!==t.agentId&&!x.paused&&/calidad|quality/i.test(x.role))||company.agents.find(x=>x.id!==t.agentId&&!x.paused);if(!reviewer||running.current){notify(tr('You need another active agent to review.'));return}running.current=true;setBusy(true);setActiveAgent(reviewer.id);const cid=company.id;try{const out=await execute(reviewer,tr('Goal: {task}',{task:t.title+'\n'+t.description})+'\n'+tr('Result: {result}',{result:t.result})+'\n'+tr('Assess accuracy, requirements, risks and improvements.'),'review',cid,t.files);updateTask(t.id,x=>({...x,review:reviewer.name+': '+out}),cid);update(c=>log(c,'{name} reviewed {task}',{name:reviewer.name,task:t.title}),cid)}catch(e){notify(e.message)}finally{running.current=false;setBusy(false);setActiveAgent(null)}}
 const cloudNow=useRef(cloud);cloudNow.current=cloud;
 // Al salir se borra la copia de este navegador, salvo que haya cambios que Neon todavía no tiene.
 async function leave(){await engine.current.flush();await new Promise(r=>setTimeout(r,50));if(cloudNow.current.state==='saved')await store.current.clear();if(cloudNow.current.state==='saved')['orbit-v1','orbit-sync','orbit-seed','orbit-backup'].forEach(k=>localStorage.removeItem(k));onLeave()}
 function saveModal(e){e.preventDefault();const f=new FormData(e.currentTarget);if(modal.type==='company'){const c={id:uid(),name:f.get('name').trim(),agents:[],tasks:[],activity:[]};setData(d=>({...d,companies:[...d.companies,c]}));setCompanyId(c.id);setSelected('');setTab('office')}if(modal.type==='agent'){const item=modal.item;const obj={name:f.get('name').trim(),role:f.get('role').trim(),color:f.get('color'),prompt:f.get('prompt')};if(item)updateAgent(item.id,x=>({...x,...obj}));else{const n={...agent(obj.name,obj.role,obj.color,obj.prompt)};update(c=>log({...c,agents:[...c.agents,n]},'{name} joined the team',{name:n.name}));setSelected(n.id)}}if(modal.type==='task'){const t={id:uid(),title:f.get('title').trim(),description:f.get('description'),agentId:f.get('agentId'),priority:f.get('priority'),status:'todo',created:now(),result:'',review:'',...(taskFiles.length?{files:taskFiles}:{})};update(c=>log({...c,tasks:[t,...c.tasks]},'Task created: {task}',{task:t.title}));setTab('tasks')}setModal(null)}
 if(!company)return <div className="loading">{tr('Loading the office…')}</div>;
 const demo=mode==='demo', shown=t=>filter==='all'||filter===t.agentId;
 const counts={active:company.agents.filter(x=>displayStatus(x)==='working').length};
 for(const s of Object.keys(statuses))counts[s]=tasks.filter(t=>t.status===s).length;
 const pendingTasks=n=>tr(n===1?'{n} pending task':'{n} pending tasks',{n});
 const notes=n=>tr(n===1?'{n} note':'{n} notes',{n});
 const togglePause=x=>updateAgent(x.id,y=>({...y,paused:!y.paused}));
 const googleNote=mode==='live'&&config.provider==='gemini'&&<p className="attach-note">{tr('On the free plan, Google keeps and uses these files. Invented data only.')}</p>;
 const cardTask=t=>{const owner=company.agents.find(x=>x.id===t.agentId);return <article className="task-card" key={t.id}>
  <h3>{t.title}</h3>{t.description&&<p>{t.description}</p>}
  <TaskFiles store={store.current} task={t} disabled={busy} note={googleNote} onChange={fn=>updateTask(t.id,x=>({...x,files:fn(x.files||[])}))}/>
  <div className="task-person"><Avatar a={owner} size={24}/><span>{owner?.name||tr('Unassigned')}</span><span>{t.priority==='Alta'?<strong>{tr('High priority')}</strong>:tr(t.priority==='Baja'?'Low priority':'Medium priority')}</span>{t.status==='working'&&<State state="working"/>}</div>
  {t.result&&<details><summary>{tr('See result')}</summary><pre>{t.result}</pre></details>}
  {t.review&&<details open><summary>{tr('Quality control')}</summary><pre>{t.review}</pre></details>}
  <div className="task-actions">
   {['todo','blocked'].includes(t.status)&&<button className="secondary small" disabled={busy} onClick={()=>run(t)}><Play {...icon}/>{tr('Run')}</button>}
   {t.status==='review'&&<><button className="secondary small" disabled={busy} onClick={()=>review(t)}>{tr('AI review')}</button><button className="primary small" disabled={busy||!t.review} title={t.review?undefined:tr('Run the AI review first')} onClick={()=>{updateTask(t.id,x=>({...x,status:'done'}));update(c=>log(c,'Approved: {task}',{task:t.title}))}}>{tr('Approve')}</button><button className="text-button small" disabled={busy} onClick={()=>updateTask(t.id,x=>({...x,status:'todo'}))}>{tr('Send back')}</button></>}
   {t.status==='done'&&<span className="success"><Check {...icon}/>{tr('Approved')}</span>}
  </div></article>};
 const board=['todo','working','review','done','blocked'].map(s=>({s,items:tasks.filter(t=>t.status===s&&shown(t))}));
 const mine=a?tasks.filter(t=>t.agentId===a.id):[], next=mine.find(t=>t.status==='todo');
 return <div className="app">
 <aside className="sidebar">
  <div className="brand">Orbit Office</div>
  <div className="group-label" id="company-label">{tr('Company')}</div>
  <select className="company-select" aria-labelledby="company-label" value={company.id} onChange={e=>changeCompany(e.target.value)}>{data.companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
  <button className="new-company" aria-label={tr('New company')} onClick={()=>setModal({type:'company'})}><Plus {...icon}/><span>{tr('New company')}</span></button>
  <div className="group-label">{tr('Workspace')}</div>
  <nav>{tabs.filter(t=>!guest||t[0]!=='settings').map(([id,Icon,txt])=><button key={id} className={tab===id?'nav active':'nav'} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}><Icon {...icon}/>{tr(txt)}{id==='tasks'&&counts.review>0&&<span className="count" title={tr('Deliveries to review')}>{counts.review}</span>}</button>)}</nav>
  <div className="sidebar-bottom"><div className="mode-indicator">{tr(guest?'Demo with a made-up company':demo?'Simulated replies · no AI usage':config.provider==='gemini'?'Live AI on Google’s free plan · invented data only':'Live AI · on demand')}</div>{guest?<button className="secondary small" onClick={onReset}>{tr('Restart the demo')}</button>:<div className="profile"><Avatar a={{name:'JC'}}/><div><strong>{tr('Director')}</strong><small>{tr('Administrator')}</small></div><button className="icon-button" title={tr('Sign out')} aria-label={tr('Sign out')} onClick={leave}><LogOut {...icon}/></button></div>}</div>
  <LangSwitch/>
 </aside>
 <main>
 <header><div><div className="breadcrumb"><span>{company.name}</span>{guest?<span>{tr('Changes stay in your browser')}</span>:<CloudState c={cloud}/>}</div><h1>{tr(tabs.find(t=>t[0]===tab)[2])}</h1></div><div className="header-actions"><button className="secondary" onClick={()=>setModal({type:'agent'})}><Plus {...icon}/>{tr('Employee')}</button><button className="primary" disabled={!company.agents.length} onClick={()=>{setTaskFiles([]);taskAttach.reset();setModal({type:'task'})}}><Plus {...icon}/>{tr('New task')}</button></div></header>
 {cloud.state==='conflict'&&<div className="notice conflict" role="alert"><div><strong>{tr('Neon and this device have different changes.')}</strong> {tr('Nothing will be saved until you choose.')}</div><div className="task-actions"><button className="secondary" onClick={()=>engine.current.resolve('local')}>{tr('Keep this device’s version')}</button><button className="primary" onClick={()=>engine.current.resolve('remote')}>{tr('Use the Neon version')}</button></div></div>}
 {notice&&<div className="notice" role="status">{notice}<button className="icon-button" aria-label={tr('Dismiss notice')} onClick={()=>setNotice('')}><X {...icon}/></button></div>}

 {tab==='office'&&<>
  <dl className="facts">{[[company.agents.length===1?'employee':'employees',company.agents.length],['working',counts.active],[counts.todo===1?'pending task':'pending tasks',counts.todo],['in review',counts.review],[counts.done===1?'completed task':'completed tasks',counts.done]].map(([name,value])=><div key={name}><dt>{tr(name)}</dt><dd>{value}</dd></div>)}</dl>
  <div className="office-layout">
   <section className="office-main"><Office key={company.id} company={company} chosen={selected} choose={choose} activeAgent={activeAgent}/>
    <div className="section-heading"><h2>{tr('Team')}</h2><button className="text-button" onClick={()=>setTab('team')}>{tr('See profiles')}</button></div>
    <div className="people">{company.agents.map(x=><button className={'employee '+(selected===x.id?'selected':'')} aria-pressed={selected===x.id} key={x.id} onClick={()=>choose(x.id)}><Avatar a={x}/><span><strong>{x.name}</strong><small>{x.role}</small></span><State state={displayStatus(x)}/></button>)}</div>
   </section>
   <section className="inspector" aria-label={tr('Selected employee')}>{a?<>
    <div className="inspector-head"><Avatar a={a} size={40}/><div><h2>{a.name}</h2><p>{a.role}</p><State state={displayStatus(a)}/></div><button className="icon-button" title={tr('Edit employee')} aria-label={tr('Edit {name}',{name:a.name})} onClick={()=>setModal({type:'agent',item:a})}><Pencil {...icon}/></button></div>
    <div className="panel-tabs">{[['chat','Chat'],['memory','Memory'],['work','Tasks']].map(([id,label])=><button key={id} className={panel===id?'active':''} aria-pressed={panel===id} onClick={()=>{setPanel(id);setInput('')}}>{tr(label)}</button>)}</div>
    {panel==='chat'?<>
     <div className="messages" ref={thread}>{!a.messages.length&&<div className="empty-chat"><p>{tr('You haven’t talked yet.')} {a.memory.length?tr('Memory: {notes}.',{notes:notes(a.memory.length)}):tr('Their memory is empty.')}</p>{next&&<button className="next-task" onClick={()=>setPanel('work')}><small>{tr('Their next task')}</small>{next.title}</button>}</div>}
      {a.messages.map((m,i)=><div className={'message '+m.role} key={i}><small>{m.role==='user'?tr('You'):a.name} · {date(m.date)}</small>{m.files?.length>0&&<FileList store={store.current} files={m.files}/>}{m.text&&<div className="text">{m.text}</div>}</div>)}{activeAgent===a.id&&<State state="working"/>}</div>
     <form className="composer" onSubmit={e=>{e.preventDefault();send()}} onDragOver={e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()}} onDrop={e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();if(!a.paused)attach.add(e.dataTransfer.files)}}>
      <FileList store={store.current} files={pending} onRemove={attach.remove}/>{pending.length>0&&googleNote}{attach.message}
      <AttachButton attach={attach} disabled={a.paused}/><textarea onPaste={e=>{if(e.clipboardData.files.length&&!e.clipboardData.getData('text')){e.preventDefault();attach.add(e.clipboardData.files)}}} aria-label={tr('Message for {name}',{name:a.name})} placeholder={a.paused?tr('Employee paused'):tr('Message for {name}',{name:a.name})} value={input} onChange={e=>setInput(e.target.value)} disabled={a.paused}/><button className="primary" aria-label={tr('Send')} disabled={busy||attach.busy||a.paused||!(input.trim()||pending.length)}><ArrowUp {...icon}/></button></form></>
    :panel==='memory'?<div className="panel-body"><p className="muted">{tr('What {name} keeps in mind on every task',{name:a.name})}</p>{a.memory.map((m,i)=><div className="memory" key={i}><span>{m}</span><button className="icon-button" aria-label={tr('Delete note')} title={tr('Delete note')} onClick={()=>updateAgent(a.id,x=>({...x,memory:x.memory.filter((_,j)=>j!==i)}))}><X {...icon}/></button></div>)}<form onSubmit={e=>{e.preventDefault();if(input.trim())updateAgent(a.id,x=>({...x,memory:[...x.memory,input.trim()]}));setInput('')}}><textarea aria-label={tr('New note')} value={input} onChange={e=>setInput(e.target.value)} placeholder={tr('Fact or instruction')}/><button className="primary">{tr('Save note')}</button></form></div>
    :<div className="panel-body">{mine.map(cardTask)}{!mine.length&&<p className="muted">{tr('No tasks assigned')}</p>}</div>}
    <div className="inspector-footer"><button className="text-button" onClick={()=>togglePause(a)}>{a.paused?<Play {...icon}/>:<Pause {...icon}/>}{tr(a.paused?'Resume':'Pause')}</button><span>{tr(demo?'Simulated replies':'Live AI')}</span></div></>
    :<div className="messages muted">{tr('Add an employee to get started')}</div>}</section>
  </div></>}

 {tab==='tasks'&&<><div className="section-heading"><h2>{tr('Task board')}</h2><select aria-label={tr('Filter by employee')} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{tr('All employees')}</option>{company.agents.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
  <div className="board" style={{gridTemplateColumns:board.map(b=>b.items.length?`minmax(312px,${Math.min(b.items.length,3)}fr)`:'104px').join(' ')}}>{board.map(({s,items})=><section key={s} className={items.length?'':'empty'}><div className="column-head"><span>{tr(statuses[s])}</span><span>{items.length}</span></div>{items.length>0&&<div className="stack">{items.map(cardTask)}</div>}</section>)}</div></>}

 {tab==='team'&&<div className="team-grid">{company.agents.map(x=><article className="team-card" key={x.id}>
  <div className="team-head"><Avatar a={x} size={40}/><div><h2>{x.name}</h2><p>{x.role}</p></div></div>
  <p className="job">{job(x.prompt)||tr('No instructions')}</p>
  <div className="meta"><State state={displayStatus(x)}/><span>{pendingTasks(tasks.filter(t=>t.agentId===x.id&&t.status==='todo').length)}</span><span>{notes(x.memory.length)}</span></div>
  <div className="task-actions"><button className="secondary small" onClick={()=>{choose(x.id);setTab('office')}}>{tr('Chat')}</button><button className="secondary small" onClick={()=>setModal({type:'agent',item:x})}>{tr('Edit')}</button><button className="text-button small" onClick={()=>togglePause(x)}>{tr(x.paused?'Resume':'Pause')}</button></div></article>)}</div>}

 {tab==='ops'&&<Operations key={company.id} company={company} token={token} guest={guest}/>}

 {tab==='activity'&&<section className="settings-card"><h2>{tr('{company} history',{company:company.name})}</h2>{company.activity.length?company.activity.map(x=><div className="activity" key={x.id}><span>{tr(x.message,x.params)}</span><time dateTime={x.date}>{date(x.date)}</time></div>):<p className="muted">{tr('What the team does will appear here')}</p>}</section>}

 {tab==='settings'&&<div className="settings">
  <section className="settings-card"><h2>{tr('Execution engine')}</h2><p>{tr('Demo mode makes no model calls and uses no credits. Set up a provider on the server to run live AI.')}</p><label>{tr('Mode')}<select value={mode} onChange={e=>setMode(e.target.value)}><option value="demo">{tr('Free demo')}</option><option value="live" disabled={!config.configured}>{tr(config.configured?'Live AI':'Live AI (not configured)')}</option></select></label>{config.provider==='gemini'&&<p role="note">{tr('With the free Google plan, Google uses what you send, including the agent’s chat history and memory, to improve its products. Use invented data only, never school, family or student information.')}</p>}<div className="statusline">{tr(config.configured?'AI provider: configured':'AI provider: pending')}</div></section>
  <section className="settings-card"><h2>{tr('Automatic saving to Neon')}</h2><p>{tr('Once connected, the office saves every change and loads the latest version when you open it. If two devices have different changes, it asks which one to keep.')}</p><div className="statusline"><CloudState c={cloud} text={config.neon||cloud.state!=='off'?undefined:tr('Database: pending')}/></div><div className="task-actions">{cloud.state==='auth'?<button className="primary" onClick={leave}>{tr('Sign in again')}</button>:['off','error'].includes(cloud.state)?<button className="primary" disabled={busy} onClick={()=>engine.current.connect()}>{tr('Connect')}</button>:<button className="secondary" disabled={busy||cloud.state==='conflict'} onClick={()=>engine.current.connect()}>{tr('Sync now')}</button>}</div></section>
  <section className="settings-card"><h2>{tr('Access')}</h2><p>{tr('Your password opens the office on any device, and it stays connected until you sign out. To show it to someone, share the demo: it uses a made-up company, spends no AI and cannot see your data.')}</p><code>{location.origin}/demo</code><div className="task-actions"><button className="secondary" onClick={()=>navigator.clipboard.writeText(location.origin+'/demo').then(()=>notify(tr('Demo link copied')),()=>notify(tr('Could not copy. Select the link.')))}>{tr('Copy link')}</button><button className="text-button" onClick={leave}>{tr('Sign out on this device')}</button></div></section>
  <section className="settings-card"><h2>{tr('n8n integration')}</h2><p>{tr('Set N8N_WEBHOOK_URL and N8N_WEBHOOK_TOKEN in Vercel. The webhook receives the context of a run and returns JSON with an output field. No external actions run until the workflow is set up.')}</p><code>POST /api/run</code><p>{tr('Modes: task, chat, review')}</p></section>
 </div>}
 </main>
 {modal&&<div className="overlay" onClick={()=>setModal(null)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={saveModal}><div className="section-heading"><h2>{tr(modal.type==='company'?'New company':modal.type==='agent'?(modal.item?'Edit employee':'New employee'):'New task')}</h2><button type="button" className="icon-button" aria-label={tr('Close')} onClick={()=>setModal(null)}><X {...icon}/></button></div>
  {modal.type==='company'?<label>{tr('Name')}<input name="name" required maxLength={60} autoFocus/></label>
  :modal.type==='agent'?<><label>{tr('Name')}<input required name="name" maxLength={40} defaultValue={modal.item?.name} autoFocus/></label><label>{tr('Role')}<input required name="role" defaultValue={modal.item?.role}/></label><label>{tr('Desk color')}<select name="color" defaultValue={modal.item?.color||colors[0]}>{colors.map((c,i)=><option value={c} key={c}>{tr(colorNames[i])}</option>)}</select></label><label>{tr('Instructions')}<textarea name="prompt" rows={8} defaultValue={modal.item?.prompt} placeholder={tr('What they do, how they deliver it and what they must not do')}/></label></>
  :<><label>{tr('Title')}<input name="title" required autoFocus/></label><label>{tr('Description')}<textarea name="description" rows={4}/></label><div className="attach-field"><AttachButton attach={taskAttach} label/><FileList store={store.current} files={taskFiles} onRemove={taskAttach.remove}/>{taskFiles.length>0&&googleNote}{taskAttach.message}</div><label>{tr('Employee')}<select name="agentId" required defaultValue={a?.id}>{company.agents.map(x=><option key={x.id} value={x.id}>{x.name} · {x.role}</option>)}</select></label><label>{tr('Priority')}<select name="priority">{Object.entries(priorities).map(([value,name])=><option key={value} value={value}>{tr(name)}</option>)}</select></label></>}
  <button className="primary" type="submit" disabled={modal.type==='task'&&taskAttach.busy}>{tr('Save')}</button></form></div>}
 </div>
}
