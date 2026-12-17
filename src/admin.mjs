import {questionEditor} from './questions-admin.mjs';
import {createApp, computed, onMounted, onUnmounted, ref} from 'vue/dist/vue.esm-bundler.js';
import {catalog} from '../quiz-catalog.mjs';
import './admin.css';

const states={inactive:'未激活',transfer:'待换设备',active:'答题中',reported:'已出报告',expired:'已过期'};
const date=value=>value?new Date(value).toLocaleString('zh-CN',{hour12:false}):'—';
const pct=value=>Math.round(value*100)+'%';
const path=location.pathname.replace(/\/$/,'');
const section=path.endsWith('/questions')?'questions':path.endsWith('/setup')?'setup':path.endsWith('/login')?'login':path.endsWith('/codes')?'codes':path.endsWith('/reports')?'reports':'overview';
const initial=new URLSearchParams(location.search);
const setupUrl='/admin/setup?next='+encodeURIComponent(location.pathname+location.search);
async function request(route,data){
 const response=await fetch('/api/v1/admin/'+route,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const payload=await response.json();
 if(response.status===401&&route!=='login')location.replace('/admin/login?next='+encodeURIComponent(location.pathname+location.search));
 if(!response.ok)throw new Error(payload.error||'操作失败，请稍后再试');
 return payload;
}

createApp({
 components:{QuestionEditor:questionEditor(request)},
 setup(){
  const stats=ref(null),rows=ref([]),total=ref(0),page=ref(1),size=ref(40),clock=ref(Date.now());
  const search=ref(initial.get(section==='reports'?'code':'q')||''),state=ref(initial.get('state')||'');
  const projectFilter=ref(initial.get('quiz')||'');
  const testQuiz=ref(Object.hasOwn(catalog,projectFilter.value)?projectFilter.value:'talent');
  const applied=ref({search:search.value,state:state.value,quiz:projectFilter.value});
  const loading=ref(false),working=ref(false),testing=ref(false),notice=ref(''),error=ref('');
  const password=ref(''),confirmation=ref(''),loginRequired=ref(null);
  const dialog=ref(null),dialogError=ref(''),count=ref(300),batchNote=ref(''),generated=ref([]);
  const pages=computed(()=>Math.max(1,Math.ceil(total.value/size.value)));
  const visibleRows=computed(()=>section==='reports'?rows.value.filter(row=>row.expiresAt>clock.value):rows.value);
  const sample=computed(()=>generated.value.slice(0,30).join('\n'));
  let ticker,loadId=0;
  const selected=ref(new Set());
  const chosen=computed(()=>Array.from(selected.value));
  const pageCount=computed(()=>rows.value.filter(r=>selected.value.has(r.code)).length);
  function togglePage(on){
   for(const row of rows.value)if(on)selected.value.add(row.code);else selected.value.delete(row.code);
  }
  function bulk(kind){
   if(!chosen.value.length)return;
   dialogError.value='';
   dialog.value={kind,codes:chosen.value.slice(),note:''};
  }
  function query(next){
   const entries={page:String(next)};
   if(section==='codes'){entries.state=applied.value.state;entries.q=applied.value.search;}
   if(section==='reports')entries.code=applied.value.search;
   if(applied.value.quiz)entries.quiz=applied.value.quiz;
   return new URLSearchParams(entries).toString();
  }
  async function load(next=page.value){
   const id=++loadId;
   loading.value=true;error.value='';
   try{
    if(section==='overview'){
     const result=await request('overview');
     if(id===loadId)stats.value=result.stats;
     return;
    }
    const result=await request(section+'?'+query(next));
    if(id!==loadId)return;
    rows.value=result.rows;total.value=result.total;page.value=result.page;size.value=result.size;clock.value=Date.now();
   }catch(e){
    if(id!==loadId)return;
    rows.value=[];total.value=0;page.value=1;error.value=e.message;
   }finally{if(id===loadId)loading.value=false;}
  }
  function filter(){
   selected.value.clear();
   applied.value={search:search.value.trim(),state:state.value,quiz:projectFilter.value};
   const params=new URLSearchParams();
   if(applied.value.search)params.set(section==='reports'?'code':'q',applied.value.search);
   if(section==='codes'&&applied.value.state)params.set('state',applied.value.state);
   if(applied.value.quiz)params.set('quiz',applied.value.quiz);
   history.replaceState(null,'',location.pathname+(params.size?'?'+params:''));
   return load(1);
  }
  function clearFilter(){search.value='';state.value='';projectFilter.value='';return filter();}
  async function testExperience(){
   testing.value=true;error.value='';
   try{const {url}=await request('experience',{quiz:testQuiz.value});location.assign(url);}
   catch(e){error.value=e.message;testing.value=false;}
  }
  async function login(){
   if(working.value)return;
   working.value=true;error.value='';
   try{
    const {url}=await request('login',{password:password.value,next:initial.get('next')});
    password.value='';location.replace(url);
   }catch(e){password.value='';error.value=e.message;working.value=false;}
  }
  async function setupPassword(){
   if(working.value)return;
   error.value='';
   if(password.value!==confirmation.value){error.value='两次输入的密码不一致';return;}
   working.value=true;
   try{
    const {url}=await request('setup',{password:password.value,confirmation:confirmation.value,next:initial.get('next')});
    password.value='';confirmation.value='';location.replace(url);
   }catch(e){error.value=e.message;working.value=false;}
  }
  async function logout(){
   if(working.value)return;
   working.value=true;error.value='';
   try{const {url}=await request('logout',{});location.replace(url);}
   catch(e){error.value=e.message;working.value=false;}
  }
  async function create(){
   if(working.value)return;
   working.value=true;error.value='';notice.value='';
   try{
    generated.value=(await request('codes',{count:Number(count.value),note:batchNote.value})).codes;
    notice.value='';
    await clearFilter();
   }catch(e){error.value=e.message;}
   finally{working.value=false;}
  }
  async function copy(values){
   if(!values.length)return;
   try{
    await navigator.clipboard.writeText(values.join('\r\n'));
    notice.value=values.length===1?'已复制 '+values[0]+'。':'已复制 '+values.length+' 个授权码。';
   }catch{error.value='无法访问剪贴板，可下载 TXT。';}
  }
  function download(values){
   if(!values.length)return;
   const url=URL.createObjectURL(new Blob([values.join('\r\n')+'\r\n'],{type:'text/plain;charset=utf-8'}));
   const link=document.createElement('a');
   link.href=url;link.download='talent-codes-'+new Date().toISOString().slice(0,10)+'.txt';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function exportFiltered(mode){
   working.value=true;error.value='';
   try{
    const id=loadId;
    const {codes}=await request('codes/export?'+query(1));
    if(id!==loadId)return;
    if(mode==='select'){selected.value=new Set(codes);return;}
    if(!codes.length){notice.value='当前筛选范围没有可导出的授权码。';return;}
    if(mode==='copy')await copy(codes);else download(codes);
   }catch(e){error.value=e.message;}
   finally{working.value=false;}
  }
  function edit(row){
   dialogError.value='';
   dialog.value={kind:'edit',original:row?.code||'',code:row?.code||'',note:row?.note||'',canRename:!row||row.canRename};
  }
  function confirm(kind,row){dialogError.value='';dialog.value={kind,code:row?.code||''};}
  async function submitDialog(){
   const action=dialog.value;
   if(!action||working.value)return;
   working.value=true;dialogError.value='';
   try{
    if(action.kind==='edit'){
     const result=await request('codes/save',{original:action.original,code:action.code,note:action.note});
     notice.value=action.original?'已保存授权码 '+result.code+'。':'已添加授权码 '+result.code+'。';
    }else if(action.codes){
     const deleting=action.kind==='bulk-delete';
     const {count}=await request('codes/bulk',{codes:action.codes,action:deleting?'delete':'edit',note:action.note});
     if(deleting)generated.value=[];
     notice.value=(deleting?'已删除 ':'已更新备注，共 ')+count+' 个授权码。';
    }else if(action.kind==='reset'){
     await request('reset',{code:action.code});
     notice.value='已解除浏览器绑定，原项目和答题进度已保留。';
    }else{
     const {removed}=await request('codes/remove',{scope:action.kind,code:action.code,confirm:'CLEAR'});
     generated.value=[];
     notice.value='已清除 '+removed+' 个授权码。';
    }
    if(action.kind==='edit'&&action.original&&action.original!==action.code)generated.value=generated.value.map(c=>c===action.original?action.code:c);
    selected.value.clear();
    dialog.value=null;
    await load(action.kind==='edit'&&!action.original?1:page.value);
   }catch(e){dialogError.value=e.message;}
   finally{working.value=false;}
  }
  function left(expiresAt){
   const seconds=Math.max(0,Math.ceil((expiresAt-clock.value)/1000));
   if(!seconds)return '已过期';
   return String(Math.floor(seconds/3600)).padStart(2,'0')+':'+String(Math.floor(seconds%3600/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  }
  onMounted(()=>{
   if(section==='login'||section==='setup')return;
   request('access').then(result=>{loginRequired.value=result.loginRequired;}).catch(e=>{error.value=e.message;});
   if(section==='questions')return;
   load();if(section==='reports')ticker=setInterval(()=>{clock.value=Date.now();},1000);
  });
  onUnmounted(()=>clearInterval(ticker));
  const localSite=/^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(location.hostname);
  const links=Object.values(catalog).map(item=>({...item,url:new URL('/'+item.id,location.origin).href}));
  const linkMessage=ref('');
  async function copyLink(item,event){
   const field=event.currentTarget.parentElement.querySelector('input');
   try{
    await navigator.clipboard.writeText(item.url);
    linkMessage.value='已复制「'+item.shortTitle+'」访问链接';
   }catch{
    field.focus();field.select();
    linkMessage.value='已选中「'+item.shortTitle+'」链接，请手动复制';
   }
  }
  return {links,localSite,hasGate:initial.has('sharecode'),copyLink,linkMessage,catalog,projectFilter,selected,chosen,pageCount,togglePage,bulk,testQuiz,section,states,date,pct,left,stats,rows:visibleRows,total,page,pages,search,state,loading,working,testing,notice,error,password,confirmation,loginRequired,setupUrl,dialog,dialogError,count,batchNote,generated,sample,load,filter,clearFilter,testExperience,login,setupPassword,logout,create,copy,download,exportFiltered,edit,confirm,submitDialog};
 },
 template:`
 <main v-if="section==='setup'" class="admin-login">
  <form class="card" @submit.prevent="setupPassword">
   <p class="help">天赋密码研究所</p><h1>设置管理员密码</h1>
   <p class="help setup-tip">设置完成后，进入后台需要用这个密码登录。密码至少 16 个字符。</p>
   <label>新密码<input v-model="password" type="password" maxlength="512" minlength="16" autocomplete="new-password" required :disabled="working"></label>
   <label>确认新密码<input v-model="confirmation" type="password" maxlength="512" minlength="16" autocomplete="new-password" required :disabled="working"></label>
   <p v-if="error" class="error" role="alert">{{error}}</p>
   <button class="primary" :disabled="working">{{working?'正在保存…':'保存并登录'}}</button>
  </form>
 </main>
 <main v-else-if="section==='login'" class="admin-login">
  <form class="card" @submit.prevent="login">
   <p class="help">天赋密码研究所</p><h1>管理员登录</h1>
   <label>管理员密码<input v-model="password" type="password" maxlength="512" autocomplete="current-password" required :disabled="working"></label>
   <p v-if="error" class="error" role="alert">{{error}}</p>
   <button class="primary" :disabled="working">{{working?'正在登录…':'登录后台'}}</button>
  </form>
 </main>
 <template v-else>
 <header class="admin-mast"><div><span>天赋密码研究所</span><h1>测评管理</h1></div><div class="buttons"><a :href="'/'+testQuiz">打开测评</a><select class="admin-test-select" v-model="testQuiz" aria-label="试测项目"><option v-for="item in catalog" :key="item.id" :value="item.id">{{item.shortTitle}}</option></select><button class="secondary" :disabled="testing" @click="testExperience">{{testing?'打开中…':'管理员试测'}}</button><button v-if="loginRequired" class="secondary" :disabled="working" @click="logout">退出登录</button><a v-else-if="loginRequired===false" class="secondary admin-setup-link" :href="setupUrl">设置管理员密码</a></div></header>
 <main>
  <nav class="admin-nav" aria-label="后台导航">
   <a href="/admin" :aria-current="section==='overview'?'page':undefined">运营概览</a>
   <a href="/admin/codes" :aria-current="section==='codes'?'page':undefined">授权码管理</a>
   <a href="/admin/reports" :aria-current="section==='reports'?'page':undefined">报告管理</a>
   <a href="/admin/questions" :aria-current="section==='questions'?'page':undefined">题库管理</a>
  </nav>
  <p v-if="notice" class="notice" role="status">{{notice}}</p>
  <p v-if="error" class="error" role="alert">{{error}}</p>
  <QuestionEditor v-if="section==='questions'"/>
  <template v-else-if="section==='overview'">
   <div class="title-row"><h2>运营概览</h2><button class="secondary" @click="load()" :disabled="loading">刷新</button></div>
   <div class="stats" v-if="stats">
    <a class="stat-link" href="/admin/codes?state=inactive"><span>可用授权码</span><strong>{{stats.available}}</strong><small>查看未绑定通用码</small></a>
    <article v-for="[label,value] in [['今日激活',stats.activatedToday],['累计完成',stats.completed],['完成率',pct(stats.completionRate)],['长图导出率',pct(stats.exportRate)]]" :key="label"><span>{{label}}</span><strong>{{value}}</strong></article>
   </div>
   <section class="card project-links">
    <h2>项目访问链接</h2>
    <p class="help">{{localSite?'当前为本机或内网地址，请从公网域名登录后台后再分享。':hasGate?'当前平台有分享参数，以下直链不含平台凭证，可能无法直接访问。':'链接使用当前站点域名。请将对应的链接和授权码分别发给用户。'}}</p>
    <div v-for="item in links" :key="item.id" class="project-link">
     <strong>{{item.shortTitle}}</strong>
     <input readonly :aria-label="item.shortTitle+'访问链接'" :value="item.url" @click="$event.target.select()">
     <a :href="item.url" target="_blank" rel="noopener noreferrer">打开</a>
     <button class="secondary" :aria-label="'复制'+item.shortTitle+'链接'" @click="copyLink(item,$event)">复制链接</button>
    </div>
    <div role="status">{{linkMessage}}</div>
   </section>
   <details class="card reach" v-if="stats"><summary>天赋密码 · 逐题到达人数</summary><div v-for="item in stats.reach" :key="item.id" class="reach-row"><span>第 {{item.id}} 题</span><progress :value="item.count" :max="Math.max(1,stats.activated)"></progress><span>{{item.count}}</span></div></details>
  </template>
  <template v-else-if="section==='codes'">
   <div class="title-row"><div><h2>授权码管理</h2><p class="help">新码可用于任一测评，首次激活后锁定项目。解除设备绑定不会改变项目。</p></div><button class="primary" @click="edit()">新增单码</button></div>
   <section class="card batch-card">
    <h2>批量生成通用码 <small class="help">每批最多 300 个</small></h2>
    <form class="toolbar" @submit.prevent="create">
     <label class="count-input">生成数量<input v-model.number="count" type="number" min="1" max="300" step="1" required></label>
     <label class="wide-field">备注（可选）<input v-model="batchNote" maxlength="120" placeholder="例如订单批次"></label>
     <button class="primary" :disabled="working">{{working?'处理中…':'生成 '+(count||0)+' 个通用码'}}</button>
    </form>
    <div v-if="generated.length" class="created"><p>已生成 {{generated.length}} 个通用授权码</p><details><summary>查看授权码（最多显示 30 个）</summary><pre>{{sample}}</pre></details><div class="buttons"><button class="secondary" @click="copy(generated)">复制本批</button><button class="secondary" @click="download(generated)">下载本批 TXT</button></div></div>
   </section>
   <section class="card list">
    <div class="title-row"><h2>已生成的授权码</h2><span class="help">共 {{total}} 条</span></div>
    <form class="toolbar" @submit.prevent="filter">
     <label class="wide-field">关键词<input v-model="search" maxlength="120" placeholder="输入授权码或备注"></label>
     <label>测评项目<select v-model="projectFilter" @change="filter"><option value="">全部项目</option><option value="unbound">通用 · 未绑定</option><option v-for="item in catalog" :key="item.id" :value="item.id">{{item.shortTitle}}</option></select></label>
     <label>状态<select v-model="state" @change="filter"><option value="">全部</option><option v-for="(label,key) in states" :value="key" :key="key">{{label}}</option></select></label>
     <button class="primary" :disabled="loading">查询</button><button type="button" class="secondary" @click="clearFilter">清除筛选</button>
    </form>
    <div class="inventory-actions">
     <div class="buttons"><button class="secondary" :disabled="working||loading||!total" @click="exportFiltered('copy')">复制筛选结果</button><button class="secondary" :disabled="working||loading||!total" @click="exportFiltered('download')">下载筛选结果 TXT</button></div>
     <div class="buttons"><button class="danger" @click="confirm('inactive')">清除未激活码</button><button class="danger" @click="confirm('all')">清除全部授权码</button></div>
    </div>
    <div v-if="total" class="selection buttons">
     <strong>已选 {{chosen.length}} 个</strong>
     <button class="link" :disabled="loading||working" @click="exportFiltered('select')">全选筛选结果（{{total}}）</button>
     <button class="link" :disabled="!chosen.length" @click="selected.clear()">取消选择</button>
     <button class="secondary" :disabled="!chosen.length||working" @click="copy(chosen)">复制所选</button>
     <button class="secondary" :disabled="!chosen.length||working" @click="download(chosen)">导出所选 TXT</button>
     <button class="secondary" :disabled="!chosen.length||working" @click="bulk('bulk-edit')">编辑备注</button>
     <button class="danger" :disabled="!chosen.length||working" @click="bulk('bulk-delete')">删除所选</button>
    </div>
    <div class="table-wrap" v-if="rows.length"><table>
     <thead><tr><th scope="col"><label class="page-check"><input type="checkbox" aria-label="全选本页" :checked="pageCount===rows.length" :indeterminate="pageCount>0&&pageCount<rows.length" @change="togglePage($event.target.checked)">本页</label></th><th scope="col">授权码</th><th scope="col">项目</th><th scope="col">状态</th><th scope="col">备注</th><th scope="col">激活时间</th><th scope="col">操作</th></tr></thead>
     <tbody><tr v-for="row in rows" :key="row.code" :class="{selected:selected.has(row.code)}"><td><input type="checkbox" v-model="selected" :value="row.code" :aria-label="'选择 '+row.code"></td><td><code>{{row.code}}</code></td><td>{{catalog[row.quiz]?.shortTitle||'通用 · 未绑定'}}</td><td><span class="status" :class="row.state">{{states[row.state]}}</span></td><td class="note-cell" :title="row.note">{{row.note||'—'}}</td><td>{{date(row.activated)}}</td>
      <td class="row-actions"><button class="link" :aria-label="'复制 '+row.code" @click="copy([row.code])">复制</button><button class="link" :aria-label="'编辑 '+row.code" @click="edit(row)">编辑</button><button v-if="row.state==='active'" class="link" @click="confirm('reset',row)">换设备</button><a v-if="row.state==='reported'" class="link" :href="'/admin/reports?code='+row.code">报告</a><button class="link danger-link" :aria-label="'删除 '+row.code" @click="confirm('one',row)">删除</button></td>
     </tr></tbody>
    </table></div>
    <p v-else-if="!loading" class="help">没有符合条件的授权码。</p>
   </section>
  </template>
  <template v-else>
   <section class="card report-list">
    <div class="title-row"><div><h2>报告管理</h2><p class="help">报告自生成起保留 24 小时，系统到期自动清除内容。</p></div><button class="secondary" :disabled="loading" @click="load()">刷新</button></div>
    <form class="toolbar" @submit.prevent="filter"><label class="wide-field">授权码<input v-model="search" maxlength="12" placeholder="输入完整的 8 位授权码" autocomplete="off"></label><label>测评项目<select v-model="projectFilter" @change="filter"><option value="">全部项目</option><option v-for="item in catalog" :key="item.id" :value="item.id">{{item.shortTitle}}</option></select></label><button class="primary" :disabled="loading">查询报告</button><button type="button" class="secondary" @click="clearFilter">查看全部</button></form>
    <div v-if="rows.length" class="table-wrap"><table>
     <thead><tr><th scope="col">授权码</th><th scope="col">项目</th><th scope="col">报告结果</th><th scope="col">生成时间</th><th scope="col">剩余时间</th><th scope="col">操作</th></tr></thead>
     <tbody><tr v-for="row in rows" :key="row.id"><td><code>{{row.code}}</code><span v-if="row.demo" class="status">试测</span><span v-else-if="row.revoked" class="status expired">码已撤销</span></td><td>{{catalog[row.quiz]?.shortTitle}}</td><td>{{row.profile}}</td><td>{{date(row.created)}}</td><td class="time-left">{{left(row.expiresAt)}}</td><td><a class="link" :href="'/admin/report/'+row.id">查看报告</a></td></tr></tbody>
    </table></div>
    <p v-else-if="!loading&&!error" class="help">当前没有可查看的报告。</p>
   </section>
  </template>
  <div v-if="section!=='overview'&&pages>1" class="pager" aria-label="分页">
   <button class="secondary" @click="load(page-1)" :disabled="loading||page===1">上一页</button><span>第 {{page}} / {{pages}} 页</span><button class="secondary" @click="load(page+1)" :disabled="loading||page===pages">下一页</button>
  </div>
 </main>
 <div v-if="dialog" class="shade" @click.self="!working&&(dialog=null)" @keydown.esc="!working&&(dialog=null)">
  <form class="dialog card" :role="dialog.kind==='edit'?'dialog':'alertdialog'" aria-modal="true" aria-labelledby="dialog-title" @submit.prevent="submitDialog">
   <template v-if="dialog.kind==='edit'">
    <h2 id="dialog-title">{{dialog.original?'编辑授权码':'新增单个授权码'}}</h2>
    <p v-if="!dialog.original" class="help">通用码首次激活后锁定项目。</p>
    <label>8 位授权码<input v-model="dialog.code" :readonly="!dialog.canRename" maxlength="12" autocomplete="off" required></label>
    <p v-if="!dialog.canRename" class="help">曾经激活的授权码可修改备注。</p>
    <label>备注<input v-model="dialog.note" maxlength="120"></label>
   </template>
   <template v-else-if="dialog.codes">
    <h2 id="dialog-title">{{dialog.kind==='bulk-edit'?'编辑备注':'删除所选'}} · {{dialog.codes.length}} 个授权码</h2>
    <label v-if="dialog.kind==='bulk-edit'">覆盖所选授权码的备注，留空将清除备注<input v-model="dialog.note" maxlength="120"></label>
    <p v-else>仅删除所选的授权码，包含跨页选择的码。未提交的进度将清除，已出报告仍按原到期时间保留。</p>
   </template>
   <template v-else>
    <h2 id="dialog-title">{{dialog.kind==='reset'?'解除浏览器绑定':dialog.kind==='one'?'删除 '+dialog.code:dialog.kind==='inactive'?'清除全部未激活码':'清除全部授权码'}}</h2>
    <p v-if="dialog.kind==='reset'">下次输入此码的浏览器将接续已保存的进度。仅限原项目，原浏览器将失去答题权限。</p>
    <p v-else>清除后相关授权码将失效，未提交的答题进度也会清除。已出报告仍可在原有效期内查询。</p>
    <p v-if="['inactive','all'].includes(dialog.kind)">本次操作涵盖所有符合清除范围的正式授权码，包括当前筛选结果以外的码。</p>
   </template>
   <p v-if="dialogError" class="error" role="alert">{{dialogError}}</p>
   <div class="buttons"><button type="button" class="secondary" :disabled="working" @click="dialog=null">取消</button><button :class="['one','inactive','all','bulk-delete'].includes(dialog.kind)?'danger':'primary'" :disabled="working">{{['edit','bulk-edit'].includes(dialog.kind)?'保存':dialog.kind==='bulk-delete'?'确认删除':dialog.kind==='reset'?'确认解除':'确认清除'}}</button></div>
  </form>
 </div>
 </template>`
}).mount('#admin');

