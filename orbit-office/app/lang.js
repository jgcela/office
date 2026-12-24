'use client';
import {createContext,useContext,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {langCookie,locales,translator} from '../lib/i18n.mjs';
const Lang=createContext(null);
export const useLang=()=>useContext(Lang);
export function LangProvider({initial,children}){
 const [lang,setLang]=useState(initial),router=useRouter();
 const value=useMemo(()=>{const {tag}=locales[lang];return {lang,tag,tr:translator(lang),
  date:d=>new Date(d).toLocaleString(tag,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),
  // La cookie permite que el servidor envíe la página ya en el idioma elegido; refresh actualiza el título.
  change:next=>{document.cookie=`${langCookie}=${next};path=/;max-age=31536000;samesite=lax`+(location.protocol==='https:'?';secure':'');document.documentElement.lang=next;setLang(next);router.refresh()}}},[lang,router]);
 return <Lang.Provider value={value}>{children}</Lang.Provider>;
}
export function LangSwitch(){
 const {lang,tr,change}=useLang();
 return <div className="lang-switch" role="group" aria-label={tr('Language')}>{Object.entries(locales).map(([id,{name}])=><button type="button" key={id} lang={id} title={name} aria-label={name} aria-pressed={lang===id} onClick={()=>change(id)}>{id.toUpperCase()}</button>)}</div>;
}
