import {computed,ref,onMounted,onUnmounted} from 'vue/dist/vue.esm-bundler.js';
import {catalog} from '../quiz-catalog.mjs';
const kinds={choice:'频率量表',preference:'单选题',palette:'色卡',bubble:'多选题',audio:'音频题',spatial:'空间题',draw:'自由绘图',scene:'场景题',quick:'快问快答',level:'程度题',exclude:'排除题',imagine:'想象题',instinct:'直觉二选一',image:'图片情境',gallery:'看图选择',color:'色彩氛围',word:'词语联想',multi:'多选题'};
const kind=q=>kinds[q.kind||q.type];
export const questionEditor=request=>({
 setup(){
  const quiz=ref('talent'),data=ref(null),term=ref(''),draft=ref(null),busy=ref(false),note=ref(''),error=ref('');
  const list=computed(()=>(data.value?.questions||[]).filter(q=>[q.id,kind(q),q.title,q.scene,...(q.options||[])].join(' ').includes(term.value.trim())));
  const dirty=computed(()=>draft.value&&JSON.stringify(draft.value)!==JSON.stringify(data.value.questions[draft.value.id-1]));
  function check(){return !dirty.value||window.confirm('当前修改还未发布，放弃这些修改？');}
  function select(q,force=false){
   if(!force&&!check())return;
   draft.value=JSON.parse(JSON.stringify(q));error.value=note.value='';
  }
  async function open(id){
   if(busy.value||!check())return;
   busy.value=true;error.value='';
   try{
    const result=await request('questions?quiz='+id);
    data.value=result;quiz.value=id;term.value='';select(result.questions[0],true);
   }catch(e){error.value=e.message;}
   finally{busy.value=false;}
  }
  async function save(reset=false){
   if(busy.value||reset&&!window.confirm('将本题恢复到项目原版并发布？'))return;
   busy.value=true;error.value=note.value='';
   try{
    const q=draft.value;
    data.value=await request('questions',{...q,reset,quiz:quiz.value,version:data.value.version});
    select(data.value.questions[q.id-1],true);
    note.value='第 '+q.id+' 题已'+(reset?'恢复原版':'发布')+'，新激活的测评将使用更新后的题库。';
   }catch(e){error.value=e.message;}
   finally{busy.value=false;}
  }
  function warn(e){if(dirty.value){e.preventDefault();e.returnValue='';}}
  onMounted(()=>{open(quiz.value);window.addEventListener('beforeunload',warn);});
  onUnmounted(()=>window.removeEventListener('beforeunload',warn));
  return {catalog,quiz,data,term,draft,list,busy,note,error,dirty,kind,select,open,save};
 },
 template:`
 <div class="title-row"><div><h2>题库管理</h2><p class="help">按项目发布修改。已激活的测评和已有报告保持原版。</p></div>
 <a class="link" :href="'/'+quiz" target="_blank">预览首页 ↗</a></div>
 <div class="buttons bank-tabs"><button v-for="item in catalog" :class="quiz===item.id?'primary':'secondary'" :disabled="busy" @click="open(item.id)">{{item.shortTitle}}</button></div>
 <p v-if="error" class="error" role="alert">{{error}}</p>
 <p v-if="note" class="notice" role="status">{{note}}</p>
 <div class="bank-layout" v-if="data">
 <aside class="card"><div class="title-row"><strong>题目目录 · {{list.length}} / {{data.questions.length}}</strong><span class="help">{{data.version?'版本 '+data.version:'原版'}}</span></div>
 <input type="search" v-model="term" placeholder="搜索题号、题型、题目或选项">
 <div class="question-list">
 <button v-for="q in list" :key="q.id" :aria-pressed="draft.id===q.id" :disabled="busy" @click="select(q)">
 <span>{{String(q.id).padStart(2,'0')}} · {{kind(q)}} {{q.edited?' · 已修改':''}}</span>{{q.title}}</button>
 <p v-if="!list.length" class="help">没有符合条件的题目</p></div></aside>
 <form class="card editor" @submit.prevent="save()">
 <div class="title-row"><h2>第 {{draft.id}} 题 · {{kind(draft)}}</h2><span class="help">{{dirty?'待发布':draft.edited?'已发布':'原版题目'}}</span></div>
 <label v-if="draft.scene!==undefined">场景与提示<input v-model="draft.scene" maxlength="300"></label>
 <label>题目<textarea v-model="draft.title" maxlength="200" required rows="2"></textarea></label>
 <div v-if="draft.multi" class="buttons"><label>最少选择<input v-model.number="draft.multi.min" type="number" min="2" :max="draft.options.length" required></label><label>最多选择<input v-model.number="draft.multi.max" type="number" :min="draft.multi.min" :max="draft.options.length" required></label><p class="help">修改数量时请同步检查题干中的数字。</p></div>
 <label v-if="draft.correct">标准答案<select v-model="draft.correct"><option v-for="v in ['A','B','C','D']">{{v}}</option></select></label>
 <template v-if="draft.options"><p class="help">选项沿用原有顺序和计分，请保留各项含义。{{draft.type==='choice'?'从上至下对应 0 至 3 分。':''}}</p>
 <div class="option-edit" v-for="(option,i) in draft.options" :key="i">
 <b>{{String.fromCharCode(65+i)}}</b>
 <template v-if="Array.isArray(option)"><input v-model="option[0]" maxlength="200" required><input v-for="j in option.length-1" type="color" v-model="option[j]"></template>
 <input v-else v-model="draft.options[i]" maxlength="200" required :aria-label="'选项 '+(i+1)">
 </div></template>
 <p v-else class="help">本题保留原互动素材和操作方式。</p>
 <div class="buttons"><button class="primary" :disabled="!dirty||busy">保存并发布</button>
 <button type="button" class="secondary" :disabled="busy||!dirty" @click="select(data.questions[draft.id-1],true)">撤销修改</button>
 <button type="button" class="link danger-link" v-if="draft.edited" :disabled="busy" @click="save(true)">恢复原版</button></div>
 </form></div>`
});
