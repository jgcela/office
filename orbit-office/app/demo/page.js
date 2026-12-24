'use client';
import {useEffect,useState} from 'react';
import OfficeApp from '../office-app';
import {useLang} from '../lang';
import {demoOffice} from '../../lib/demo.mjs';
// Cada idioma tiene su propia oficina de ejemplo. La clave sin sufijo es la que ya existía en español.
const storageKey=lang=>lang==='es'?'orbit-demo-v1':'orbit-demo-v1-'+lang;
export default function Demo(){
 const {lang,tr}=useLang(),[run,setRun]=useState(0),[demo,setDemo]=useState(null);
 useEffect(()=>{let d;try{d=JSON.parse(localStorage.getItem(storageKey(lang)))}catch{}setDemo({lang,office:d?.companies?.length?d:demoOffice(lang)})},[lang]);
 if(!demo)return <div className="loading">{tr('Opening the demo…')}</div>;
 return <OfficeApp key={demo.lang+run} guest storageKey={storageKey(demo.lang)} initial={demo.office} onReset={()=>{setDemo({lang,office:demoOffice(lang)});setRun(run+1)}}/>;
}
