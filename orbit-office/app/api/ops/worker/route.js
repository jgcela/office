import {json} from '../../../../lib/server';
import {db,setup,bearer,secret,hash} from '../../../../lib/ops-db';
export const runtime='nodejs';
export async function POST(req){
 if(!bearer(req,'OFFICE_CODE_WORKER_TOKEN'))return json({error:'Worker de código no autorizado.'},401);
 if(process.env.OFFICE_CODE_WORKER_ENABLED!=='true')return json({state:'disabled'});
 try{const sql=db();await setup(sql);const b=await req.json();
 if(b.action==='claim'){
 const [settings]=await sql`SELECT enabled FROM orbit_ops_settings WHERE id='owner'`;if(!settings.enabled)return json({state:'paused'});
 await sql`UPDATE orbit_tickets SET state='failed',lease=NULL,lease_until=NULL WHERE state='coding' AND lease_until<now()`;
 const lease=secret();const [job]=await sql`UPDATE orbit_tickets SET state='coding',lease=${hash(lease)},lease_until=now()+interval '45 minutes',updated_at=now() WHERE id=(SELECT t.id FROM orbit_tickets t JOIN orbit_products p ON p.slug=t.product WHERE t.state='ready' AND p.repo<>'' ORDER BY t.created_at FOR UPDATE OF t SKIP LOCKED LIMIT 1) RETURNING *`;
 if(!job)return json({state:'idle'});const [p]=await sql`SELECT repo,name FROM orbit_products WHERE slug=${job.product}`;
 return json({state:'claimed',job:{id:job.id,lease,repo:p.repo,product:p.name,kind:job.kind,message:job.message,plan:job.draft?.plan,review:job.review?.notes,branch:'orbit/'+job.id}})
 }
 if(b.action==='complete'||b.action==='fail'){
 if(typeof b.id!=='string'||typeof b.lease!=='string')return json({error:'Lease inválido.'},400);
 const [job]=await sql`SELECT t.*,p.repo FROM orbit_tickets t JOIN orbit_products p ON p.slug=t.product WHERE t.id=${b.id} AND t.lease=${hash(b.lease)} AND t.state='coding' AND t.lease_until>now()`;if(!job)return json({error:'Lease expirado o inválido.'},409);
 const url=typeof b.prUrl==='string'?b.prUrl:'';
 if(b.action==='complete'){
 const u=new URL(url);if(u.origin!=='https://github.com'||!u.pathname.startsWith('/'+job.repo+'/pull/')||!/^\d+$/.test(u.pathname.slice(('/'+job.repo+'/pull/').length))||u.search||u.hash)return json({error:'PR fuera del repositorio autorizado.'},400);
 }
 const rows=await sql`UPDATE orbit_tickets SET state=${b.action==='complete'?'pr':'failed'},pr_url=${b.action==='complete'?url:null},lease=NULL,lease_until=NULL,updated_at=now() WHERE id=${b.id} AND lease=${hash(b.lease)} AND state='coding' AND lease_until>now() RETURNING id`;
 return rows.length?json({ok:true}):json({error:'Lease expirado.'},409)
 }
 return json({error:'Acción inválida.'},400)
 }catch{return json({error:'No se pudo ejecutar el worker.'},503)}
}
