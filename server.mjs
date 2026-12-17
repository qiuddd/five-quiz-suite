import {publishing} from './quiz-content/publishing.mjs';
import {createServer} from 'node:http';
import {randomBytes, randomInt, createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {createReadStream, existsSync, statSync} from 'node:fs';
import {resolve, extname, sep} from 'node:path';
import {quizFor,questionBank} from './quiz-content/index.mjs';
import {createAdminAuth} from './admin-auth.mjs';

const db=new DatabaseSync(process.env.TALENT_DB || 'talent.sqlite');
db.exec(`PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS codes (
 code TEXT PRIMARY KEY, device TEXT, activated INTEGER,
 progress TEXT NOT NULL DEFAULT '{}', cursor INTEGER NOT NULL DEFAULT 1, rev INTEGER NOT NULL DEFAULT 0,
 report_id TEXT UNIQUE, report TEXT, created INTEGER);
 CREATE TABLE IF NOT EXISTS events (name TEXT NOT NULL, code TEXT NOT NULL, at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS demo_runs (code TEXT PRIMARY KEY);
 CREATE INDEX IF NOT EXISTS codes_device ON codes(device);
 CREATE INDEX IF NOT EXISTS events_name_at ON events(name,at);`);
const codeColumns=new Set(db.prepare('PRAGMA table_info(codes)').all().map(column=>column.name));
if(!codeColumns.has('note'))db.exec("ALTER TABLE codes ADD COLUMN note TEXT NOT NULL DEFAULT ''");
if(!codeColumns.has('revoked'))db.exec('ALTER TABLE codes ADD COLUMN revoked INTEGER');
if(!codeColumns.has('quiz'))db.exec("ALTER TABLE codes ADD COLUMN quiz TEXT NOT NULL DEFAULT 'talent'");
db.exec('CREATE INDEX IF NOT EXISTS codes_created ON codes(created)');
if(!codeColumns.has('bank_version'))db.exec('ALTER TABLE codes ADD COLUMN bank_version INTEGER');
if(!codeColumns.has('gender'))db.exec('ALTER TABLE codes ADD COLUMN gender TEXT');
const banks=publishing(db,fail);
const ttl=86400000;
const clean=db.prepare("UPDATE codes SET report=NULL, gender=NULL, progress='{}' WHERE created<=? AND report IS NOT NULL");
const expire=()=>clean.run(Date.now()-ttl);
const find=db.prepare('SELECT * FROM codes WHERE code=?');
const event=db.prepare('INSERT INTO events VALUES(?,?,?)');
const randomCode=()=>Array.from({length:8},()=>{const chars='ABCDEFGHJKMNPQRSTUVWXYZ23456789';return chars[randomInt(chars.length)];}).join('');
const add=db.prepare('INSERT OR IGNORE INTO codes(code,note,quiz) VALUES(?,?,?)');

const markDemo=db.prepare('INSERT OR IGNORE INTO demo_runs VALUES(?)');
const hasDemo=db.prepare('SELECT 1 FROM demo_runs WHERE code=?');
function transaction(operation){
 db.exec('BEGIN IMMEDIATE');
 try{const result=operation();db.exec('COMMIT');return result;}
 catch(error){db.exec('ROLLBACK');throw error;}
}
function requestedQuiz(id='talent'){
 if(!quizFor(id))fail(400,'没有这个测评项目');
 return id;
}
function createCodes(count=300,note=''){
 if(!Number.isInteger(count)||count<1||count>300) fail(400,'制码数量须在 1 至 300 之间');
 return transaction(()=>{
  const codes=[];
  while(codes.length<count){ const code=randomCode();if(add.run(code,note,'').changes) codes.push(code); }
  return codes;
 });
}
function summarize(row){
 return {code:row.code,state:!row.device?(row.quiz?'transfer':'inactive'):!row.report_id?'active':row.created>Date.now()-ttl?'reported':'expired',
  activated:row.activated,created:row.created,cursor:row.cursor,note:row.note||'',quiz:row.quiz,total:quizFor(row.quiz)?.questions.length??null,canRename:!row.device&&row.rev===0,
  remainingSeconds:row.created?Math.max(0,Math.ceil((row.created+ttl-Date.now())/1000)):null};
}
function codeKey(value){return typeof value==='string'?value.replace(/\s/g,'').toUpperCase():'';}
function codeNote(value){
 const note=typeof value==='string'?value.trim():'';
 if(note.length>120)fail(400,'备注最多 120 字');
 return note;
}
const inventory='revoked IS NULL AND code NOT IN (SELECT code FROM demo_runs)';
const inventoryColumns='code,device,activated,cursor,rev,report_id,created,note,quiz';
function codeFilter(params){
 const parts=[inventory],args=[];
 const search=(params.get('q')||'').trim().slice(0,120);
 if(search){parts.push('(instr(code,?)>0 OR instr(note,?)>0)');args.push(search.toUpperCase(),search);}
 if(params.get('quiz')){parts.push('quiz=?');args.push(params.get('quiz')==='unbound'?'':requestedQuiz(params.get('quiz')));}
 switch(params.get('state')){
  case 'inactive':parts.push("device IS NULL AND quiz=''");break;
  case 'transfer':parts.push("device IS NULL AND quiz<>''");break;
  case 'active':parts.push('device IS NOT NULL AND report_id IS NULL');break;
  case 'reported':parts.push('created>?');args.push(Date.now()-ttl);break;
  case 'expired':parts.push('created<=?');args.push(Date.now()-ttl);break;
 }
 return {where:parts.join(' AND '),args};
}
function paginate(params,total){
 const size=40;
 const page=Math.min(Math.max(1,Number.parseInt(params.get('page'),10)||1),Math.max(1,Math.ceil(total/size)));
 return {total,page,size,offset:(page-1)*size};
}
function adminRecord(code){
 const row=find.get(code);
 if(!row||row.revoked!==null||hasDemo.get(code))fail(404,'找不到该授权码');
 return row;
}
function saveCode(data){
 const original=codeKey(data.original);
 const code=codeKey(data.code);
 const note=codeNote(data.note);
 if(!/^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$/.test(code)&&code!==original)fail(400,'请使用 8 位授权码，避免 O、I、L、0、1 等易混字符');
 if(!code)fail(400,'请输入 8 位授权码');
 return transaction(()=>{
  if(!original){
   if(!add.run(code,note,'').changes)fail(409,'这个授权码已使用，请换一个');
  }else{
   const previous=adminRecord(original);
   if(code!==original){
    if(!summarize(previous).canRename)fail(409,'曾经激活的授权码只可编辑备注');
    if(find.get(code))fail(409,'这个授权码已使用，请换一个');
    db.prepare('UPDATE codes SET code=?,note=? WHERE code=?').run(code,note,original);
   }else db.prepare('UPDATE codes SET note=? WHERE code=?').run(note,original);
  }
  return summarize(find.get(code));
 });
}
function removeCodes(scope,code){
 const where=scope==='one'?inventory+' AND code=?':scope==='inactive'?inventory+" AND device IS NULL AND quiz=''":inventory;
 const args=scope==='one'?[code]:[];
 const result=db.prepare(`UPDATE codes SET revoked=?,progress='{}',gender=NULL,note='',rev=rev+1 WHERE ${where}`).run(Date.now(),...args);
 if(scope==='one'&&!result.changes)fail(404,'找不到该授权码');
 return {removed:result.changes};
}
function reportSummary(row){
 return {code:row.code,id:row.report_id,quiz:row.quiz,created:row.created,expiresAt:row.created+ttl,profile:row.profile,demo:Boolean(row.demo),revoked:row.revoked!==null};
}
function reportPayload(row){
 const ttlSeconds=Math.ceil((row.created+ttl-Date.now())/1000);
 if(ttlSeconds<=0||!row.report){expire();fail(410,'为保护你的隐私，报告已在 24 小时后自动过期');}
 return {report:JSON.parse(row.report),quiz:row.quiz,createdAt:row.created,expiresAt:row.created+ttl,ttlSeconds};
}
function resetCode(code){
 adminRecord(code);
 if(!db.prepare('UPDATE codes SET device=NULL,activated=NULL,rev=rev+1 WHERE code=? AND revoked IS NULL AND device IS NOT NULL AND report_id IS NULL').run(code).changes){
  fail(409,'只有已激活且未提交的授权码可以解除绑定');
 }
 return summarize(find.get(code));
}
function stats(){
 const midnight=new Date();midnight.setHours(0,0,0,0);
 const eventCount=db.prepare('SELECT COUNT(DISTINCT code) AS total FROM events WHERE name=? AND at>=? AND code NOT IN (SELECT code FROM demo_runs)');
 const count=(name,since=0)=>eventCount.get(name,since).total;
 const activated=count('activated'),completed=count('submitted'),exports=count('export');
 const available=db.prepare(`SELECT COUNT(*) AS total FROM codes WHERE device IS NULL AND quiz='' AND ${inventory}`).get().total;
 const reached=db.prepare("SELECT COUNT(DISTINCT events.code) AS total FROM events JOIN codes ON codes.code=events.code WHERE name=? AND quiz='talent' AND events.code NOT IN (SELECT code FROM demo_runs)");
 return {available,activatedToday:count('activated',midnight.getTime()),activated,completed,exports,completionRate:activated?completed/activated:0,exportRate:completed?exports/completed:0,reach:quizFor('talent').questions.map(q=>({id:q.id,count:reached.get('question:'+q.id).total}))};
}
if(process.argv[2]==='codes'){
 console.log(createCodes(Number(process.argv[3]||300)).join('\n'));
 db.close();
 process.exit(0);
}
if(['inspect','reset','stats'].includes(process.argv[2])){
 const [, , command, value]=process.argv;
 const code=value?.replace(/\s/g,'').toUpperCase();
 const row=code&&find.get(code);
 if(command!=='stats'&&!row) throw new Error('找不到该授权码');
 if(command==='reset'){
  console.log(JSON.stringify(resetCode(code)));
 }else if(command==='inspect'){
  expire();
  console.log(JSON.stringify(summarize(row)));
 }else{
  console.log(JSON.stringify(stats(),null,2));
 }
 db.close();
 process.exit(0);
}
expire();
setInterval(expire,60000).unref();
const root=resolve(process.env.TALENT_DIST||'dist');
const content={'.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.wav':'audio/wav'};

function fail(status,message){throw Object.assign(new Error(message),{status});}
async function body(req){
 req.setEncoding('utf8');
 let input='';
 for await(const chunk of req){
  input+=chunk;
  if(Buffer.byteLength(input)>730000) fail(413,'提交的内容太大');
 }
 try{return JSON.parse(input||'{}');}catch{fail(400,'无法读取请求');}
}
function session(req,res){
 const cookie=req.headers.cookie?.match(/(?:^|;\s*)talent_device=([a-f0-9]{64})(?:;|$)/)?.[1];
 if(cookie) return digest(cookie);
 const value=randomBytes(32).toString('hex');
 res.setHeader('Set-Cookie',`talent_device=${value}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict${process.env.TALENT_SECURE==='1'?'; Secure':''}`);
 return digest(value);
}
function digest(s){return createHash('sha256').update(s).digest('hex');}
function rowFor(code,device){
 const row=find.get(typeof code==='string'?code:'');
 if(!row) fail(404,'授权码无效，请检查后重试');
 if(row.revoked!==null)fail(410,'这个授权码已被撤销');
 if(row.device!==device) fail(403,'该授权码已在其他浏览器激活，请回到原浏览器或联系客服');
 if(row.created!==null&&Date.now()-row.created>=ttl){expire();fail(410,'为保护你的隐私，报告已在 24 小时后自动过期');}
 return row;
}
function result(row){return row.report_id?{state:'report',quiz:row.quiz,reportId:row.report_id}:{state:'quiz',quiz:row.quiz,answers:JSON.parse(row.progress),cursor:row.cursor,revision:row.rev,gender:row.gender};}
function valid(q,value){
 if(q.multi||q.type==='bubble'){
  const {min,max}=q.multi||{min:2,max:2};
  return Array.isArray(value)&&value.length>=min&&value.length<=max&&new Set(value).size===value.length&&value.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);
 }
 switch(q.type){
 case 'choice':return Number.isInteger(value)&&value>=0&&value<=3;
 case 'preference':return Number.isInteger(value)&&value>=0&&value<q.options.length;
 case 'palette':return Number.isInteger(value)&&value>=0&&value<q.options.length;
 case 'audio':return ['A','B','C','D','skip'].includes(value);
 case 'spatial':return ['A','B','C','D'].includes(value);
 case 'draw':return value && (value.category===null || Number.isInteger(value.category)&&value.category>=0&&value.category<q.options.length) &&
   typeof value.image==='string'&&value.image.length<300000&&(value.image===''||/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value.image));
 default:return false;
 }
}
function checked(input,questions,row,complete=false){
 if(input===null||Array.isArray(input)||typeof input!=='object') fail(400,'答题数据格式有误');
 for(const [id,value] of Object.entries(input)){
  const q=questions[Number(id)-1];
  // Grandfather an already recorded task only. Never turn it into a new preference.
  if(row.quiz==='talent'&&id==='38'&&['complete','skip'].includes(value)&&JSON.parse(row.progress)[38]===value)continue;
  if(!q||String(q.id)!==id||!valid(q,value)) fail(400,'回答格式有误，请重试');
 }
 if(complete&&Object.keys(input).length!==questions.length) fail(409,`请完成 ${questions.length} 道题后再提交`);
 return input;
}
function demoRun(device,quiz){
 return transaction(()=>{
  const current=db.prepare('SELECT * FROM codes WHERE device=? AND quiz=? AND report_id IS NULL AND code IN (SELECT code FROM demo_runs) ORDER BY activated DESC,rowid DESC LIMIT 1').get(device,quiz);
  if(current&&current.bank_version===banks.version(quiz))return {code:current.code,...result(current)};
  let code;
  do{code=randomCode();}while(!add.run(code,'',quiz).changes);
  markDemo.run(code);
  db.prepare('UPDATE codes SET device=?,activated=?,bank_version=? WHERE code=?').run(device,Date.now(),banks.version(quiz),code);
  return {code,...result(find.get(code))};
 });
}
const adminAuth=createAdminAuth(db,fail);
async function adminApi(req,res,path,url){
 if(path==='/api/v1/admin/login'&&req.method==='POST'){
  adminAuth.checkPost(req);
  const data=await body(req);
  if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'请求格式有误');
  return adminAuth.login(req,res,data);
 }
 const access=adminAuth.gate(req);
 if(access)fail(access.status,access.message);
 if(req.method==='GET'){
  if(path==='/api/v1/admin/questions')return banks.list(requestedQuiz(url.searchParams.get('quiz')));
  if(path==='/api/v1/admin/access')return {loginRequired:adminAuth.loginRequired};
  if(path==='/api/v1/admin/overview'){
   return {stats:stats()};
  }
  if(path==='/api/v1/admin/code'){
   return summarize(adminRecord(codeKey(url.searchParams.get('code'))));
  }
  if(path==='/api/v1/admin/codes'||path==='/api/v1/admin/codes/export'){
   const {where,args}=codeFilter(url.searchParams);
   if(path.endsWith('/export')){
    return {codes:db.prepare(`SELECT code FROM codes WHERE ${where} ORDER BY rowid DESC`).all(...args).map(row=>row.code)};
   }
   const {total}=db.prepare(`SELECT COUNT(*) AS total FROM codes WHERE ${where}`).get(...args);
   const {page,size,offset}=paginate(url.searchParams,total);
   const rows=db.prepare(`SELECT ${inventoryColumns} FROM codes WHERE ${where} ORDER BY rowid DESC LIMIT ? OFFSET ?`).all(...args,size,offset).map(summarize);
   return {rows,total,page,size};
  }
  if(path==='/api/v1/admin/reports'){
   const code=codeKey(url.searchParams.get('code'));
   const threshold=Date.now()-ttl;
   let where='created>? AND report IS NOT NULL';
   const args=[threshold];
   if(code){
    const row=find.get(code);
    if(!row)fail(404,'找不到这个授权码');
    if(!row.report_id)fail(404,'这个授权码尚未生成报告');
    if(row.created<=threshold||!row.report){expire();fail(410,'这份报告已超过 24 小时，内容已清除');}
    where+=' AND code=?';args.push(code);
   }else if(url.searchParams.get('quiz')){
    where+=' AND quiz=?';args.push(requestedQuiz(url.searchParams.get('quiz')));
   }
   const {total}=db.prepare(`SELECT COUNT(*) AS total FROM codes WHERE ${where}`).get(...args);
   const {page,size,offset}=paginate(url.searchParams,total);
   const rows=db.prepare(`SELECT code,report_id,quiz,created,revoked,coalesce(json_extract(report,'$.profile.name'),json_extract(report,'$.title')) AS profile,code IN (SELECT code FROM demo_runs) AS demo FROM codes WHERE ${where} ORDER BY created DESC,rowid DESC LIMIT ? OFFSET ?`).all(...args,size,offset).map(reportSummary);
   return {rows,total,page,size};
  }
  if(path.startsWith('/api/v1/admin/report/')){
   const row=db.prepare('SELECT code,report,created,quiz FROM codes WHERE report_id=?').get(path.split('/').pop());
   if(!row)fail(404,'找不到这份报告');
   return {...reportPayload(row),code:row.code};
  }
 }
 if(req.method==='POST'){
  adminAuth.checkPost(req);
  if(path==='/api/v1/admin/logout')return adminAuth.logout(req,res);
  const data=await body(req);
  if(!data||typeof data!=='object')fail(400,'请求格式有误');
  if(path==='/api/v1/admin/setup')return adminAuth.setup(req,res,data);
  if(path==='/api/v1/admin/codes')return {codes:createCodes(data.count,codeNote(data.note))};
  if(path==='/api/v1/admin/questions')return transaction(()=>banks.publish(requestedQuiz(data.quiz),data));
  if(path==='/api/v1/admin/codes/bulk')return transaction(()=>{
   if(!Array.isArray(data.codes)||!data.codes.length||!['edit','delete'].includes(data.action))fail(400,'请先选择授权码');
   const codes=[...new Set(data.codes.map(codeKey))];
   const update=db.prepare('UPDATE codes SET note=? WHERE code=?'),note=codeNote(data.note);
   for(const code of codes){
    adminRecord(code);
    if(data.action==='delete')removeCodes('one',code);
    else update.run(note,code);
   }
   return {count:codes.length};
  });
  if(path==='/api/v1/admin/codes/save')return saveCode(data);
  if(path==='/api/v1/admin/codes/remove'){
   if(data.scope==='one')return removeCodes('one',codeKey(data.code));
   if(['inactive','all'].includes(data.scope)&&data.confirm==='CLEAR')return removeCodes(data.scope);
   fail(400,'请确认要清除的授权码范围');
  }
  if(path==='/api/v1/admin/reset')return resetCode(codeKey(data.code));
  if(path==='/api/v1/admin/experience'){
   const device=session(req,res);
   const quiz=requestedQuiz(data.quiz);
   demoRun(device,quiz);
   return {url:'/'+quiz+'/quiz'};
  }
 }
 fail(404,'接口不存在');
}
async function api(req,res,path,url){
 const device=session(req,res);
 const m=req.method;
 if(m==='GET'&&path==='/api/v1/session'){
  const id=requestedQuiz(url.searchParams.get('quiz')||'talent');
  const quiz=db.prepare('SELECT code,progress,cursor,rev,quiz,gender FROM codes WHERE device=? AND quiz=? AND revoked IS NULL AND report_id IS NULL ORDER BY activated DESC,rowid DESC LIMIT 1').get(device,id);
  const report=db.prepare('SELECT report_id,quiz FROM codes WHERE device=? AND quiz=? AND created>? ORDER BY created DESC,rowid DESC LIMIT 1').get(device,id,Date.now()-ttl);
  return {quiz:quiz?{code:quiz.code,...result(quiz)}:null,report:report?result(report):null,questionCount:quizFor(id).questions.length};
 }
 if(m==='GET'&&path.startsWith('/api/v1/quiz/')){
  const key=path.split('/').pop();
  const quiz=quizFor(key==='talent_10d_v1'?'talent':key);
  if(!quiz)fail(404,'没有这个测评项目');
  const row=rowFor(req.headers['x-talent-code'],device);
  if(row.quiz!==quiz.id)fail(409,'该授权码不适用于此测评');
  if(row.report_id) fail(409,'这份测评已提交');
  return {questions:questionBank(banks.forCode(row)),dimensions:quiz.dimensions?.map(([id,label,icon])=>({id,label,icon}))};
 }
 if(m==='GET'&&path.startsWith('/api/v1/report/')){
  const row=db.prepare('SELECT * FROM codes WHERE report_id=? AND device=?').get(path.split('/').pop(),device);
  const quiz=url.searchParams.get('quiz');
  if(!row||(quiz!==null&&row.quiz!==quiz)) fail(404,'当前测评找不到这份报告');
  return reportPayload(row);
 }
 if(m!=='POST') fail(404,'页面不存在');
 const data=await body(req);
 if(!data||Array.isArray(data)||typeof data!=='object') fail(400,'请求格式有误');
 const code=typeof data.code==='string'?data.code.replace(/\s/g,'').toUpperCase():'';
 if(path==='/api/v1/auth/verify'){
  const quiz=requestedQuiz(data.quiz);
  if(!/^[A-Z2-9]{8}$/.test(code)) fail(400,'请输入 8 位授权码');
  return transaction(()=>{
   const existing=find.get(code);
   if(existing&&existing.revoked===null&&existing.quiz&&existing.quiz!==quiz)fail(409,'该授权码已绑定其他测评，请回到原测评链接');
   if(existing&&!existing.quiz&&data.intent==='report')fail(409,'该授权码尚未生成报告');
   if(data.intent!=='report'&&db.prepare("UPDATE codes SET device=?,activated=?,quiz=?,bank_version=coalesce(bank_version,?) WHERE code=? AND (quiz='' OR quiz=?) AND device IS NULL AND revoked IS NULL").run(device,Date.now(),quiz,banks.version(quiz),code,quiz).changes){
    event.run('activated',code,Date.now());
    event.run('question:1',code,Date.now());
   }
   const row=rowFor(code,device);
   if(row.quiz!==quiz)fail(409,'该授权码已绑定其他测评');
   if(data.intent==='report'&&!row.report_id)fail(409,'这份测评还没有生成报告');
   return result(row);
  });
 }
 if(path==='/api/v1/report-export'){
  const row=db.prepare('SELECT code FROM codes WHERE report_id=? AND device=? AND created>? AND report IS NOT NULL').get(typeof data.reportId==='string'?data.reportId:'',device,Date.now()-ttl);
  if(!row) fail(404,'当前浏览器找不到这份报告');
  event.run('export',row.code,Date.now());
  return {};
 }
 const row=rowFor(code,device);
 if(path==='/api/v1/quiz/progress'||path==='/api/v1/quiz/submit'){
  if(data.quiz!==row.quiz)fail(409,'该授权码不适用于此测评，请重新打开页面');
  const quiz=banks.forCode(row);
  const gender=quiz.id==='love'?(data.gender==='m'?'m':'f'):null;
  const {questions}=quiz;
  if(row.report_id) return result(row);
  if(path.endsWith('/submit')){
   if(data.revision!==row.rev)fail(409,'进度刚刚更新，请刷新后重新提交');
   const answers=checked(data.answers,questions,row,true);
   const previous=JSON.parse(row.progress);
   for(const q of questions) if(q.type==='draw'){
    if(Object.hasOwn(previous,q.id)&&JSON.stringify(answers[q.id])!==JSON.stringify(previous[q.id])) fail(409,'互动题完成后无法修改');
   }
   const reportId=randomBytes(18).toString('hex');
   const report=quiz.buildReport(answers,questions,gender);
   const write=db.prepare("UPDATE codes SET report_id=?,report=?,created=?,progress='{}' WHERE code=? AND device=? AND revoked IS NULL AND report_id IS NULL AND rev=?").run(reportId,JSON.stringify(report),Date.now(),code,device,row.rev);
   if(!write.changes){
    const latest=rowFor(code,device);
    if(latest.report_id) return result(latest);
    fail(409,'进度刚刚更新，请确认后重新提交');
   }
   event.run('submitted',code,Date.now());
   return {state:'report',reportId};
  }
  if(row.rev!==data.revision) return {conflict:true,...result(row)};
  const answers=checked(data.answers,questions,row);
  const old=JSON.parse(row.progress);
  for(const q of questions) if(q.type==='draw'&&Object.hasOwn(old,q.id)&&JSON.stringify(answers[q.id])!==JSON.stringify(old[q.id])) fail(409,'互动题完成后无法修改');
  if(!Number.isInteger(data.cursor)||data.cursor<1||data.cursor>questions.length) fail(400,'题号无效');
  const write=db.prepare('UPDATE codes SET progress=?,cursor=?,gender=?,rev=rev+1 WHERE code=? AND rev=? AND device=? AND revoked IS NULL AND report_id IS NULL').run(JSON.stringify(answers),data.cursor,gender,code,row.rev,device);
  if(!write.changes) return {conflict:true,...result(rowFor(code,device))};
  if(data.cursor>row.cursor) event.run('question:'+data.cursor,code,Date.now());
  return {state:'quiz',revision:row.rev+1};
 }
 fail(404,'接口不存在');
}
function staticVariant(req,res,path){
 if(!/[.](?:html|css|js|svg)$/.test(path))return path;
 res.setHeader('Vary','Accept-Encoding');
 const accepted=new Map();
 for(const item of (req.headers['accept-encoding']||'').toLowerCase().split(',')){
  const [encoding,weight]=item.trim().split(/\s*;\s*q\s*=\s*/);
  accepted.set(encoding,weight===undefined?1:Number(weight));
 }
 const choices=[['br','.br'],['gzip','.gz']];
 choices.sort(([a],[b])=>(accepted.get(b)||0)-(accepted.get(a)||0));
 for(const [name,suffix] of choices){
  if(accepted.get(name)>0&&existsSync(path+suffix)){
   res.setHeader('Content-Encoding',name);
   return path+suffix;
  }
 }
 return path;
}

createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const requestPath=url.pathname;
 res.setHeader('X-Content-Type-Options','nosniff');
 if(requestPath.startsWith('/api/')){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  try{res.end(JSON.stringify(await (requestPath.startsWith('/api/v1/admin/')?adminApi(req,res,requestPath,url):api(req,res,requestPath,url))));}
  catch(error){res.statusCode=error.status||500;if(!error.status)console.error(error);res.end(JSON.stringify({error:error.status?error.message:'服务暂不可用，请稍后重试'}));}
  return;
 }
 const adminLogin=requestPath==='/admin/login';
 const adminSetup=requestPath==='/admin/setup';
 const adminPage=adminLogin||adminSetup||['/admin','/admin/','/admin.html','/admin/codes','/admin/codes/','/admin/questions','/admin/questions/','/admin/reports','/admin/reports/'].includes(requestPath);
 const adminArea=adminPage||requestPath.startsWith('/admin/');
 if(adminArea){
  res.setHeader('Cache-Control','no-store');
  const access=adminAuth.gate(req);
  if(access?.status===401&&!adminLogin){
   res.writeHead(303,{Location:'/admin/login?next='+encodeURIComponent(requestPath+url.search)});res.end();return;
  }
  if(access&&access.status!==401){res.writeHead(access.status,{'Content-Type':'text/plain; charset=utf-8'});res.end(access.message);return;}
  if((adminLogin&&!access)||(adminSetup&&adminAuth.loginRequired)){res.writeHead(303,{Location:'/admin'});res.end();return;}
 }
 const lovePage=/^\/love(?:\/quiz|\/report\/[a-f0-9]{36})?\/?$/.test(requestPath)||
  (requestPath.startsWith('/admin/report/')&&db.prepare("SELECT 1 FROM codes WHERE report_id=? AND quiz='love'").get(requestPath.split('/').pop()));
 let target=resolve(root,lovePage?'love/index.html':adminPage?'admin.html':'.'+requestPath);
 if(!target.startsWith(root+sep)||!existsSync(target)||!statSync(target).isFile()){
  if(['/assets/','/art/','/audio/','/love/assets/'].some(prefix=>requestPath.startsWith(prefix))){res.writeHead(404);res.end();return;}
  target=resolve(root,'index.html');
 }
 if(!existsSync(target)){res.writeHead(503);res.end('Run npm run build first');return;}
 res.setHeader('Content-Type',(content[extname(target)]||'application/octet-stream')+(extname(target)==='.html'?'; charset=utf-8':''));
 if(extname(target)==='.wav'){
  const size=statSync(target).size;
  res.setHeader('Accept-Ranges','bytes');
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if(range){
   const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):size-1,size-1);
   if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
   res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
   if(req.method==='HEAD'){res.end();return;}
   createReadStream(target,{start,end}).pipe(res);return;
  }
  res.setHeader('Content-Length',size);
 }
 const file=staticVariant(req,res,target);
 const stat=statSync(file);
 if(!adminArea){
  const html=extname(target)==='.html';
  const hashed=/^\/assets\/[^/]+-[a-zA-Z0-9_-]{8,}\.(?:css|js)$/.test(requestPath);
  const policy=hashed?'public, max-age=31536000, immutable':
    html||requestPath.startsWith('/love/assets/')?'no-cache':'public, max-age=86400';
  res.setHeader('Cache-Control',policy);
  const etag='W/"'+stat.size+'-'+Math.trunc(stat.mtimeMs)+'-'+(res.getHeader('Content-Encoding')||'plain')+'"';
  res.setHeader('ETag',etag);
  if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return;}
 }
 res.setHeader('Content-Length',stat.size);
 if(req.method==='HEAD'){res.end();return;}
 createReadStream(file).pipe(res);
}).listen(Number(process.env.PORT||process.env.TALENT_PORT||4173),process.env.TALENT_HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1'),()=>console.log('Talent H5 server ready'));

