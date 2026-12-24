'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ChevronLeft,ChevronRight,Focus,LampDesk,Maximize,Minus,Pause,Plus,RefreshCw,RotateCcw,X} from 'lucide-react';
import {agentStates,agentStatus} from '../lib/model.mjs';
import {icon} from './ui';
import {useLang} from './lang';

const locations=[[-7.5,-3.6],[-2.5,-3.6],[2.5,-3.6],[7.5,-3.6],[-7.5,2.5],[-2.5,2.5],[2.5,2.5],[7.5,2.5]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function buildWorld(container,agents,labels,latest,api){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#e6e5e2');
 const camera=new THREE.PerspectiveCamera(40,1,.1,160);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.domElement.style.touchAction='none';container.prepend(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.maxPolarAngle=Math.PI*.47;controls.minPolarAngle=.38;controls.minDistance=10;controls.maxDistance=70;controls.enablePan=true;controls.autoRotateSpeed=.8;
 const materials=new Map(), geometries=[], own=[];
 function mat(color,emissive=false){const key=color+emissive;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.73,metalness:.04,...(emissive?{emissive:color,emissiveIntensity:.8}:{})}));return materials.get(key)}
 function mesh(geo,color,x,y,z,parent=scene,emissive=false){geometries.push(geo);const o=new THREE.Mesh(geo,mat(color,emissive));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(w,h,d,color,x,y,z,p=scene,emissive=false){return mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z,p,emissive)}
 function sphere(r,color,x,y,z,p=scene,sx=1,sy=1,sz=1,emissive=false){const o=mesh(new THREE.SphereGeometry(r,14,10),color,x,y,z,p,emissive);o.scale.set(sx,sy,sz);return o}
 function cylinder(rt,rb,h,color,x,y,z,p=scene,n=16){return mesh(new THREE.CylinderGeometry(rt,rb,h,n),color,x,y,z,p)}
 const ambient=new THREE.HemisphereLight('#ffffff','#cfc3ae',1.9);scene.add(ambient);
 const sun=new THREE.DirectionalLight('#fff3dc',3.1);sun.position.set(-13,22,13);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-18,right:18,top:15,bottom:-15,near:1,far:65});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun);
 const floor=box(23.4,.5,16.5,'#c9c4ba',0,-.34,0);floor.castShadow=false;
 // Tarima de tablas al tresbolillo.
 const planks=['#d8bd94','#d2b58a','#dcc39c','#cfb186'];
 for(let row=0;row<18;row++)for(let k=0;k<5;k++){const o=box(4.58,.08,.88,planks[(row*3+k*5)%4],-9.24+k*4.62,-.04,-7.65+row*.9);o.castShadow=false}
 const back='#f0ede6';box(23.3,3.5,.28,back,0,1.75,-8.18);
 box(23.4,.16,.45,'#fbfaf7',0,3.53,-8.18);
 for(const x of [-8,-3,3,8]){
  box(3.75,2.35,.08,'#a9d3ea',x,1.95,-7.99,scene,true);
  box(3.95,.09,.18,'#ffffff',x,.77,-7.91);box(3.95,.09,.18,'#ffffff',x,3.13,-7.91);
  for(const k of [-1.88,0,1.88])box(.085,2.36,.19,'#ffffff',x+k,1.95,-7.91);
  // Árboles al otro lado de la ventana.
  for(let j=0;j<4;j++){const g=sphere(.5,j%2?'#8fb87e':'#7aa86d',x-1.4+j*.95,.95+(j%3)*.12,-7.95,scene,1,1,.06);g.castShadow=false}
 }
 box(.24,2.2,6.1,back,-11.62,1.1,-5.15);box(.36,.14,6.2,'#fbfaf7',-11.62,2.25,-5.15);
 // Soft rug, collaborative table, stools and laptop along front edge.
 box(12,.025,2.6,'#5b789c',0,.02,6.4);
 box(8,.12,1.45,'#f4efe6',0,.91,6.15);
 for(const x of [-3.65,3.65])for(const z of [5.6,6.7])box(.13,.87,.13,'#4a4a48',x,.43,z);
 for(const x of [-2.6,0,2.6]){cylinder(.36,.36,.14,'#2f6b5b',x,.48,7.25);cylinder(.07,.13,.43,'#4a4a48',x,.23,7.25)}
 for(const x of [-2,2]){box(.75,.06,.48,'#8f8f8c',x,1,6.22);const sc=box(.75,.48,.055,'#3a3a39',x,1.23,5.98);sc.rotation.x=-.1;box(.63,.35,.016,'#f6f4ee',x,1.23,6.015)}
 // Side lounge.
 box(1.65,.42,3.1,'#2f6b5b',10.5,.23,5);box(.28,.75,3.1,'#27594c',11.19,.8,5);for(const z of [3.6,6.4])box(1.65,.48,.31,'#2b6253',10.5,.72,z);
 for(const z of [4.15,5.3])box(1.18,.13,1.05,'#3f8472',10.32,.5,z);
 function plant(x,z){cylinder(.32,.25,.48,'#d8b087',x,.24,z);cylinder(.055,.07,.85,'#637a58',x,.72,z);for(let i=0;i<7;i++){const angle=i*2.39;const leaf=sphere(.39,i%2?'#77a76f':'#3f825f',x+Math.cos(angle)*.32,.75+(i%4)*.18,z+Math.sin(angle)*.32,scene,1,.5,1);leaf.rotation.z=Math.sin(angle)*.7;}}
 plant(-10.7,6.9);plant(10.75,-6.8);plant(-10.7,-6.8);
 // Estantería con carpetas.
 box(1.15,2.5,1.5,'#e9e4d9',10.75,1.25,-4.2);
 for(let y=0;y<4;y++)for(let k=0;k<6;k++)box(.05,.38,.15,['#b5533c','#2f6b5b','#d8a13a','#4f6d8f','#f4efe6'][(y*2+k)%5],10.16,.4+y*.58,-4.75+k*.21);
 const workers=new Map(), pickable=[];
 function desk(a,i){
  const [x,z]=locations[i];const group=new THREE.Group();group.position.set(x,0,z);group.userData.agentId=a.id;scene.add(group);
  const accent=a.color;const skin=['#e0ad89','#c58f65','#e6ba99','#bd8260','#c99677','#e3bb9b','#a97455','#e4b899'][i%8];
  const hair=['#39445a','#724939','#342e39','#583e34','#805746','#313b43','#523d4d','#342e35'][i%8];
  // Personal workstation with an accent stripe and dual monitors.
  box(3.25,.13,1.8,'#f7f4ed',0,1.09,0,group);box(3.27,.08,.07,accent,0,1.08,.9,group);
  for(const xx of [-1.42,1.42]){box(.14,1.02,1.44,'#5b5b58',xx,.51,0,group);box(.35,.08,1.48,'#4a4a48',xx,.07,0,group)}
  box(.62,.83,.85,'#dcd7cb',-1.03,.45,-.1,group);for(let yy=.19;yy<=.7;yy+=.14)box(.38,.045,.035,'#a8a295',-1.03,yy,.34,group);
  const monitors=[];
  for(const xx of [-.7,.7]){
   cylinder(.18,.23,.09,'#6b6b68',xx,1.2,-.35,group);box(.09,.45,.09,'#6b6b68',xx,1.4,-.35,group);
   box(1.25,.79,.12,'#2b2b2a',xx,1.75,-.42,group);
   const display=box(1.12,.66,.025,'#565a5e',xx,1.75,-.343,group);monitors.push(display);
   for(let j=0;j<4;j++)box(.4+(j%3)*.2,.035,.018,'#9aa0a6',xx-.16+(j%3)*.1,1.94-j*.12,-.324,group);
  }
  box(.95,.046,.34,'#d9d6cf',0,1.19,.49,group);
  for(let j=0;j<3;j++)for(let k=0;k<10;k++)box(.06,.02,.065,'#ffffff',-.41+k*.09,1.22,.39+j*.091,group);
  box(.19,.06,.26,'#d9d6cf',.75,1.19,.53,group);
  cylinder(.12,.12,.2,accent,1.05,1.25,.55,group);
  // Lámpara de mesa: se enciende solo cuando el agente trabaja.
  const lampOff=new THREE.MeshStandardMaterial({color:'#3a3a39',roughness:.5,emissive:'#ff8a00',emissiveIntensity:0}),bulb=new THREE.MeshStandardMaterial({color:'#e9e4d9',emissive:'#ff9d1a',emissiveIntensity:0}),pool=new THREE.MeshBasicMaterial({color:'#ff9d1a',transparent:true,opacity:0,depthWrite:false});own.push(lampOff,bulb,pool);
  cylinder(.2,.23,.06,'#3a3a39',1.36,1.19,-.45,group);const stem=cylinder(.035,.035,1.15,'#3a3a39',1.36,1.73,-.36,group);stem.rotation.x=.16;
  const shade=cylinder(.13,.4,.42,'#3a3a39',1.36,2.26,-.08,group);shade.material=lampOff;shade.rotation.x=-.5;
  const glow=sphere(.24,'#e9e4d9',1.36,2.1,.02,group);glow.material=bulb;glow.castShadow=false;
  const light=cylinder(.72,.72,.004,'#e9e4d9',.86,1.165,.12,group,32);light.material=pool;light.castShadow=false;light.receiveShadow=false;
  box(.43,.06,.54,'#8f8f8c',-1.3,1.19,.45,group);box(.35,.018,.46,'#ffffff',-1.3,1.23,.45,group);
  // Office chair (seat, caster, and ergonomic back).
  const chair=new THREE.Group();chair.position.set(0,0,1.5);group.add(chair);
  cylinder(.08,.08,.54,'#4a4a48',0,.34,0,chair);
  for(let j=0;j<5;j++){const theta=j*2*Math.PI/5;const leg=box(.09,.07,.66,'#4a4a48',Math.sin(theta)*.27,.12,Math.cos(theta)*.27,chair);leg.rotation.y=theta;sphere(.09,'#2b2b2a',Math.sin(theta)*.5,.09,Math.cos(theta)*.5,chair)}
  box(.8,.14,.7,'#3a3a39',0,.68,0,chair);box(.75,.78,.15,'#444443',0,1.05,.39,chair);
  for(const xx of [-.48,.48]){box(.1,.42,.1,'#6b6b68',xx,.91,.03,chair);box(.18,.07,.46,'#4a4a48',xx,1.13,-.03,chair)}
  // Articulated employee. All props and characters are original geometry.
  const person=new THREE.Group();person.position.set(0,.71,1.38);group.add(person);
  const torso=box(.55,.55,.37,accent,0,.39,0,person);
  sphere(.26,skin,0,.91,-.025,person,1,.98,.91);
  sphere(.263,hair,0,1.035,.025,person,1,.61,.99);
  box(.49,.2,.19,hair,0,.91,.155,person);
  for(const xx of [-.255,.255])sphere(.075,skin,xx,.89,-.02,person);
  for(const xx of [-.10,.10])sphere(.024,'#2e3849',xx,.92,-.245,person,1,1,.55);
  for(const xx of [-.16,.16]){
   const thigh=box(.22,.19,.63,'#3f4a5a',xx,.045,-.22,person);
   box(.2,.43,.21,'#3f4a5a',xx,-.2,-.48,person);box(.22,.13,.38,'#2b2b2a',xx,-.42,-.56,person);
  }
  const arms=[];
  for(const xx of [-.34,.34]){
   const arm=new THREE.Group();arm.position.set(xx,.54,-.03);person.add(arm);
   const u=box(.18,.43,.18,accent,0,-.15,-.03,arm);u.rotation.x=.35;
   const f=box(.16,.17,.5,skin,0,-.28,-.27,arm);f.rotation.x=-.16;sphere(.1,skin,0,-.25,-.52,arm);arms.push(arm);
  }
  const ring=mesh(new THREE.RingGeometry(.86,.96,48),'#171717',0,.022,1.5,group);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.visible=false;
  const anchor=new THREE.Vector3(x,2.75,z-.4);
  workers.set(a.id,{group,arms,monitors,ring,anchor,lampOff,bulb,pool});pickable.push(group);
 }
 agents.forEach(desk);
 function reset(){const aspect=container.clientWidth/Math.max(1,container.clientHeight);let m=aspect<1?1.32:aspect<1.45?1.02:.94;camera.position.set(15.5*m,18*m,24.5*m);controls.target.set(0,-.2,-.2);controls.update();}
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
 reset();resize();const observer=new ResizeObserver(resize);observer.observe(container);
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
 function pick(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickable,true)[0];let cur=hit?.object;while(cur&&!cur.userData.agentId)cur=cur.parent;return cur?.userData.agentId}
 function pointerdown(e){down=[e.clientX,e.clientY]}
 function pointerup(e){if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const id=pick(e);if(id)latest.current.choose(id)}down=null}
 function pointermove(e){if(!down)renderer.domElement.style.cursor=pick(e)?'pointer':'grab'}
 renderer.domElement.addEventListener('pointerdown',pointerdown);renderer.domElement.addEventListener('pointerup',pointerup);renderer.domElement.addEventListener('pointermove',pointermove);
 api.current={reset,zoom:f=>{camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update()},rotate:b=>{controls.autoRotate=b},focus:id=>{const w=workers.get(id);if(!w)return;controls.target.set(w.group.position.x,1.2,w.group.position.z);camera.position.copy(controls.target).add(new THREE.Vector3(5.6,6.3,8));controls.update()}};
 const vector=new THREE.Vector3();let frame;const start=performance.now(),calm=matchMedia('(prefers-reduced-motion:reduce)');
 function render(){const time=(performance.now()-start)/1000,still=calm.matches;controls.update();const state=latest.current;
  workers.forEach((w,id)=>{const a=state.company.agents.find(x=>x.id===id);if(!a)return;const active=state.activeAgent===id||agentStatus(a,state.company.tasks)==='working';
   w.arms.forEach((arm,j)=>arm.rotation.x=active&&!still?Math.sin(time*9+j*2)*.09:0);w.ring.visible=state.chosen===id;
   w.bulb.emissiveIntensity=active?2.4:0;w.pool.opacity=active?.7:0;w.lampOff.emissiveIntensity=active?.75:0;w.lampOff.color.set(active?'#e8940c':'#3a3a39');
   w.monitors.forEach(m=>{m.material=mat(active?'#f3f6f8':a.paused?'#34363a':'#565a5e')});
   const label=labels.current[id];if(label){vector.copy(w.anchor).project(camera);const visible=vector.z>-1&&vector.z<1&&Math.abs(vector.x)<1.15&&Math.abs(vector.y)<1.1;label.style.visibility=visible?'visible':'hidden';label.style.left=(vector.x*.5+.5)*container.clientWidth+'px';label.style.top=(-vector.y*.5+.5)*container.clientHeight+'px';}
  });renderer.render(scene,camera);frame=requestAnimationFrame(render)}
 render();
 return ()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerdown);renderer.domElement.removeEventListener('pointerup',pointerup);renderer.domElement.removeEventListener('pointermove',pointermove);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());own.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();api.current=null;}
}
export default function Office3D({company,chosen,choose,activeAgent}){
 const {lang,tr}=useLang();
 const container=useRef(null),labels=useRef({}),api=useRef(null),latest=useRef({company,chosen,choose,activeAgent});
 const [page,setPage]=useState(0),[rotate,setRotate]=useState(false),[failed,setFailed]=useState(false),[expanded,setExpanded]=useState(false);
 const max=Math.max(0,Math.ceil(company.agents.length/8)-1),current=clamp(page,0,max),agents=company.agents.slice(current*8,current*8+8);
 const signature=agents.map(a=>a.id+'|'+a.name+'|'+a.color).join(';');
 latest.current={company,chosen,choose,activeAgent};
 useEffect(()=>{if(!container.current)return;try{setFailed(false);setRotate(false);return buildWorld(container.current,agents,labels,latest,api)}catch(e){console.warn('3D preview unavailable',e);setFailed(true);}},[signature]);
 useEffect(()=>{container.current?.querySelector('canvas')?.setAttribute('aria-label',tr('3D office: drag to rotate, use the wheel to zoom'))},[signature,lang]);
 useEffect(()=>{const fn=e=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[]);
 const tool=(label,Icon,onClick,extra={})=><button className={'icon-button '+(extra.pressed?'pressed':'')} title={label} aria-label={label} aria-pressed={extra.pressed} disabled={extra.disabled} onClick={onClick}><Icon {...icon}/></button>;
 return <section className={'studio '+(expanded?'studio-expanded':'')} aria-label={tr('Office floor')}>
 <div className="studio-top"><h2>{company.space||tr('Development studio')}</h2><div className="studio-actions">{tool(tr('Zoom in'),Plus,()=>api.current?.zoom(.82))}{tool(tr('Zoom out'),Minus,()=>api.current?.zoom(1.22))}{tool(tr('Reset camera'),RotateCcw,()=>api.current?.reset())}{tool(tr('Auto-rotate'),RefreshCw,()=>{api.current?.rotate(!rotate);setRotate(!rotate)},{pressed:rotate})}{tool(tr(expanded?'Exit full screen':'Full screen'),expanded?X:Maximize,()=>setExpanded(!expanded))}</div></div>
 <div ref={container} className="studio-canvas">{failed?<div className="studio-fallback"><p>{tr('Your device does not support WebGL. Choose an employee from the list.')}</p><div>{agents.map(a=><button key={a.id} onClick={()=>choose(a.id)}>{a.name}<small>{a.role}</small></button>)}</div></div>:agents.map(a=>{const state=activeAgent===a.id?'working':agentStatus(a,company.tasks),Icon=state==='paused'?Pause:LampDesk;return <button key={a.id} className={'studio-label '+(chosen===a.id?'label-selected ':'')+(state==='working'?'on':'')} ref={el=>{labels.current[a.id]=el}} aria-label={a.name+' · '+a.role+' · '+tr(agentStates[state])} onClick={()=>choose(a.id)}><Icon {...icon}/>{a.name}</button>})}</div>
 <div className="studio-bottom"><span className="studio-hint">{tr('Drag to rotate, use the wheel to zoom')}</span><div className="studio-actions"><button className="text-button" disabled={!chosen||failed} onClick={()=>api.current?.focus(chosen)}><Focus {...icon}/>{tr('See their desk')}</button>{max>0&&<>{tool(tr('Previous desks'),ChevronLeft,()=>setPage(current-1),{disabled:current===0})}<span>{tr('{page} of {total}',{page:current+1,total:max+1})}</span>{tool(tr('Next desks'),ChevronRight,()=>setPage(current+1),{disabled:current===max})}</>}</div></div>
 </section>
}
