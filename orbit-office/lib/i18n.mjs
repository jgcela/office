// Idioma de la interfaz. El texto en inglés del código es la clave; lib/es.mjs tiene la traducción.
// Si falta una traducción se muestra el inglés, y tests/i18n.test.mjs falla.
import es from './es.mjs';
export const defaultLang='en',langCookie='orbit-lang';
export const locales={en:{name:'English',tag:'en-US',og:'en_US'},es:{name:'Español',tag:'es-ES',og:'es_ES'}};
export const pickLang=x=>Object.hasOwn(locales,x||'')?x:defaultLang;
const dictionaries={es};
export function translator(lang){
 const words=dictionaries[pickLang(lang)]||{};
 // Lo que no está en el diccionario (nombres, respuestas, historial antiguo) pasa sin cambios.
 return (key,params)=>{const text=Object.hasOwn(words,key)?words[key]:key;return params?text.replace(/\{(\w+)\}/g,(whole,name)=>name in params?params[name]:whole):text};
}
