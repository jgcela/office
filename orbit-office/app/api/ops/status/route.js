import {json} from '../../../../lib/server';
import {db,setup,hash} from '../../../../lib/ops-db';
export const runtime='nodejs';
export async function POST(req){try{const {id,receipt}=await req.json();if(typeof id!=='string'||typeof receipt!=='string'||receipt.length!==64)return json({error:'Referencia no válida.'},400);const sql=db();await setup(sql);const [t]=await sql`SELECT state,kind,draft FROM orbit_tickets WHERE id=${id} AND receipt_hash=${hash(receipt)}`;if(!t)return json({error:'Solicitud no encontrada.'},404);return json({state:t.state,answer:t.state==='answered'&&t.kind==='question'?t.draft?.answer:null})}catch{return json({error:'Soporte no disponible.'},503)}}
