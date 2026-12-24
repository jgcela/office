import {neon} from '@neondatabase/serverless';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
export const hash=s=>createHash('sha256').update(s).digest('hex');
export const secret=()=>randomBytes(32).toString('hex');
export function bearer(req,env){const key=process.env[env];if(!key)return false;const a=Buffer.from(req.headers.get('authorization')||''),b=Buffer.from('Bearer '+key);return a.length===b.length&&timingSafeEqual(a,b)}
export function db(){if(!process.env.DATABASE_URL)throw Error('Neon no está configurado.');return neon(process.env.DATABASE_URL)}
export async function setup(sql){
 await sql`CREATE TABLE IF NOT EXISTS orbit_products (slug text PRIMARY KEY, company text NOT NULL, name text NOT NULL, repo text NOT NULL DEFAULT '', knowledge text NOT NULL DEFAULT '', public_intake boolean NOT NULL DEFAULT false, auto_support boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now())`;
 await sql`ALTER TABLE orbit_products ADD COLUMN IF NOT EXISTS auto_dev boolean NOT NULL DEFAULT false`;
 await sql`CREATE TABLE IF NOT EXISTS orbit_tickets (id text PRIMARY KEY, product text NOT NULL REFERENCES orbit_products(slug), receipt_hash text NOT NULL, kind text NOT NULL, message text NOT NULL, source text NOT NULL, state text NOT NULL DEFAULT 'queued', stage text NOT NULL DEFAULT 'draft', draft jsonb, review jsonb, attempts integer NOT NULL DEFAULT 0, lease text, lease_until timestamptz, pr_url text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`;
 await sql`CREATE INDEX IF NOT EXISTS orbit_tickets_queue ON orbit_tickets(state,created_at)`;
 await sql`CREATE TABLE IF NOT EXISTS orbit_ops_budget (month text PRIMARY KEY, calls integer NOT NULL DEFAULT 0)`;
 await sql`CREATE TABLE IF NOT EXISTS orbit_ops_settings (id text PRIMARY KEY, enabled boolean NOT NULL DEFAULT false, max_calls integer NOT NULL DEFAULT 40)`;
 await sql`INSERT INTO orbit_ops_settings(id) VALUES ('owner') ON CONFLICT DO NOTHING`;
}
export function readiness(){return {neon:!!process.env.DATABASE_URL,worker:!!process.env.OFFICE_WORKER_TOKEN,provider:!!(process.env.ANTHROPIC_API_KEY&&process.env.ANTHROPIC_MODEL),activation:process.env.OFFICE_AUTONOMY_ENABLED==='true',codeWorker:!!process.env.OFFICE_CODE_WORKER_TOKEN}}
export const productRow=p=>({slug:p.slug,company:p.company,name:p.name,repo:p.repo,knowledge:p.knowledge,publicIntake:p.public_intake,autoSupport:p.auto_support,autoDev:p.auto_dev});
export const ticketRow=t=>({id:t.id,product:t.product,kind:t.kind,message:t.message,source:t.source,state:t.state,stage:t.stage,draft:t.draft,review:t.review,attempts:t.attempts,prUrl:t.pr_url,createdAt:t.created_at});
export const month=()=>new Date().toISOString().slice(0,7);
