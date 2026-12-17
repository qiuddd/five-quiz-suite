import {createHmac,randomBytes,scrypt,scryptSync,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const checkPassword=promisify(scrypt);
const sessionSeconds=8*60*60;
const lockWindow=10*60*1000;
const loopback=['127.0.0.1','::1','::ffff:127.0.0.1'];
const localHost=/^(127\.0\.0\.1|localhost|\[::1\])(:[0-9]+)?$/i;
const cookieToken=/^[a-f0-9]{64}$/;
function fixedOrigin(value){
 if(!value)return null;
 try{
  const url=new URL(value);
  if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash)return url.origin;
 }catch{}
 return null;
}
function safeDestination(value){
 if(typeof value!=='string'||!/^\/admin(?:\/(?:codes|questions|reports|report\/[a-f0-9]{36}))?\/?(?:\?|$)/.test(value))return '/admin';
 if(/[\\\r\n]/.test(value))return '/admin';
 return value;
}

export function createAdminAuth(db,fail){
 const password=process.env.TALENT_ADMIN_PASSWORD||'';
 const secure=process.env.TALENT_SECURE==='1';
 const production=secure||process.env.NODE_ENV==='production';
 const givenOrigin=process.env.TALENT_ADMIN_ORIGIN||'';
 const origin=fixedOrigin(givenOrigin);
 const originReady=(!givenOrigin||!!origin)&&(!production||(secure&&origin?.startsWith('https://')));
 const salt=password.length>=16?randomBytes(16):null;
 const environmentCredentials=salt?{salt,verifier:scryptSync(password,salt,32),sessionKey:password}:null;
 const cookieName=secure?'__Host-talent_admin':'talent_admin';
 const attempts=new Map();
 let allAttempts={expires:0,count:0};
 db.exec(`CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS admin_credentials (id INTEGER PRIMARY KEY CHECK(id=1), salt BLOB NOT NULL, verifier BLOB NOT NULL)`);
 const readCredentials=db.prepare('SELECT salt,verifier FROM admin_credentials WHERE id=1');
 const addCredentials=db.prepare('INSERT OR IGNORE INTO admin_credentials(id,salt,verifier) VALUES(1,?,?)');
 const lookup=db.prepare('SELECT 1 FROM admin_sessions WHERE token=? AND expires>?');
 const insert=db.prepare('INSERT INTO admin_sessions VALUES(?,?)');
 const remove=db.prepare('DELETE FROM admin_sessions WHERE token=?');
 const prune=db.prepare('DELETE FROM admin_sessions WHERE expires<=?');
 prune.run(Date.now());
 setInterval(()=>{
  const now=Date.now();
  prune.run(now);
  for(const [ip,entry] of attempts)if(entry.expires<=now)attempts.delete(ip);
 },60000).unref();
 function loginRequired(){return production||!!password||!!readCredentials.get();}
 function credentials(){
  if(password)return environmentCredentials;
  const stored=readCredentials.get();
  return stored?{...stored,sessionKey:stored.verifier}:null;
 }
 function digest(token,key){return createHmac('sha256',key).update(token).digest('hex');}
 function tokenFor(req){
  const token=(req.headers.cookie||'').split(';').map(value=>value.trim()).find(value=>value.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  return cookieToken.test(token||'')?token:null;
 }
 function gate(req){
  if(!production&&(!loopback.includes(req.socket.remoteAddress)||!localHost.test(req.headers.host||''))){
   return {status:403,message:'管理后台仅可在运行服务的电脑上访问'};
  }
  if(!loginRequired())return null;
  const access=credentials();
  if(!originReady||!access)return {status:503,message:'后台尚未配置。请检查管理员密码和 HTTPS 部署设置。'};
  const token=tokenFor(req);
  if(token&&lookup.get(digest(token,access.sessionKey),Date.now()))return null;
  return {status:401,message:'请先登录后台'};
 }
 function checkPost(req){
  const source=req.headers.origin;
  const expectedOrigin=origin||(secure?'https://':'http://')+req.headers.host;
  const wrongOrigin=loginRequired()?source!==expectedOrigin:source&&source!=='http://'+req.headers.host&&source!=='https://'+req.headers.host;
  if(wrongOrigin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||
   !/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(403,'请从后台页面提交操作');
 }
 function cookie(res,value,maxAge){
  res.setHeader('Set-Cookie',`${cookieName}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure?'; Secure':''}`);
 }
 function startSession(req,res,key){
  const previous=tokenFor(req);
  if(previous)remove.run(digest(previous,key));
  const token=randomBytes(32).toString('hex');
  insert.run(digest(token,key),Date.now()+sessionSeconds*1000);
  cookie(res,token,sessionSeconds);
 }
 async function setup(req,res,data){
  if(loginRequired())fail(409,'管理员密码已经设置');
  if(req.headers.origin!=='http://'+req.headers.host)fail(403,'请在本机后台页面设置密码');
  const value=typeof data.password==='string'?data.password:'';
  if(value.trim().length<16||value.length>512)fail(400,'管理员密码须为 16 至 512 字符');
  if(value!==data.confirmation)fail(400,'两次输入的密码不一致');
  const salt=randomBytes(16);
  const verifier=await checkPassword(value,salt,32);
  if(!addCredentials.run(salt,verifier).changes)fail(409,'管理员密码已经设置');
  startSession(req,res,verifier);
  return {url:safeDestination(data.next)};
 }
 async function login(req,res,data){
  const access=gate(req);
  if(access&&access.status!==401)fail(access.status,access.message);
  if(!loginRequired())return {url:'/admin'};
  const accessCredentials=credentials();
  const now=Date.now(),source=req.socket.remoteAddress||'unknown';
  const existing=attempts.get(source);
  const sourceAttempts=existing?.expires>now?existing:{expires:now+lockWindow,count:0};
  if(allAttempts.expires<=now)allAttempts={expires:now+lockWindow,count:0};
  if(sourceAttempts.count>=8||allAttempts.count>=60){
   const until=sourceAttempts.count>=8?sourceAttempts.expires:allAttempts.expires;
   res.setHeader('Retry-After',String(Math.ceil((until-now)/1000)));
   fail(429,'登录尝试过多，请稍后再试');
  }
  sourceAttempts.count++;allAttempts.count++;attempts.set(source,sourceAttempts);
  const candidate=typeof data.password==='string'?data.password:'';
  if(candidate.length>512||!timingSafeEqual(await checkPassword(candidate,accessCredentials.salt,32),accessCredentials.verifier))fail(401,'管理员密码不正确');
  attempts.delete(source);
  startSession(req,res,accessCredentials.sessionKey);
  return {url:safeDestination(data.next)};
 }
 function logout(req,res){
  const token=tokenFor(req);
  const access=credentials();
  if(token&&access)remove.run(digest(token,access.sessionKey));
  cookie(res,'',0);
  return {url:'/admin/login'};
 }
 return {get loginRequired(){return loginRequired();},gate,checkPost,setup,login,logout};
}
