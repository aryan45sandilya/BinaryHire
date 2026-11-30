const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const net = require('node:net');
const secret='test-secret-with-at-least-thirty-two-characters';
let directory,child,base,db,admin,recruiter;
function token(id, extra={}) {
 const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
 const payload=Buffer.from(JSON.stringify({id,exp:Math.floor(Date.now()/1000)+600,...extra})).toString('base64url');
 return `${header}.${payload}.${crypto.createHmac('sha256',secret).update(`${header}.${payload}`).digest('base64url')}`;
}
async function request(route,method='GET',body,authorization) {
 const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json',...(authorization?{Authorization:`Bearer ${authorization}`}:{})},body:body?JSON.stringify(body):undefined});
 return {status:response.status,body:await response.json()};
}
before(async()=>{
 directory=fs.mkdtempSync(path.join(os.tmpdir(),'binaryhire-access-'));
 const server=net.createServer(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;await new Promise(resolve=>server.close(resolve));base=`http://127.0.0.1:${port}`;
 db={users:[{id:'admin',name:'Admin',email:'admin@example.test',role:'Admin'}, {id:'recruiter',name:'Recruiter',email:'recruiter@example.test',role:'Recruiter'}, {id:'other',name:'Other',email:'other@example.test',role:'Recruiter'}, {id:'demo',name:'Demo',email:'demo@example.test',role:'Admin',salt:'default-salt',passwordHash:'unused'}],jobs:[],candidates:[{id:'mine',recruiterId:'recruiter',name:'Own',createdAt:'original'},{id:'theirs',recruiterId:'other',name:'Private'}],logs:[{userId:'other',action:'Private activity'},{userId:'recruiter',action:'Own activity'}]};
 fs.writeFileSync(path.join(directory,'server-db.json'),JSON.stringify(db));
 child=spawn(process.execPath,[path.join(__dirname,'../dist/server.cjs')],{cwd:directory,env:{...process.env,NODE_ENV:'production',PORT:String(port),JWT_SECRET:secret,GROQ_API_KEY:''},stdio:['ignore','pipe','pipe']});
 let output='';child.stdout.on('data',data=>output+=data);child.stderr.on('data',data=>output+=data);
 let ready=false;for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error(output);try{await fetch(base+'/api/jobs');ready=true;break;}catch{await new Promise(resolve=>setTimeout(resolve,100));}}
 assert.ok(ready,output);admin=token('admin');recruiter=token('recruiter');
});
after(async()=>{if(child&&child.exitCode===null){child.kill();await new Promise(resolve=>child.once('exit',resolve));}if(directory)fs.rmSync(directory,{recursive:true,force:true});});
test('candidate data requires authentication',async()=>assert.equal((await request('/api/candidates')).status,401));
test('public registration cannot self-assign administrator',async()=>{
 const result=await request('/api/auth/register','POST',{name:'Applicant',email:'new@example.test',password:'safe-test-password-2026',role:'Admin'});
 assert.equal(result.status,201);assert.equal(result.body.user.role,'Recruiter');
 assert.equal((await request('/api/jobs','POST',{title:'Role',department:'Tech',employmentType:'Full-time'},result.body.token)).status,403);
 assert.deepEqual((await request('/api/candidates','GET',undefined,result.body.token)).body,[]);
});
test('recruiters only see their own candidates and activity',async()=>{
 assert.deepEqual((await request('/api/candidates','GET',undefined,recruiter)).body.map(c=>c.id),['mine']);
 assert.equal((await request('/api/candidates?limit=1','GET',undefined,recruiter)).body.total,1);
 assert.equal((await request('/api/logs','GET',undefined,recruiter)).body.every(log=>log.userId==='recruiter'),true);
});
test('cross-recruiter updates, deletion, favorites and screening are denied',async()=>{
 for(const [route,method,body] of [['/api/candidates/theirs','PUT',{name:'Overwritten'}],['/api/candidates/theirs','DELETE'],['/api/candidates/theirs/favorite','POST',{}],['/api/ai/screen','POST',{candidateId:'theirs',customJobDescription:'Role'}]])assert.equal((await request(route,method,body,recruiter)).status,403);
});
test('candidate updates preserve identity and ownership',async()=>{
 const response=await request('/api/candidates/mine','PUT',{name:'Updated',id:'forged',recruiterId:'other',recruiterName:'Forged',createdAt:'forged'},recruiter);
 assert.equal(response.status,200);assert.equal(response.body.id,'mine');assert.equal(response.body.recruiterId,'recruiter');assert.equal(response.body.createdAt,'original');
});
test('administrator can create jobs',async()=>assert.equal((await request('/api/jobs','POST',{title:'Role',department:'Tech',employmentType:'Full-time'},admin)).status,201));
test('expired or missing-expiry tokens are denied',async()=>{
 assert.equal((await request('/api/candidates','GET',undefined,token('admin',{exp:0}))).status,401);
 assert.equal((await request('/api/candidates','GET',undefined,token('admin',{exp:undefined}))).status,401);
});
test('public seed accounts cannot authenticate in production',async()=>assert.equal((await request('/api/auth/login','POST',{email:'demo@example.test',password:'password123'})).status,401));
test('tokens cannot retain deleted accounts or outdated permissions',async()=>{
 const filename=path.join(directory,'server-db.json');const current=JSON.parse(fs.readFileSync(filename,'utf8'));current.users=current.users.filter(user=>user.id!=='other');current.users.find(user=>user.id==='admin').role='Recruiter';fs.writeFileSync(filename,JSON.stringify(current));
 assert.equal((await request('/api/candidates','GET',undefined,token('other'))).status,401);
 assert.equal((await request('/api/jobs','POST',{title:'Role',department:'Tech',employmentType:'Full-time'},admin)).status,403);
});
test('corrupt database is not silently replaced with demo data',async()=>{
 const filename=path.join(directory,'server-db.json');const original=fs.readFileSync(filename,'utf8');
 try {fs.writeFileSync(filename,'{corrupt');const response=await fetch(base+'/api/jobs');assert.equal(response.status,500);assert.equal(fs.readFileSync(filename,'utf8'),'{corrupt');}
 finally {fs.writeFileSync(filename,original);}
});
test('production refuses absent, short and public default signing secrets',()=>{
 const {spawnSync}=require('node:child_process');
 for(const value of ['','short','binaryhire_default_secure_jwt_secret_key_2026']){
  const result=spawnSync(process.execPath,[path.join(__dirname,'../dist/server.cjs')],{cwd:directory,env:{...process.env,NODE_ENV:'production',JWT_SECRET:value,GROQ_API_KEY:''},encoding:'utf8',timeout:10000});
  assert.notEqual(result.status,0);assert.match(result.stderr,/Set JWT_SECRET/);
 }
});
test('administrator provisioning creates a secure account and refuses overwrites',()=>{
 const {spawnSync}=require('node:child_process');const env={...process.env,ADMIN_EMAIL:'private-admin@example.test',ADMIN_PASSWORD:'private-test-password-2026'};
 const invoke=()=>spawnSync(process.execPath,[path.join(__dirname,'../scripts/create-admin.cjs')],{cwd:directory,env,encoding:'utf8',timeout:10000});
 assert.equal(invoke().status,0);const user=JSON.parse(fs.readFileSync(path.join(directory,'server-db.json'),'utf8')).users.find(user=>user.email===env.ADMIN_EMAIL);
 assert.equal(user.role,'Admin');assert.equal(user.passwordAlgorithm,'scrypt');assert.equal(user.passwordHash,crypto.scryptSync(env.ADMIN_PASSWORD,user.salt,64).toString('hex'));assert.equal(invoke().status,1);
});
