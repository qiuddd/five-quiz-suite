import {quizFor} from './index.mjs';

// Each release belongs to one quiz. A code keeps its first release, including after device reset.
export function publishing(db,fail){
 db.exec(`CREATE TABLE IF NOT EXISTS quiz_banks(
  id INTEGER PRIMARY KEY,quiz TEXT NOT NULL,edits TEXT NOT NULL,published INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS quiz_versions ON quiz_banks(quiz,id);`);
 const last=db.prepare('SELECT id FROM quiz_banks WHERE quiz=? ORDER BY id DESC LIMIT 1');
 const get=db.prepare('SELECT edits FROM quiz_banks WHERE quiz=? AND id=?');
 const version=quiz=>last.get(quiz)?.id||0;
 const editsAt=(quiz,id)=>{
  const edits=id?JSON.parse(get.get(quiz,id).edits):{};
  // Before the new single choice, #38 had no editable options.
  if(quiz==='talent'&&edits[38]&&!edits[38].options)delete edits[38];
  return edits;
 };
 function field(value,max=200,optional=false){
  if(typeof value!=='string'||(!optional&&!value.trim())||value.length>max)fail(400,'请检查题目及选项内容与长度');
  return value.trim();
 }
 function normalize(q,data){
  const out={title:field(data.title)};
  if(q.scene!==undefined)out.scene=field(data.scene,300,true);
  const labels=q.type==='choice'?['几乎从不','偶尔','经常','几乎每次']:q.options;
  if(labels){
   if(!Array.isArray(data.options)||data.options.length!==labels.length)fail(400,'选项数量不能更改');
   out.options=labels.map((o,i)=>{
    const value=data.options[i];
    if(!Array.isArray(o))return field(value);
    if(!Array.isArray(value)||value.length!==o.length||value.slice(1).some(c=>!/^#[a-f0-9]{6}$/i.test(c)))fail(400,'色卡颜色无效');
    return [field(value[0]),...value.slice(1)];
   });
   if(new Set(out.options.map(o=>Array.isArray(o)?o[0]:o)).size!==labels.length)fail(400,'选项文字不可重复');
  }
  if(q.multi||q.type==='bubble'){
   const {min,max}=data.multi||{};
   if(!Number.isInteger(min)||!Number.isInteger(max)||min<2||max<min||max>labels.length)fail(400,'请检查多选范围，至少选两项，且不能超过选项数');
   out.multi={min,max};
  }
  if(q.correct){
   if(!['A','B','C','D'].includes(data.correct))fail(400,'正确答案须在 A 至 D 之间');
   out.correct=data.correct;
  }
  return out;
 }
 function resolve(quiz,id){
  const base=quizFor(quiz), edits=editsAt(quiz,id);
  return {...base,questions:base.questions.map(q=>({...q,...edits[q.id]}))};
 }
 function list(quiz){
  const id=version(quiz),edits=editsAt(quiz,id);
  const questions=quizFor(quiz).questions.map(q=>({
   ...q,...(q.type==='choice'?{options:['几乎从不','偶尔','经常','几乎每次']}:{}),
   ...(q.type==='bubble'?{multi:{min:2,max:2}}:{}),...edits[q.id],edited:!!edits[q.id]
  }));
  return {quiz,version:id,questions};
 }
 function publish(quiz,data){
  const id=version(quiz);
  if(id!==data.version)fail(409,'题库已更新，请刷新后重新编辑');
  const q=quizFor(quiz).questions.find(q=>q.id===data.id);
  if(!q)fail(404,'找不到这道题');
  const edits=editsAt(quiz,id);
  if(data.reset===true)delete edits[q.id];
  else edits[q.id]=normalize(q,data);
  db.prepare('INSERT INTO quiz_banks(quiz,edits,published) VALUES(?,?,?)').run(quiz,JSON.stringify(edits),Date.now());
  return list(quiz);
 }
 return {version,list,publish,forCode:row=>resolve(row.quiz,row.bank_version||0)};
}
