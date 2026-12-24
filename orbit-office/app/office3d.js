'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {agentStatus} from '../lib/model.mjs';

const statusColor={'Trabajando':'#45e8a7','Disponible':'#89b8e5','En revisión':'#f9bd66','Pausado':'#8391a0'};
const locations=[[-7.5,-3.6],[-2.5,-3.6],[2.5,-3.6],[7.5,-3.6],[-7.5,2.5],[-2.5,2.5],[2.5,2.5],[7.5,2.5]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function buildWorld(container,agents,labels,latest,api){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#101b2d');scene.fog=new THREE.FogExp2('#101b2d',.012);
 const camera=new THREE.PerspectiveCamera(40,1,.1,160);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 renderer.domElement.setAttribute('aria-label','Oficina tridimensional: arrastra para girar, usa la rueda para acercarte');renderer.domElement.style.touchAction='none';container.prepend(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.maxPolarAngle=Math.PI*.47;controls.minPolarAngle=.38;controls.minDistance=10;controls.maxDistance=70;controls.enablePan=true;controls.autoRotateSpeed=.8;
 const materials=new Map(), geometries=[];
 function mat(color,emissive=false){const key=color+emissive;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.73,metalness:.04,...(emissive?{emissive:color,emissiveIntensity:.8}:{})}));return materials.get(key)}
 function mesh(geo,color,x,y,z,parent=scene,emissive=false){geometries.push(geo);const o=new THREE.Mesh(geo,mat(color,emissive));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(w,h,d,color,x,y,z,p=scene,emissive=false){return mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z,p,emissive)}
 function sphere(r,color,x,y,z,p=scene,sx=1,sy=1,sz=1,emissive=false){const o=mesh(new THREE.SphereGeometry(r,14,10),color,x,y,z,p,emissive);o.scale.set(sx,sy,sz);return o}
 function cylinder(rt,rb,h,color,x,y,z,p=scene,n=16){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),color,x,y,z,p)}
 const ambient=new THREE.HemisphereLight('#cce3ff','#77705a',2.1);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#fff1d4',3.6);sun.position.set(-13,22,13);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-18,right:18,top:15,bottom:-15,near:1,far:65});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun);
 const rim=new THREE.DirectionalLight('#9db8ff',1.35);rim.position.set(9,10,-12);scene.add(rim);
 const floor=box(23.4,.55,16.5,'#22384f',0,-.34,0);floor.castShadow=false;
 box(23.1,.12,16.2,'#b9c5cc',0,-.025,0);
 for(let x=-11;x<=11;x++)box(.025,.008,16.1,'#8f9fae',x,.043,0);
 for(let z=-8;z<=8;z++)box(23.1,.008,.025,'#8f9fae',0,.044,z);
 box(23.6,.1,.16,'#54d2ce',0,-.25,8.32,scene,true);
 box(.16,.1,16.5,'#54d2ce',11.78,-.25,0,scene,true);
 const back='#293e55';box(23.3,3.5,.28,back,0,1.75,-8.18);
 box(23.4,.16,.45,'#637e98',0,3.53,-8.18);
 for(const x of [-8,-3,3,8]){
  box(3.75,2.35,.08,'#93c9e7',x,1.95,-7.99,scene,true);
  box(3.95,.09,.18,'#e0e8de',x,.77,-7.91);box(3.95,.09,.18,'#e0e8de',x,3.13,-7.91);
  for(const k of [-1.88,0,1.88])box(.085,2.36,.19,'#e0e8de',x+k,1.95,-7.91);
  // Cityscape silhouettes inside each window.
  for(let j=0;j<4;j++){const height=.4+(j%3)*.36;box(.55,height,.025,'#7193b4',x-1.4+j*.9,.83+height/2,-7.92)}
 }
 box(.24,2.2,6.1,back,-11.62,1.1,-5.15);box(.36,.14,6.2,'#637e98',-11.62,2.25,-5.15);
 // Long raised track lamps above both desk rows.
 for(const z of [-5.8,1]){
  for(const x of [-9.9,9.9])cylinder(.07,.08,3.25,'#435b70',x,1.62,z);
  box(20,.14,.15,'#354b62',0,3.3,z);
  for(const x of [-7.5,-2.5,2.5,7.5])box(2.4,.09,.38,'#c9f3ef',x,3.18,z,scene,true);
 }
 // Soft rug, collaborative table, stools and laptop along front edge.
 box(12,.025,2.25,'#627e91',0,.055,6.25);
 box(8,.12,1.45,'#e5ceb0',0,.91,6.15);
 for(const x of [-3.65,3.65])for(const z of [5.6,6.7])box(.13,.87,.13,'#536778',x,.43,z);
 for(const x of [-2.6,0,2.6]){cylinder(.36,.36,.14,'#92aaa9',x,.48,7.25);cylinder(.07,.13,.43,'#40576a',x,.23,7.25)}
 for(const x of [-2,2]){box(.75,.06,.48,'#586c85',x,1,6.22);const sc=box(.75,.48,.055,'#34485a',x,1.23,5.98);sc.rotation.x=-.1;box(.63,.35,.016,'#72c5b7',x,1.23,6.015,scene,true)}
 // Side lounge.
 box(1.65,.42,3.1,'#477b86',10.5,.23,5);box(.28,.75,3.1,'#3a6673',11.19,.8,5);for(const z of [3.6,6.4])box(1.65,.48,.31,'#467886',10.5,.72,z);
 for(const z of [4.15,5.3])box(1.18,.13,1.05,'#79aaaf',10.32,.5,z);
 function plant(x,z){cylinder(.32,.25,.48,'#d8b087',x,.24,z);cylinder(.055,.07,.85,'#637a58',x,.72,z);for(let i=0;i<7;i++){const angle=i*2.39;const leaf=sphere(.39,i%2?'#77a76f':'#3f825f',x+Math.cos(angle)*.32,.75+(i%4)*.18,z+Math.sin(angle)*.32,scene,1,.5,1);leaf.rotation.z=Math.sin(angle)*.7;}}
 plant(-10.7,6.9);plant(10.75,-6.8);plant(-10.7,-6.8);
 // A server rack and pale-lit equipment.
 box(1.15,2.5,1.2,'#33475a',10.65,1.25,-4.2);
 for(let y=.3;y<2.4;y+=.34){box(1.02,.25,.04,'#778fa0',10.65,y,-3.57);box(.14,.06,.05,'#58e4a7',10.99,y,-3.53,scene,true)}
 const workers=new Map(), pickable=[];
 function desk(a,i){
  const [x,z]=locations[i];const group=new THREE.Group();group.position.set(x,0,z);group.userData.agentId=a.id;scene.add(group);
  const accent=a.color;const skin=['#e0ad89','#c58f65','#e6ba99','#bd8260','#c99677','#e3bb9b','#a97455','#e4b899'][i%8];
  const hair=['#39445a','#724939','#342e39','#583e34','#805746','#313b43','#523d4d','#342e35'][i%8];
  // Personal workstation with an accent stripe and dual monitors.
  box(3.25,.13,1.8,'#e8e6dc',0,1.09,0,group);box(3.27,.08,.07,accent,0,1.08,.9,group);
  for(const xx of [-1.42,1.42]){box(.14,1.02,1.44,'#42566b',xx,.51,0,group);box(.35,.08,1.48,'#33475a',xx,.07,0,group)}
  box(.62,.83,.85,'#586a80',-1.03,.45,-.1,group);for(let yy=.19;yy<=.7;yy+=.14)box(.38,.045,.035,'#78d3c2',-1.03,yy,.34,group,true);
  const monitors=[];
  for(const xx of [-.7,.7]){
   cylinder(.18,.23,.09,'#526677',xx,1.2,-.35,group);box(.09,.45,.09,'#526677',xx,1.4,-.35,group);
   box(1.25,.79,.12,'#26394d',xx,1.75,-.42,group);
   const display=box(1.12,.66,.025,'#344e68',xx,1.75,-.343,group,true);monitors.push(display);
   for(let j=0;j<4;j++)box(.27+(j%3)*.15,.035,.018,j%2?'#97e1ba':'#8bc9ec',xx-.24+j*.025,1.94-j*.12,-.324,group,true);
   box(.33,.45,.015,'#3b607a',xx+.32,1.74,-.322,group);
  }
  box(.95,.046,.34,'#536981',0,1.19,.49,group);
  for(let j=0;j<3;j++)for(let k=0;k<10;k++)box(.06,.02,.065,'#bbcbd2',-.41+k*.09,1.22,.39+j*.091,group);
  box(.19,.06,.26,'#748b9c',.75,1.19,.53,group);
  cylinder(.13,.13,.22,accent,1.35,1.22,.32,group);cylinder(.1,.1,.01,'#f4e9d4',1.35,1.34,.32,group);
  box(.43,.06,.54,'#57748e',-1.3,1.19,.45,group);box(.35,.018,.46,'#dae8eb',-1.3,1.23,.45,group);
  // Office chair (seat, caster, and ergonomic back).
  const chair=new THREE.Group();chair.position.set(0,0,1.5);group.add(chair);
  cylinder(.08,.08,.54,'#3c4b5e',0,.34,0,chair);
  for(let j=0;j<5;j++){const theta=j*2*Math.PI/5;const leg=box(.09,.07,.66,'#40566c',Math.sin(theta)*.27,.12,Math.cos(theta)*.27,chair);leg.rotation.y=theta;sphere(.09,'#25394a',Math.sin(theta)*.5,.09,Math.cos(theta)*.5,chair)}
  box(.8,.14,.7,'#3c5c75',0,.68,0,chair);box(.75,.78,.15,'#345169',0,1.05,.39,chair);
  for(const xx of [-.48,.48]){box(.1,.42,.1,'#637d90',xx,.91,.03,chair);box(.18,.07,.46,'#455b72',xx,1.13,-.03,chair)}
  // Articulated employee. All props and characters are original geometry.
  const person=new THREE.Group();person.position.set(0,.71,1.38);group.add(person);
  const torso=box(.55,.55,.37,accent,0,.39,0,person);
  sphere(.26,skin,0,.91,-.025,person,1,.98,.91);
  sphere(.263,hair,0,1.035,.025,person,1,.61,.99);
  box(.49,.2,.19,hair,0,.91,.155,person);
  for(const xx of [-.255,.255])sphere(.075,skin,xx,.89,-.02,person);
  for(const xx of [-.10,.10])sphere(.024,'#2e3849',xx,.92,-.245,person,1,1,.55);
  for(const xx of [-.16,.16]){
   const thigh=box(.22,.19,.63,'#3e4d62',xx,.045,-.22,person);
   box(.2,.43,.21,'#42546b',xx,-.2,-.48,person);box(.22,.13,.38,'#26384c',xx,-.42,-.56,person);
  }
  const arms=[];
  for(const xx of [-.34,.34]){
   const arm=new THREE.Group();arm.position.set(xx,.54,-.03);person.add(arm);
   const u=box(.18,.43,.18,accent,0,-.15,-.03,arm);u.rotation.x=.35;
   const f=box(.16,.17,.5,skin,0,-.28,-.27,arm);f.rotation.x=-.16;sphere(.1,skin,0,-.25,-.52,arm);arms.push(arm);
  }
  const ring=mesh(new THREE.TorusGeometry(.53,.045,8,36),'#7bc9bc',0,2.27,1.35,group,true);ring.rotation.x=Math.PI/2;ring.visible=false;
  const status=sphere(.085,'#89b8e5',.72,2.15,1.35,group,1,1,1,true);
  const anchor=new THREE.Vector3(x,2.42,z+1.35);
  workers.set(a.id,{group,person,arms,monitors,ring,status,anchor,base:person.position.clone()});pickable.push(group);
 }
 agents.forEach(desk);
 function reset(){const aspect=container.clientWidth/Math.max(1,container.clientHeight);let m=aspect<1?1.35:aspect<1.45?1.1:1;camera.position.set(20*m,20*m,26*m);controls.target.set(0,.45,0);controls.update();}
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
 reset();resize();const observer=new ResizeObserver(resize);observer.observe(container);
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
 function pick(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickable,true)[0];let cur=hit?.object;while(cur&&!cur.userData.agentId)cur=cur.parent;return cur?.userData.agentId}
 function pointerdown(e){down=[e.clientX,e.clientY]}
 function pointerup(e){if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const id=pick(e);if(id)latest.current.choose(id)}down=null}
 function pointermove(e){if(!down)renderer.domElement.style.cursor=pick(e)?'pointer':'grab'}
 renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('pointermove',pointermove);
 api.current={reset,zoom:f=>{camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update()},rotate:b=>{controls.autoRotate=b},focus:id=>{const w=workers.get(id);if(!w)return;controls.target.set(w.group.position.x,1.2,w.group.position.z);camera.position.copy(controls.target).add(new THREE.Vector3(5.6,6.3,8));controls.update()}};
 const vector=new THREE.Vector3();let frame;const start=performance.now();
 function render(){const time=(performance.now()-start)/1000;controls.update();const state=latest.current;
  workers.forEach((w,id)=>{const a=state.company.agents.find(x=>x.id===id);if(!a)return;const active=state.activeAgent===id||agentStatus(a,state.company.tasks)==='Trabajando';const st=active?'Trabajando':agentStatus(a,state.company.tasks);
   w.person.position.y=w.base.y+(active?Math.sin(time*10)*.013:Math.sin(time*1.9+id.length)*.011);w.arms.forEach((arm,j)=>arm.rotation.x=active?Math.sin(time*10+j*2)*.11:0);
   w.ring.visible=state.chosen===id;w.ring.position.y=2.25+Math.sin(time*2.1)*.04;
   w.status.material=mat(statusColor[st],true);w.monitors.forEach((m,j)=>{m.material=mat(active?(Math.sin(time*2.5+j)>0?'#346c70':'#417e82'):a.paused?'#263848':'#344e68',true)});
   const label=labels.current[id];if(label){vector.copy(w.anchor).project(camera);const visible=vector.z>-1&&vector.z<1&&Math.abs(vector.x)<1.15&&Math.abs(vector.y)<1.1;label.style.visibility=visible?'visible':'hidden';label.style.left=(vector.x*.5+.5)*container.clientWidth+'px';label.style.top=(-vector.y*.5+.5)*container.clientHeight+'px';}
  });renderer.render(scene,camera);frame=requestAnimationFrame(render)}
 render();
 return ()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('pointermove',pointermove);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();api.current=null;}
}
export default function Office3D({company,chosen,choose,activeAgent}){
 const container=useRef(null),labels=useRef({}),api=useRef(null),latest=useRef({company,chosen,choose,activeAgent});
 const [page,setPage]=useState(0),[rotate,setRotate]=useState(false),[failed,setFailed]=useState(false),[expanded,setExpanded]=useState(false);
 const max=Math.max(0,Math.ceil(company.agents.length/8)-1),current=clamp(page,0,max),agents=company.agents.slice(current*8,current*8+8);
 const signature=agents.map(a=>a.id+'|'+a.name+'|'+a.color).join(';');
 latest.current={company,chosen,choose,activeAgent};
 useEffect(()=>{if(!container.current)return;try{setFailed(false);setRotate(false);return buildWorld(container.current,agents,labels,latest,api)}catch(e){console.warn('3D preview unavailable',e);setFailed(true);}},[signature]);
 useEffect(()=>{const fn=e=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[]);
 return <section className={'studio '+(expanded?'studio-expanded':'')} aria-label="Estudio 3D"><div className="studio-top"><div><div className="studio-title"><span className="live-dot"/> {company.space||'Estudio de desarrollo'} <span className="view-tag">3D</span></div><div className="studio-sub">{company.name} · {company.agents.length} especialistas</div></div><div className="studio-actions"><button aria-label="Acercar" title="Acercar" onClick={()=>api.current?.zoom(.82)}>＋</button><button aria-label="Alejar" title="Alejar" onClick={()=>api.current?.zoom(1.22)}>−</button><button title="Restablecer cámara" aria-label="Restablecer cámara" onClick={()=>api.current?.reset()}>↻</button><button className={rotate?'on':''} title="Giro automático" aria-label="Giro automático" aria-pressed={rotate} onClick={()=>{api.current?.rotate(!rotate);setRotate(!rotate)}}>⟳</button><button title="Pantalla completa" aria-label={expanded?'Cerrar pantalla completa':'Pantalla completa'} onClick={()=>setExpanded(!expanded)}>{expanded?'×':'⛶'}</button></div></div>
 <div ref={container} className="studio-canvas">{failed?<div className="studio-fallback"><p>Tu dispositivo no dispone de WebGL. Selecciona un especialista:</p><div>{agents.map(a=><button key={a.id} onClick={()=>choose(a.id)} style={{'--agent-color':a.color}}>{a.name}<small>{a.role}</small></button>)}</div></div>:agents.map(a=>{const state=activeAgent===a.id?'Trabajando':agentStatus(a,company.tasks);return <button key={a.id} className={'studio-label '+(chosen===a.id?'label-selected':'')} ref={el=>{labels.current[a.id]=el}} style={{'--status':statusColor[state]}} aria-label={a.name+' · '+a.role+' · '+state} onClick={()=>choose(a.id)}><i/>{a.name}{state==='Trabajando'&&<span className="label-work">•••</span>}</button>})}</div>
 <div className="studio-bottom"><span className="studio-hint">Arrastra para girar · Rueda o pellizca para zoom</span><div className="studio-actions"><button disabled={!chosen||failed} onClick={()=>api.current?.focus(chosen)}>◎ Enfocar</button>{max>0&&<><button disabled={current===0} onClick={()=>setPage(current-1)}>‹</button><span>{current+1}/{max+1}</span><button disabled={current===max} onClick={()=>setPage(current+1)}>›</button></>}</div></div>
 </section>
}
