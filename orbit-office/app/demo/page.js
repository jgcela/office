'use client';
import {useEffect,useState} from 'react';
import OfficeApp from '../office-app';
import {demoOffice} from '../../lib/demo.mjs';
const KEY='orbit-demo-v1';
export default function Demo(){
 const [run,setRun]=useState(0),[initial,setInitial]=useState(null);
 useEffect(()=>{let d;try{d=JSON.parse(localStorage.getItem(KEY))}catch{}setInitial(d?.companies?.length?d:demoOffice())},[]);
 if(!initial)return <div className="loading">Abriendo la demo…</div>;
 return <OfficeApp key={run} guest initial={initial} onReset={()=>{setInitial(demoOffice());setRun(run+1)}}/>;
}
