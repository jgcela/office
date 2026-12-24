import {neon} from '@neondatabase/serverless';
import {authorized,json} from '../../../lib/server';
import {seed} from '../../../lib/seed.mjs';
export const runtime='nodejs';
export async function GET(req){
 if(!authorized(req))return json({error:'Acceso no autorizado'},401);
 if(!process.env.DATABASE_URL)return json({enabled:false,seed:seed()});
 try{const sql=neon(process.env.DATABASE_URL);await sql`CREATE TABLE IF NOT EXISTS orbit_state (id text primary key, data jsonb not null, revision integer not null default 1)`;const [row]=await sql`SELECT data, revision FROM orbit_state WHERE id='owner'`;return json({enabled:true,state:row?.data??null,revision:row?.revision??0,...(row?{}:{seed:seed()})})}catch{return json({error:'Base de datos no disponible'},503)}
}
export async function PUT(req){
 if(!process.env.DATABASE_URL||!authorized(req))return json({error:'Sin acceso a Neon'},403);
 try{const {state,revision}=await req.json();if(!Array.isArray(state?.companies)||JSON.stringify(state).length>2000000||!Number.isInteger(revision))return json({error:'Datos inválidos'},400);
 const sql=neon(process.env.DATABASE_URL);const rows=revision===0?await sql`INSERT INTO orbit_state (id,data,revision) VALUES ('owner',${JSON.stringify(state)}::jsonb,1) ON CONFLICT DO NOTHING RETURNING revision`:await sql`UPDATE orbit_state SET data=${JSON.stringify(state)}::jsonb, revision=revision+1 WHERE id='owner' AND revision=${revision} RETURNING revision`;
 return rows.length?json({revision:rows[0].revision}):json({error:'Conflicto de versión. Vuelve a sincronizar.'},409)}catch{return json({error:'No se pudo guardar en Neon'},503)}
}
