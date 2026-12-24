// Tarjeta que muestran WhatsApp, iMessage, Slack o LinkedIn al compartir el enlace.
// Si cambias la imagen, cambia también su nombre: las aplicaciones guardan la anterior.
const image={url:'/tarjeta-1.jpg',width:1200,height:630,type:'image/jpeg',alt:'Oficina en miniatura con varios agentes en sus mesas y las lámparas encendidas'};
export const card=(url,title,description)=>({title,description,openGraph:{type:'website',locale:'es_ES',siteName:'Orbit Office',url,title,description,images:[image]},twitter:{card:'summary_large_image',title,description,images:[image]}});
