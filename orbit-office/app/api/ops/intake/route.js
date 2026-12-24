import {json} from '../../../../lib/server';
import {db,setup,secret,hash,bearer} from '../../../../lib/ops-db';
import {parseTicket} from '../../../../lib/ops-model.mjs';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export async function GET(req){try{const sql=db();await setup(sql);const slug=new URL(req.url).searchParams.get('product');const [p]=await sql`SELECT slug,name FROM orbit_products WHERE slug=${slug} AND public_intake=true`;return p?json(p):json({error:'Este canal de soporte no está habilitado.'},404)}catch{return json({error:'Soporte no configurado.'},503)}}
export async function POST(req){try{if(Number(req.headers.get('content-length')||0)>16000)return json({error:'Mensaje demasiado largo.'},413);
 const b=await req.json(),t=parseTicket(b),sql=db();await setup(sql);const trusted=bearer(req,'OFFICE_INTAKE_TOKEN');if(t.kind==='monitor'&&!trusted)return json({error:'Solo integración interna.'},403);
 const id=randomUUID(),receipt=secret();const source=trusted?'monitor':'customer';
 // The advisory transaction lock serializes per-product intake, preventing a race around the daily cap.
 const results=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtext(${String(b.product)}))`,sql`INSERT INTO orbit_tickets (id,product,receipt_hash,kind,message,source) SELECT ${id},p.slug,${hash(receipt)},${t.kind},${t.message},${source} FROM orbit_products p WHERE p.slug=${b.product} AND (p.public_intake OR ${trusted}) AND (SELECT count(*) FROM orbit_tickets WHERE product=p.slug AND created_at>=now()-interval '24 hours')<50 RETURNING id`]);
 if(!results[1]?.length)return json({error:'Canal no disponible o límite diario alcanzado.'},429);
 return json({id,receipt,state:'queued'},202)
 }catch{return json({error:'Solicitud inválida o soporte no configurado.'},400)}}
