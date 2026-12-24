import {authorized,json} from '../../../../lib/server';
import {db,setup,readiness,productRow,ticketRow,month,secret,hash} from '../../../../lib/ops-db';
import {validateProduct,parseTicket} from '../../../../lib/ops-model.mjs';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export async function GET(req){
 if(!authorized(req))return json({error:'Token de administrador requerido.',readiness:readiness()},401);
 try{const sql=db();await setup(sql);const company=new URL(req.url).searchParams.get('company')||'';
 const products=await sql`SELECT * FROM orbit_products WHERE company=${company} ORDER BY created_at`;
 const tickets=await sql`SELECT t.* FROM orbit_tickets t JOIN orbit_products p ON p.slug=t.product WHERE p.company=${company} ORDER BY t.created_at DESC LIMIT 100`;
 const [settings]=await sql`SELECT * FROM orbit_ops_settings WHERE id='owner'`;const [usage]=await sql`SELECT calls FROM orbit_ops_budget WHERE month=${month()}`;
 return json({products:products.map(productRow),tickets:tickets.map(ticketRow),settings:{enabled:settings.enabled,maxCalls:settings.max_calls},calls:usage?.calls||0,readiness:readiness()});
 }catch{return json({error:'Neon no disponible o sin configurar.',readiness:readiness()},503)}
}
export async function POST(req){
 if(!authorized(req))return json({error:'Token de administrador requerido.'},401);
 try{
 const b=await req.json();const company=typeof b.company==='string'?b.company.slice(0,100):'';if(!company)return json({error:'Empresa requerida.'},400);
 const sql=db();await setup(sql);
 if(b.action==='product'){const p=validateProduct(b);const rows=await sql`INSERT INTO orbit_products (slug,company,name,repo,knowledge,public_intake,auto_support,auto_dev) VALUES (${p.slug},${company},${p.name},${p.repo},${p.knowledge},${p.publicIntake},${p.autoSupport},${p.autoDev}) ON CONFLICT(slug) DO UPDATE SET name=EXCLUDED.name,repo=EXCLUDED.repo,knowledge=EXCLUDED.knowledge,public_intake=EXCLUDED.public_intake,auto_support=EXCLUDED.auto_support,auto_dev=EXCLUDED.auto_dev WHERE orbit_products.company=EXCLUDED.company RETURNING slug`;if(!rows.length)return json({error:'Slug ocupado por otro producto.'},409);return json({ok:true})}
 if(b.action==='settings'){const limit=Number(b.maxCalls);if(!Number.isInteger(limit)||limit<0||limit>10000)return json({error:'Límite inválido.'},400);if(b.enabled&&(!readiness().activation||!readiness().provider||!readiness().worker))return json({error:'Activa el motor, credenciales y worker en el servidor primero.'},409);
 await sql`UPDATE orbit_ops_settings SET enabled=${b.enabled===true},max_calls=${limit} WHERE id='owner'`;return json({ok:true})}
 if(b.action==='ticket'){const t=parseTicket(b);const id=randomUUID();const rows=await sql`INSERT INTO orbit_tickets (id,product,receipt_hash,kind,message,source) SELECT ${id},slug,${hash(secret())},${t.kind},${t.message},'internal' FROM orbit_products WHERE slug=${b.product} AND company=${company} RETURNING id`;return rows.length?json({ok:true,id}):json({error:'Producto no encontrado.'},404)}
 if(b.action==='decision'){
  if(!['approve','close','retry','code'].includes(b.decision))return json({error:'Decisión inválida.'},400);
  let rows;
  if(b.decision==='approve')rows=await sql`UPDATE orbit_tickets t SET state='answered',updated_at=now() FROM orbit_products p WHERE p.slug=t.product AND p.company=${company} AND t.id=${b.id} AND t.state='approval' AND t.kind='question' AND length(coalesce(t.draft->>'answer',''))>0 RETURNING t.id`;
  else if(b.decision==='code')rows=await sql`UPDATE orbit_tickets t SET state='ready',updated_at=now() FROM orbit_products p WHERE p.slug=t.product AND p.company=${company} AND t.id=${b.id} AND t.state='approval' AND t.kind<>'question' AND p.repo<>'' RETURNING t.id`;
  else if(b.decision==='retry')rows=await sql`UPDATE orbit_tickets t SET state='queued',attempts=0,lease=NULL,lease_until=NULL,updated_at=now() FROM orbit_products p WHERE p.slug=t.product AND p.company=${company} AND t.id=${b.id} AND t.state='failed' RETURNING t.id`;
  else rows=await sql`UPDATE orbit_tickets t SET state='closed',updated_at=now() FROM orbit_products p WHERE p.slug=t.product AND p.company=${company} AND t.id=${b.id} AND t.state IN ('approval','answered','pr','failed','ready') RETURNING t.id`;
  return rows.length?json({ok:true}):json({error:'La decisión no es válida para este estado.'},409)
 }
 return json({error:'Acción desconocida.'},400)
 }catch(e){return json({error:'No se pudo guardar. Comprueba los campos y Neon.'},400)}
}
