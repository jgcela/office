// Run this adapter in an isolated, dedicated runner, never on a production host.
import {spawn} from 'node:child_process';
const {ORBIT_URL,ORBIT_CODE_TOKEN,ORBIT_ALLOWED_REPOS,ORBIT_CODE_EXECUTABLE}=process.env;
if(!ORBIT_URL||!ORBIT_CODE_TOKEN||!ORBIT_ALLOWED_REPOS||!ORBIT_CODE_EXECUTABLE)throw Error('Missing runner configuration');
const origin=new URL(ORBIT_URL);
if(origin.protocol!=='https:')throw Error('HTTPS required');
const allow=new Set(ORBIT_ALLOWED_REPOS.split(',').map(x=>x.trim()));
async function request(body){
 const res=await fetch(new URL('/api/ops/worker',origin),{method:'POST',headers:{Authorization:'Bearer '+ORBIT_CODE_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Worker HTTP '+res.status);return res.json();
}
function run(job){return new Promise((resolve,reject)=>{
 // Do not pass the Orbit token to the external executable. Restrict other credentials on the runner.
 const env={...process.env};delete env.ORBIT_CODE_TOKEN;
 const child=spawn(ORBIT_CODE_EXECUTABLE,[],{shell:false,env,stdio:['pipe','pipe','inherit']});
 let out='';const timer=setTimeout(()=>{child.kill('SIGKILL');reject(Error('Runner timed out'))},35*60*1000);
 child.stdout.on('data',b=>{out+=b;if(out.length>100000){child.kill('SIGKILL');reject(Error('Output too large'))}});
 child.on('error',e=>{clearTimeout(timer);reject(e)});child.on('close',code=>{clearTimeout(timer);try{if(code!==0)throw Error('Runner failed');resolve(JSON.parse(out))}catch(e){reject(e)}});
 child.stdin.end(JSON.stringify(job));
 });}
const claim=await request({action:'claim'});
if(claim.state!=='claimed'){console.log(claim.state);process.exit(0)}
const {job}=claim;const {id,lease,...task}=job;
try{if(!allow.has(job.repo))throw Error('Repository not allowed');const result=await run(task);if(typeof result.prUrl!=='string')throw Error('PR URL required');await request({action:'complete',id,lease,prUrl:result.prUrl});console.log('PR submitted for review')}catch(e){await request({action:'fail',id,lease});console.error(e.message);process.exitCode=1}
