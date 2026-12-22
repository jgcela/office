import { timingSafeEqual } from 'node:crypto';
export function authorized(req){const secret=process.env.OFFICE_ADMIN_TOKEN;if(!secret)return false;const provided=req.headers.get('authorization')||'';const a=Buffer.from(provided),b=Buffer.from('Bearer '+secret);return a.length===b.length&&timingSafeEqual(a,b)}
export const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
