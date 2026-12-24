// Tarjeta que muestran WhatsApp, iMessage, Slack o LinkedIn al compartir el enlace.
// Si cambias la imagen, cambia también su nombre: las aplicaciones guardan la anterior.
import {locales,translator} from './i18n.mjs';
const images={en:'/card-en-1.jpg',es:'/tarjeta-1.jpg'};
export function card(url,title,description,lang){
 const tr=translator(lang),text={title:tr(title),description:tr(description)};
 const image={url:images[lang],width:1200,height:630,type:'image/jpeg',alt:tr('Miniature office with several agents at their desks and the lamps on')};
 return {...text,openGraph:{type:'website',locale:locales[lang].og,siteName:'Orbit Office',url,...text,images:[image]},twitter:{card:'summary_large_image',...text,images:[image]}};
}
