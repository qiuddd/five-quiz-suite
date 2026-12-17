import {createApp, computed, nextTick, onMounted, ref, watch} from 'vue/dist/vue.esm-bundler.js';
import {Draw,Spatial} from './tasks.mjs';
import {chime,play,stop} from './audio.mjs';
import {buildReading} from './report-content.mjs';
import {ReportNotice,TopicReport} from './topic-report.mjs';
import {posterThemes} from './topic-posters.mjs';
import {project} from '../quiz-catalog.mjs';
import './style.css';
import './cosmic.css';
import './topics.css';
import './stage.css';
import './experience.css';
import {Panorama,Guide,Reveal,artwork,places,ArtChoices,galleryFor} from './experience.mjs';
import {Spirit,SkyMap} from './spirit.mjs';

const icons=[['✒','语言'],['▦','逻辑'],['◇','空间'],['◉','内省'],['♧','人际'],['✋','动觉'],['♫','音乐'],['❧','自然'],['✦','创造'],['✿','美学']];
const scale=['几乎从不','偶尔','经常','几乎每次'];
const waves=[5,8,4,13,20,8,12,26,18,29,14,21,11,6,16,8,5];
const loadingStages=[
 ['汇总作答','整理你的日常行为与感官选择'],
 ['绘制星图','将十个维度汇成一张图谱'],
 ['生成报告','配对天赋原型与行动建议']
];
const starLabels=[['语言',50,20],['逻辑',71,29],['空间',83,45],['内省',83,64],['人际',71,80],['动觉',50,89],['音乐',29,80],['自然',17,64],['创造',17,45],['美学',29,29]];
const samples=[
 {key:'dream',title:'诗意造梦家',line:'用感受和观察，为日常找到自己的表达。'},
 {key:'structure',title:'结构推演师',line:'在零散的线索里，找出清晰可验证的结构。'},
 {key:'weave',title:'灵感编织者',line:'把看似无关的点子连起来，做成新的作品。'},
 {key:'connect',title:'温柔连接者',line:'听出话里的心情，帮彼此说出真正的期待。'},
 {key:'observe',title:'敏锐观察者',line:'从细微的变化里，发现别人错过的线索。'}
];
function groupResults(items){
 const groups=[];
 for(let start=0;start<items.length;){
  // Split a final group of four into two pairs.
  const size=items.length-start===4?2:3;
  const cards=items.slice(start,start+size);
  groups.push({cards,start:start+1,end:start+cards.length});
  start+=cards.length;
 }
 return groups;
}
const normalizeCode=value=>value.replace(/\s/g,'').toUpperCase();
async function api(path,options={}){
 const {data,headers}=options;
 let res;
 try{res=await fetch('/api/v1'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...headers},body:data?JSON.stringify(data):undefined});}
 catch{throw new Error('网络连接异常，请稍后重试');}
 const out=await res.json().catch(()=>null);
 if(!res.ok||!out)throw Object.assign(new Error(out?.error||'服务暂不可用，请稍后重试'),{status:res.status});
 return out;
}
function readDraft(code){try{return JSON.parse(localStorage.getItem('weave:'+code));}catch{return null;}}
function saveDraft(code,data){try{data?localStorage.setItem('weave:'+code,JSON.stringify(data)):localStorage.removeItem('weave:'+code);}catch{}}
function fmtTime(n){return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(s=>String(s).padStart(2,'0')).join(':');}

createApp({
 directives:{
  revealSections:{
   mounted(element){
    const observer=new IntersectionObserver(entries=>{
     for(const entry of entries){
      if(!entry.isIntersecting)continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
     }
    });
    element.sectionObserver=observer;
    element.querySelectorAll('.dimension-detail,.report-card,.topic-report-section,.metric-list,.radar').forEach(section=>observer.observe(section));
   },
   unmounted(element){element.sectionObserver.disconnect();}
  }
 },
 components:{Spirit,SkyMap,Panorama,Guide,Reveal,Draw,Spatial,ReportNotice,TopicReport,ArtChoices},
 setup(){
  const adminReport=location.pathname.startsWith('/admin/report/');
  const quizId=ref(project(location.pathname.split('/')[1])?.id||'talent');
  const currentProject=computed(()=>project(quizId.value));
  const topicPoster=computed(()=>posterThemes[quizId.value]||null);
  const results=computed(()=>topicPoster.value?.samples||samples);
  const groups=computed(()=>groupResults(results.value));
  const posters=computed(()=>['主视觉',topicPoster.value?.mapTitle||'十维天赋星图',
   ...groups.value.map(({start,end})=>'结果图鉴第'+start+'至'+end+'项')]);
  const routes={get home(){return '/'+quizId.value;},get quiz(){return this.home+'/quiz';},get loading(){return this.home+'/loading';}};
  const questionCount=ref(quizId.value==='talent'?45:0),createdAt=ref(0);
  const adminCode=ref(''),adminError=ref('');
  const page=ref(adminReport?'admin-report-loading':'home'),modal=ref(''),message=ref(''),error=ref(''),busy=ref(false),syncStatus=ref('');
  const code=ref(''),input=ref(''),questions=ref([]),answers=ref({}),index=ref(1),revision=ref(0),resume=ref(null),lastReport=ref(null);
  const homeCode=ref(''),homeError=ref('');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const levels=ref(waves);
  const posterTrack=ref(null),posterIndex=ref(0);
  // Keep the slides in the scroll track, but defer their offscreen artwork.
  const artReady=ref([true]);
  function warmPoster(i){artReady.value[i]=true;}
  watch([posterTrack,posterIndex],([track,i],_,cleanup)=>{
   if(!track)return;
   warmPoster(i);
   if(i+1>=posters.value.length||artReady.value[i+1])return;
   const timer=setTimeout(()=>warmPoster(i+1),1800);
   cleanup(()=>clearTimeout(timer));
  },{flush:'sync'});
  let posterDrag;
  const selected=ref(null),sound=ref(''),report=ref(null),reportId=ref(''),remaining=ref(0),drawing=ref(null);
  const preview=ref(''),exporting=ref(false),exportTarget=ref(null),loadingStep=ref(0),loadingProgress=ref(0),inputEl=ref(null);
  let reportTimer,toastTimer,sessionLoad,syncPromise,dirty=false,changed=0,needsRetry=false,quitting=0;
  const question=computed(()=>questions.value[index.value-1]);
  const gallery=computed(()=>galleryFor(quizId.value,question.value));
  const finalReady=computed(()=>questions.value.length>0&&Object.keys(answers.value).length===questions.value.length);
  const locked=computed(()=>question.value?.type==='draw'&&Object.hasOwn(answers.value,index.value));
  const automatic=computed(()=>index.value<questionCount.value&&['choice','preference','palette','audio','spatial'].includes(question.value?.type));
  const stepping=ref(false);
  let stepTimer;
  function cancelStep(){
   clearTimeout(stepTimer);
   stepping.value=false;
  }
  watch([page,index],cancelStep,{flush:'sync'});
  function pick(value){
   if(page.value!=='quiz'||busy.value||stepping.value||locked.value)return;
   selected.value=value;
   if(!automatic.value)return;
   const revisiting=Object.hasOwn(answers.value,index.value);
   stepping.value=true;
   stepTimer=setTimeout(()=>{
    stepping.value=false;
    advance();
   },revisiting?260:140);
  }
  const canAdvance=computed(()=>!busy.value&&(locked.value||(question.value?.type==='bubble'?selected.value?.length>=question.value.multi.min&&selected.value.length<=question.value.multi.max:selected.value!==null)));
  const pendingChoice=computed(()=>!locked.value&&selected.value!==null&&JSON.stringify(selected.value)!==JSON.stringify(answers.value[index.value]));
  const completed=computed(()=>Object.keys(answers.value).length);
  // Keep tentative choices local when reviewing earlier questions.
  const pendingPicks=new Map();
  const ceremony=ref(false);
  const spark=ref(0);
  function burst(){
   spark.value++;
   if(fx.value)chime('pick');
  }
  function previewArt(sample){
   if(['city','history'].includes(quizId.value))return artwork(quizId.value,sample.title);
   return sample.image?'/art/immersive-'+sample.image+'.webp':'/art/night-'+sample.key+'.webp';
  }
  function replay(){
   if(exporting.value||!report.value||!remaining.value)return;
   window.scrollTo(0,0);
   ceremony.value=true;
   page.value='loading';
   if(fx.value)chime('gather');
  }
  function finishReveal(){
   ceremony.value=false;
   go('report','replace');
  }
  const fx=ref(true);
  try{fx.value=localStorage.getItem('ui-audio')!=='off';}catch{}
  function toggleFx(){
   fx.value=!fx.value;
   try{localStorage.setItem('ui-audio',fx.value?'on':'off');}catch{}
   if(fx.value)chime('pick');
  }
  function feedback(event){
   if(!fx.value||question.value?.type==='audio'||event.target.closest('.fx-switch'))return;
   const button=event.target.closest('button');
   if(button)chime(button.matches('.primary')?'next':'pick');
  }
  const portrait=computed(()=>{
   const data=report.value;
   if(!data)return 'lead';
   return ['structure','observe','dating-0','dating-3'].includes(data.profile?.image||data.hero)?'partner':'lead';
  });
  const scene=computed(()=>report.value?.profile?'night-'+report.value.profile.image:'immersive-'+report.value?.hero);
  const axes=computed(()=>{
   if(!report.value?.dims)return [];
   return icons.map(([,label],i)=>({label,angle:-Math.PI/2+i*Math.PI/5,score:report.value.dims.find(d=>d.label===label).score}));
  });
  const poly=(ratio)=>axes.value.map(a=>point(a.angle,typeof ratio==='number'?ratio:a.score/20)).join(' ');
  const point=(angle,ratio)=>[150+Math.cos(angle)*89*ratio,115+Math.sin(angle)*89*ratio];
  const reading=computed(()=>report.value?.dims?buildReading(report.value):null);
  const tasks=computed(()=>report.value?.tasks?.filter(t=>!t.skipped)||[]);
  function toast(s){message.value=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{message.value='';},3500);}
  function locationFor(screen){
   return screen==='report'?routes.home+'/report/'+reportId.value:routes[screen]||routes.home;
  }
  function go(screen,mode='push'){
   if(screen==='home'&&page.value!=='home')posterIndex.value=0;
   if(screen!=='loading')ceremony.value=false;
   page.value=screen;
   const href=locationFor(screen);
   if(!adminReport&&location.pathname!==href)history[mode==='replace'?'replaceState':'pushState']({},'',href);
   window.scrollTo(0,0);
  }
  function refreshHome(){
   if(!sessionLoad){
    sessionLoad=api('/session?quiz='+quizId.value).then(r=>{
     resume.value=(r.quiz?.quiz??'talent')===quizId.value?r.quiz:null;
     lastReport.value=(r.report?.quiz??'talent')===quizId.value?r.report:null;
     questionCount.value=r.questionCount??questionCount.value;
    }).finally(()=>{sessionLoad=null;});
   }
   return sessionLoad;
  }
  async function home(mode='push'){
   stop();clearInterval(reportTimer);sound.value='';if(dirty)queueSave();
   go('home',mode);
   try{await refreshHome();}catch{toast('暂时无法连接，断点仍保存在当前浏览器');}
  }
  async function openModal(intent){
   if(intent==='quiz'&&resume.value){await activate(resume.value.code,'quiz');return;}
   if(intent==='report'&&lastReport.value){await showReport(lastReport.value.reportId);return;}
   modal.value=intent;error.value='';input.value='';
   await nextTick();inputEl.value?.focus();
  }
  async function startHome(){
   if(!/^[A-Z2-9]{8}$/.test(homeCode.value)){
    homeError.value='请输入订单发送的 8 位授权码';return;
   }
   await activate(homeCode.value,'quiz');
  }
  function updateHomeInput(event){
   homeCode.value=normalizeCode(event.target.value);
   event.target.value=homeCode.value;
   homeError.value='';
  }
  function updateLookupInput(event){
   input.value=normalizeCode(event.target.value);
   event.target.value=input.value;
   error.value='';
  }
  function showPoster(index){
   const track=posterTrack.value;
   if(!track)return;
   const next=(index+posters.value.length)%posters.value.length;
   warmPoster(next);
   const adjacent=Math.abs(next-posterIndex.value)===1;
   track.scrollTo({left:next*track.clientWidth,behavior:!motion.matches&&adjacent?'smooth':'instant'});
  }
  function updatePoster(){
   const track=posterTrack.value;
   if(track?.clientWidth){
    const fraction=track.scrollLeft/track.clientWidth;
    warmPoster(Math.min(posters.value.length-1,Math.max(0,Math.ceil(fraction))));
   }
   if(track?.clientWidth)posterIndex.value=Math.min(posters.value.length-1,Math.max(0,Math.round(track.scrollLeft/track.clientWidth)));
  }
  function posterKey(event){
   if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
   event.preventDefault();
   showPoster(posterIndex.value+(event.key==='ArrowRight'?1:-1));
  }
  function posterStart(event){
   if(event.pointerType==='mouse'&&event.button===0){
    posterDrag={x:event.clientX,id:event.pointerId};
    event.currentTarget.setPointerCapture(event.pointerId);
   }
  }
  function posterEnd(event){
   if(posterDrag?.id!==event.pointerId)return;
   const moved=event.clientX-posterDrag.x;
   posterDrag=null;
   if(Math.abs(moved)>40)showPoster(posterIndex.value+(moved<0?1:-1));
  }
  async function activate(raw,intent){
   if(busy.value)return;
   busy.value=true;error.value='';homeError.value='';
   try{
    if(sessionLoad)await sessionLoad.catch(()=>{});
    if(syncPromise)await syncPromise;
    const normalized=normalizeCode(raw);
    const r=await api('/auth/verify',{data:{code:normalized,intent,quiz:quizId.value}});
    if(r.state==='report'){homeCode.value='';modal.value='';await showReport(r.reportId);return;}
    const nextCode=r.code||normalized;
    const data=await api('/quiz/'+(quizId.value==='talent'?'talent_10d_v1':quizId.value),{headers:{'X-Talent-Code':nextCode}});
    homeCode.value='';
    code.value=nextCode;
    pendingPicks.clear();
    clearInterval(reportTimer);
    questions.value=data.questions;
    questionCount.value=data.questions.length;
    const local=readDraft(code.value);
    const pending=local?.pending&&local.revision===r.revision;
    answers.value=pending?local.answers:r.answers;
    index.value=pending?local.cursor:r.cursor;
    if(quizId.value==='talent'&&typeof answers.value[38]==='string'&&answers.value[38]!==r.answers[38]){
     delete answers.value[38];
     index.value=Math.min(index.value,38);
    }
    selected.value=priorSelection();
    revision.value=r.revision;
    dirty=!!pending;changed++;
    syncStatus.value=pending?'正在同步':'进度已保存';
    modal.value='';go('quiz');
    if(pending)queueSave();
   }catch(e){
    if(modal.value)error.value=e.message;
    else if(page.value==='home')homeError.value=e.message;
    else toast(e.message);
   }finally{busy.value=false;}
  }
  function snapshot(){
   return {quiz:quizId.value,code:code.value,answers:answers.value,cursor:index.value,revision:revision.value};
  }
  function changedAnswer(){
   dirty=true;
   changed++;
   saveDraft(code.value,{...snapshot(),pending:true});
   queueSave();
  }
  function queueSave(){
   if(syncPromise||!dirty)return syncPromise;
   syncPromise=(async()=>{
    while(dirty){
     const payload=snapshot(), version=changed;
     dirty=false;needsRetry=false;syncStatus.value='正在同步';
     try{
      const r=await api('/quiz/progress',{data:payload});
      if(r.state==='report'){
       saveDraft(payload.code,null);
       if(page.value==='quiz')await showReport(r.reportId);
       break;
      }
      revision.value=r.revision;
      if(r.conflict){
       answers.value={...r.answers,...answers.value};
       for(const q of questions.value)if(q.type==='draw'&&Object.hasOwn(r.answers,q.id))answers.value[q.id]=r.answers[q.id];
       dirty=true;
      }
      const pending=dirty||version!==changed;
      saveDraft(payload.code,{...snapshot(),pending});
      syncStatus.value=pending?'正在同步':'进度已保存';
     }catch(error){
      if(error.status===403||error.status===410){
       dirty=false;saveDraft(payload.code,null);
       if(page.value==='quiz'&&code.value===payload.code){await home('replace');toast(error.message);}
       break;
      }
      syncStatus.value='已保存在本机';needsRetry=true;dirty=true;
      saveDraft(payload.code,{...snapshot(),pending:true});break;
     }
    }
   })().finally(()=>{syncPromise=null;if(dirty&&!needsRetry)queueSave();});
   return syncPromise;
  }
  function answer(value){
   if(busy.value||!question.value||locked.value)return;
   pendingPicks.delete(index.value);
   answers.value={...answers.value,[index.value]:value};
   if(index.value<questionCount.value)index.value++;
   changedAnswer();
  }
  function previous(){
   if(index.value===1||busy.value)return;
   if(!locked.value&&!stepping.value){
    pendingPicks.set(index.value,selected.value);
   }
   index.value--;changedAnswer();
  }
  async function advance(){
   if(!canAdvance.value||stepping.value)return;
   if(locked.value){index.value++;changedAnswer();return;}
   const value=question.value.type==='draw'?drawing.value.capture():selected.value;
   if(index.value<questionCount.value){answer(value);return;}
   answers.value={...answers.value,[index.value]:value};
   changedAnswer();
   await submit();
  }
  function toggleBubble(i){
   const picks=Array.isArray(selected.value)?selected.value:[];
   if(picks.includes(i))selected.value=picks.filter(j=>j!==i);
   else if(picks.length<question.value.multi.max)selected.value=[...picks,i];
  }
  async function hear(opt){
   if(sound.value===opt){stop();sound.value='';return;}
   sound.value=opt;
   try{await play(index.value,opt,()=>{sound.value='';},bins=>{levels.value=bins;});}
   catch(e){sound.value='';toast(e.message);}
  }
  async function submit(){
   if(busy.value||!finalReady.value)return;
   busy.value=true;
   try{
    if(syncPromise)await syncPromise;
    if(page.value!=='quiz')return;
    go('loading');
    if(fx.value)chime('gather');
    const start=performance.now();
    const duration=1950;
    const step=setInterval(()=>{
     const elapsed=performance.now()-start;
     loadingProgress.value=Math.min(93,Math.round(elapsed/duration*100));
     loadingStep.value=Math.min(2,Math.floor(elapsed/680));
    },80);
    loadingStep.value=0;
    loadingProgress.value=0;
    try{
     const r=await api('/quiz/submit',{data:snapshot()});
     dirty=false;saveDraft(code.value,null);
     await new Promise(resolve=>setTimeout(resolve,Math.max(0,duration-(performance.now()-start))));
     if(page.value==='loading')await showReport(r.reportId,'replace',true);
    }finally{clearInterval(step);}
   }catch(e){go('quiz','replace');toast(e.message);}
   finally{busy.value=false;}
  }
  async function showReport(id,mode='push',reveal=false){
   try{
    const reportPath=(adminReport?'/admin/report/':'/report/')+encodeURIComponent(id);
    const r=await api(adminReport?reportPath:reportPath+'?quiz='+quizId.value);
    if(reveal&&page.value!=='loading')return;
    if(adminReport){adminCode.value=r.code;quizId.value=r.quiz||'talent';}
    createdAt.value=r.createdAt??r.expiresAt-86400000;
    reportId.value=id;report.value=r.report;lastReport.value={reportId:id};
    clearInterval(reportTimer);
    const deadline=Date.now()+r.ttlSeconds*1000;
    function update(){
     remaining.value=Math.max(0,Math.ceil((deadline-Date.now())/1000));
     if(remaining.value===0){
      clearInterval(reportTimer);report.value=null;preview.value='';lastReport.value=null;
      try{localStorage.removeItem('check:'+id);localStorage.removeItem('check-v2:'+id);}catch{}
      go('expired','replace');
     }
    }
    update();if(!remaining.value)return;
    reportTimer=setInterval(update,1000);
    if(reveal){
     loadingProgress.value=100;
     ceremony.value=true;
    }else go('report',mode);
   }catch(e){
    if(e.status===410){lastReport.value=null;go('expired','replace');}
    else if(adminReport&&e.status===401)location.replace('/admin/login?next='+encodeURIComponent(location.pathname));
    else if(adminReport){adminError.value=e.message;go('admin-report-error','replace');}
    else{
     if(page.value==='loading')await home('replace');
     toast(e.message);
    }
   }
  }
  async function saveImage(){
   if(exporting.value||!exportTarget.value)return;
   exporting.value=true;
   try{
    const [{default:html2canvas}]=await Promise.all([import('html2canvas'),document.fonts?.ready]);
    const target=exportTarget.value;
    await target.querySelector('.spirit')?.ready;
    const scale=Math.min(2,Math.sqrt(12000000/(target.scrollWidth*target.scrollHeight)),16300/target.scrollHeight);
    await Promise.all([...target.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));
    const canvas=await html2canvas(target,{scale,backgroundColor:getComputedStyle(target).getPropertyValue('--paper').trim()||'#111127',useCORS:true});
    if(page.value==='report')preview.value=canvas.toDataURL('image/png');
    canvas.width=0;canvas.height=0;
    if(!adminReport)api('/report-export',{data:{reportId:reportId.value}}).catch(()=>{});
   }catch{toast('长图生成失败，请再试一次');}
   finally{exporting.value=false;}
  }
  function quit(){
   if(Date.now()-quitting>3000){quitting=Date.now();toast('进度已保存，再按一次返回首页');return;}
   home('replace');
  }
  function priorSelection(){
   const value=pendingPicks.get(index.value)??answers.value[index.value]??null;
   return quizId.value==='talent'&&index.value===38&&typeof value==='string'?null:value;
  }
  watch(index,()=>{
   stop();sound.value='';
   window.scrollTo(0,0);
   selected.value=priorSelection();
  });
  // Keep the CSS animation objects alive. On an early swipe settle only
  // the finite entrances, leaving the looping layers at their current phase.
  const visited=new Set();
  function settleEntrance(slide){
   for(const animation of slide.getAnimations?.({subtree:true})||[]){
    if(animation.animationName&&animation.effect?.getTiming().iterations===1)animation.finish();
   }
  }
  watch([posterTrack,posterIndex,modal],([track,position,dialog],_,cleanup)=>{
   if(!track||dialog)return;
   const slide=track.children[position];
   let disposed=false,ready=false,timer,limit;
   function present(){
    clearTimeout(timer);
    if(!ready||disposed)return;
    slide.classList.toggle('launched',!document.hidden);
    if(!document.hidden){
     visited.add(position);
     timer=setTimeout(()=>showPoster(position+1),5000);
    }
   }
   if(visited.has(position)){
    settleEntrance(slide);
    ready=true;present();
   }else{
    const images=Array.from(slide.querySelectorAll('img'),img=>img.decode?.());
    const actor=slide.querySelector('canvas');
    if(actor?.ready)images.push(actor.ready);
    Promise.race([Promise.allSettled(images),new Promise(resolve=>{limit=setTimeout(resolve,1300)})])
     .then(()=>{ready=true;present()});
   }
   document.addEventListener('visibilitychange',present);
   cleanup(()=>{
    disposed=true;clearTimeout(limit);clearTimeout(timer);
    if(visited.has(position))settleEntrance(slide);
    slide.classList.remove('launched');
    document.removeEventListener('visibilitychange',present);
   });
  },{flush:'post'});
  onMounted(async()=>{
   const current=location.pathname;
   document.title=currentProject.value.title+' · 探索研究所';
   if(adminReport){await showReport(current.split('/').pop(),'replace');return;}
   window.addEventListener('online',()=>{if(dirty)queueSave();});
   window.addEventListener('popstate',()=>{
    if(page.value==='quiz'){
     if(Date.now()-quitting<=3000){home('replace');return;}
     history.pushState({},'',routes.quiz);quit();return;
    }
    if(location.pathname.startsWith(routes.home+'/report/'))showReport(location.pathname.split('/').pop(),'replace');
    else home('replace');
   });
   try{
    await refreshHome();
    if(current.startsWith(routes.home+'/report/'))await showReport(current.split('/').pop(),'replace');
    else if(current===routes.loading&&!resume.value&&lastReport.value)await showReport(lastReport.value.reportId,'replace');
    else if((current===routes.quiz||current===routes.loading)&&resume.value)await activate(resume.value.code,'quiz');
    else go('home','replace');
   }catch{go('home','replace');toast('网络暂不可用，请稍后再试');}
  });
  return {pick,automatic,stepping,results,groups,gallery,replay,completed,ceremony,finishReveal,previewArt,places,spark,burst,fx,toggleFx,feedback,portrait,scene,page,quizId,currentProject,topicPoster,questionCount,createdAt,adminReport,adminCode,adminError,modal,message,error,busy,syncStatus,input,inputEl,homeCode,homeError,artReady,posterTrack,posterIndex,posters,showPoster,updatePoster,posterKey,posterStart,posterEnd,resume,question,index,selected,sound,locked,canAdvance,pendingChoice,drawing,report,reading,remaining,preview,exporting,exportTarget,loadingStep,loadingProgress,loadingStages,axes,point,poly,tasks,starLabels,samples,scale,waves,levels,fmtTime,openModal,startHome,updateHomeInput,updateLookupInput,activate,home,previous,advance,toggleBubble,hear,saveImage,quit};
 },
 template:`
 <main class="shell" :class="['screen-'+page,'theme-'+quizId]">
  <section v-if="page==='home'" class="home">
   <header class="masthead"><span class="brand"><i aria-hidden="true">✦</i>天赋密码研究所</span>
    <button class="fx-switch" :aria-pressed="fx" aria-label="界面音效" @click="toggleFx">{{fx?'♫':'♩'}}<s v-if="!fx"></s></button>
    <button class="text-button" @click="openModal('report')">我的报告</button></header>
   <div class="poster-frame">
    <div class="poster-track" ref="posterTrack" role="region" aria-label="探索介绍海报" tabindex="0" @scroll.passive="updatePoster" @keydown="posterKey" @pointerdown="posterStart" @pointerup="posterEnd">
     <section class="home-hero home-poster revealed" aria-label="主视觉" :aria-hidden="posterIndex!==0">
      <div class="meteor-field" aria-hidden="true"><i v-for="n in 7" :key="n" :style="{'--n':n}"></i></div>
      <div class="hero-copy"><h1><span>{{topicPoster?.title[0]||'发现你的'}}</span><br><span>{{topicPoster?.title[1]||'隐藏天赋密码'}}</span></h1>
       <p>{{topicPoster?.line||'从 45 个选择里，读懂你的独特之处。'}}</p></div>
       <div class="hero-stage" @click="burst">
        <div class="aureole" aria-hidden="true"><i></i><i></i></div>
        <div class="comet-track" aria-hidden="true"><i></i></div>
        <Panorama v-if="quizId==='city'||quizId==='history'" :topic="quizId" :active="posterIndex===0" />
        <template v-else><div class="arc-frame"></div><Spirit :topic="quizId" /></template>
        <div class="stardust" aria-hidden="true"><i v-for="n in 22" :key="n" :style="{'--n':n,left:((n*41)%98)+'%',top:((n*61)%92+3)+'%'}"></i></div>
        <div class="spark-ring" :key="spark" aria-hidden="true"></div>
       </div>
     </section>
     <section class="home-feature star-feature home-poster revealed" :aria-hidden="posterIndex!==1">
      <h2>{{topicPoster?.mapTitle||'十维天赋星图'}}</h2><p>{{topicPoster?.mapLine||'你将探索的 10 种天赋维度'}}</p>
      <SkyMap v-if="artReady[1]" :labels="topicPoster?.nodes||starLabels" :src="topicPoster?'/art/immersive-'+quizId+'-map.webp':'/art/constellation.webp'" />
     </section>
     <section v-for="(group,n) in groups" :key="group.start" class="home-feature example-feature home-poster revealed" :aria-hidden="posterIndex!==n+2">
      <header class="collection-title">
       <h2>{{topicPoster?.collection||'天赋原型图鉴'}}</h2>
       <p>共 {{results.length}} {{topicPoster?.unit||'种天赋原型'}}<span aria-hidden="true">✦</span>第 {{n+1}} / {{groups.length}} 页</p>
      </header>
      <div class="example-list" :class="{pair:group.cards.length===2}" v-if="artReady[n+2]"><article v-for="(sample,i) in group.cards" :key="sample.title" :class="sample.key?'example-'+sample.key:''" :style="{'--order':i}">
       <div class="sample-portrait"><img class="sample-base" :src="previewArt(sample)" alt="" draggable="false"><template v-if="quizId==='talent'||quizId==='dating'"><img v-if="n===0&&i<2" class="sample-actor" :src="'/art/'+quizId+'-'+(i===1?'partner':'lead')+'.webp'" alt=""><img class="sample-silk" :src="'/art/'+quizId+'-silk.webp'" alt=""></template></div><div><h3>{{sample.title}}</h3><p>{{sample.line}}</p></div>
      </article></div>
     </section>
    </div>
    <div class="poster-controls" aria-label="海报切换">
     <button v-for="(name,i) in posters" :key="name" class="poster-dot" type="button" :aria-label="'查看'+name" :aria-pressed="posterIndex===i" @click="showPoster(i)"></button>
    </div>
   </div>
   <form class="home-foot" @submit.prevent="startHome">
     <input class="code-input" aria-label="8 位授权码" :value="homeCode" @input="updateHomeInput" :disabled="busy" :aria-invalid="!!homeError" aria-describedby="home-code-feedback" maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="输入 8 位授权码">
     <p class="home-error" id="home-code-feedback"><span v-if="homeError" role="alert">{{homeError}}</span></p>
     <button class="primary" :disabled="busy"><span aria-hidden="true">✦</span> {{busy?'正在验证…':quizId==='talent'?'开启我的天赋探索':'开始测评'}}</button>
     <button v-if="resume" class="text-button home-resume" type="button" :disabled="busy" @click="activate(resume.code,'quiz')">继续未完成的测评 · 第 {{resume.cursor}} / {{questionCount}} 题</button>
     <p class="home-facts"><span v-if="quizId==='talent'">◷ 约 8–10 分钟</span><span v-if="questionCount">◈ {{questionCount}} 道探索题</span><span>{{quizId==='talent'?'✧ 10 维天赋':'报告保留 24 小时'}}</span></p>
   </form>
  </section>

  <section v-else-if="page==='quiz'&&question" class="quiz" @click.capture="feedback">
   <header class="quiz-head">
    <button class="back" aria-label="返回首页" @click="quit">‹</button>
    <span class="quiz-exploring">{{currentProject.eyebrow}}<button class="fx-switch" :aria-pressed="fx" aria-label="界面音效" @click="toggleFx">{{fx?'♫':'♩'}}<s v-if="!fx"></s></button></span><strong>{{String(index).padStart(2,'0')}} / {{questionCount}}</strong>
    <div class="progress" role="progressbar" :aria-valuenow="index" :aria-valuemax="questionCount"><i :style="{width:index/questionCount*100+'%'}"></i></div>
   </header>
   <article class="workspace" :class="['question-'+question.type,{'art-question':gallery}]" :key="question.id">
    <div class="question-head"><p>{{question.scene}}</p><h2>{{question.title}}</h2></div>
    <p v-if="locked" class="locked">已作答，这道互动题已保存。</p>
    <ArtChoices v-else-if="gallery" :items="gallery" :compact="question.type==='palette'" :value="selected" @pick="pick" />
    <template v-else-if="question.type==='choice'||question.type==='preference'">
     <button class="option scale-option" v-for="(value,i) in question.options||scale" :key="i" :class="{chosen:selected===i}" :aria-pressed="selected===i" @click="pick(i)"><span class="answer-letter">{{'ABCD'[i]}}</span><span>{{value}}</span><span class="answer-mark" aria-hidden="true"></span></button>
    </template>
    <template v-else-if="question.type==='bubble'">
     <div class="pick-count" role="status"><b>多选题 · 请选择 {{question.multi.min===question.multi.max?question.multi.min:question.multi.min+"–"+question.multi.max}} 项</b><span>已选 {{selected?.length||0}} / {{question.multi.max}}</span></div>
     <div class="bubble-grid">
      <button v-for="(value,i) in question.options" :key="value" class="bubble" :class="{chosen:selected?.includes(i)}" :aria-pressed="selected?.includes(i)||false" :disabled="selected?.length===question.multi.max&&!selected.includes(i)" @click="toggleBubble(i)"><span class="answer-letter">{{'ABCDEF'[i]}}</span><span>{{value}}</span><span class="answer-mark" aria-hidden="true"></span></button>
     </div>
    </template>
    <template v-else-if="question.type==='audio'">
     <div class="audio-row ref-audio" :class="{playing:sound==='ref'}" @click.self="hear('ref')">
      <strong>参考音</strong><button aria-label="播放参考音" class="play" @click="hear('ref')">{{sound==='ref'?'Ⅱ':'▶'}}</button>
      <span class="wave" @click="hear('ref')" :class="{active:sound==='ref'}" aria-hidden="true"><i v-for="(h,i) in (sound==='ref'?levels:waves)" :key="i" :style="{height:h+'px',animationDelay:i*0.035+'s'}"></i></span>
     </div>
     <div class="audio-grid"><div class="audio-row" v-for="opt in ['A','B','C','D']" :key="opt" :class="{chosen:selected===opt,playing:sound===opt}" @click.self="pick(opt)">
      <span @click="pick(opt)">{{opt}}</span><button class="play" :aria-label="'播放选项 '+opt" @click="hear(opt)">{{sound===opt?'Ⅱ':'▶'}}</button>
      <span class="wave" @click="hear(opt)" :class="{active:sound===opt}" aria-hidden="true"><i v-for="(h,i) in (sound===opt?levels:waves)" :key="i" :style="{height:h+'px',animationDelay:i*0.035+'s'}"></i></span>
      <button class="radio" :aria-label="'选择 '+opt" :aria-pressed="selected===opt" @click="pick(opt)"></button>
     </div></div>
     <p class="listen-tip">点波形试听，点右侧圆圈选答案</p>
     <button class="text-button optional-task" :aria-pressed="selected==='skip'" @click="pick('skip')">{{selected==='skip'?'已选择跳过音频':'暂时无法听音，跳过'}}</button>
    </template>
    <Draw v-else-if="question.type==='draw'" ref="drawing" :skipped="selected==='skip'" @ready="selected=$event?'draw':null" @skip="selected='skip'" />
    <Spatial v-else-if="question.type==='spatial'" :question="question" :selected="selected" @answer="pick" />
   </article>
   <footer class="quiz-foot">
    <Guide :key="index" :multi="question.multi" :count="completed" :total="questionCount" :kind="question.type" :picked="selected?.length||0" :locked="locked" :sync="stepping?'已选择':pendingChoice?'待确认':syncStatus" /><div class="quiz-nav"><button class="prev-question" :disabled="index===1||busy" @click="previous">上一题</button><span class="auto-tip" v-if="automatic&&(!canAdvance||stepping)">{{stepping?'已选择，正在前往下一题':'选中答案后自动进入下一题'}}</span><button v-else class="primary" :disabled="!canAdvance" @click="advance">{{index===questionCount?'提交并查看报告':'下一题'}}</button></div></footer>
  </section>

  <Reveal v-else-if="page==='loading'&&ceremony&&report" :topic="quizId" :report="report" :scene="scene" :portrait="portrait" :fx="fx" @finish="finishReveal" />
  <section v-else-if="page==='loading'" class="loading loading-report">
   <div class="rays"></div>
   <div class="summon"><Spirit :topic="quizId" seal="true" /></div>
   <h1>{{quizId==='talent'?'正在织就你的天赋图谱':'正在生成你的探索报告'}}</h1><p :key="loadingStep" class="loading-caption" role="status">{{quizId==='talent'?loadingStages[loadingStep][1]:['整理本次作答','比较选择背后的偏好','组织分析与行动建议'][loadingStep]}}</p>
   <div class="loading-meter" role="progressbar" aria-label="报告生成进度" :aria-valuenow="loadingProgress"><i :style="{width:loadingProgress+'%'}"></i></div>
   <ol class="loading-stages"><li v-for="([title],i) in loadingStages" :key="title" :class="{current:i===loadingStep,passed:i<loadingStep}"><span aria-hidden="true">{{i<loadingStep?'✓':'✦'}}</span>{{quizId==='talent'?title:['汇总作答','分析偏好','生成报告'][i]}}</li></ol>
  </section>

  <section v-else-if="page==='report'&&report" class="report" :class="report.profile?'archetype-'+report.profile.image:'topic-report'">
   <aside v-if="adminReport" class="admin-report-banner"><a href="/admin/reports">返回报告管理</a><span>授权码 {{adminCode}}</span></aside>
   <header class="report-controls"><span>报告剩余 {{fmtTime(remaining)}}</span><button class="replay" @click="replay" :disabled="exporting">↻ 重播出卡</button><button class="text-button" @click="saveImage" :disabled="exporting">{{exporting?'生成中…':'保存长图'}}</button></header>
   <article class="report-export" :class="{'print-ready':exporting}" ref="exportTarget" v-reveal-sections>
    <section class="pull-card">
     <div class="card-window">
      <Panorama v-if="quizId==='city'||quizId==='history'" :topic="quizId" :title="report.title" />
      <Spirit v-else :topic="quizId" :variant="portrait" :scene="scene" />
     </div>
     <div class="result-inscription" :class="quizId==='talent'?'reveal-name':'topic-result'">
      <span>✦　{{quizId==='talent'?'你的天赋原型':currentProject.eyebrow}}　✦</span>
      <h1 v-if="quizId==='city'" class="ink-name"><img :src="'/art/ink-'+places.indexOf(report.title)+'.png'" :alt="report.title"></h1>
      <h1 v-else>{{report.profile?.name||report.title}}</h1>
      <p>{{report.profile?.symbol||report.subtitle}}</p>
     </div>
    </section>
    <template v-if="quizId==='talent'">
    <section class="report-cover">
     <div class="first-insights">
      <div class="top-scores"><div v-for="d in report.dims.slice(0,3)" :key="d.id"><span>{{d.label}}</span><strong>{{d.score}}<small>/20</small></strong></div></div>
      <blockquote>“{{report.profile.line}}”</blockquote>
      <svg class="radar" viewBox="0 0 300 239" role="img" aria-label="十维天赋雷达图">
       <polygon v-for="size in [0.25,0.5,0.75,1]" :key="size" :points="poly(size)" fill="none" stroke="#d7c6de"/>
       <g v-for="axis in axes" :key="axis.label">
        <line x1="150" y1="115" :x2="point(axis.angle,1)[0]" :y2="point(axis.angle,1)[1]" stroke="#d7c6de"/>
        <text :x="point(axis.angle,1.24)[0]" :y="point(axis.angle,1.22)[1]" text-anchor="middle" dominant-baseline="middle">{{axis.label}}</text>
       </g>
       <polygon :points="poly(null)" fill="#ac75c94d" stroke="#813fa0" stroke-width="2"/>
       <circle v-for="axis in axes" :key="axis.label" :cx="point(axis.angle,axis.score/20)[0]" :cy="point(axis.angle,axis.score/20)[1]" r="2.5" fill="#813fa0"/>
      </svg>
      <div class="grade-legend"><span v-for="(grade,i) in reading.grades" :key="grade.min"><i :class="grade.className"></i>{{grade.min}}–{{i?reading.grades[i-1].min-1:20}} {{grade.label}}</span></div>
     </div>
    </section>
    <div class="deep-report">
     <section class="report-card narrative">
      <h2>你的原型解读</h2>
      <h3>{{report.profile.name}}</h3>
      <p>本次得分靠前的是{{reading.first.label}}（{{reading.first.score}}/20）、{{reading.second.label}}（{{reading.second.score}}/20）与{{reading.third.label}}（{{reading.third.score}}/20）。{{reading.profile}}</p>
      <div class="detail-block"><h3>{{reading.first.label}} × {{reading.second.label}}</h3><p>先借助{{reading.first.label}}{{reading.first.strength}}，再借助{{reading.second.label}}{{reading.second.strength}}。试着把这两步放进同一个小项目，观察哪一步让你更愿意继续。</p></div>
      <div class="tags"><span v-for="tag in [...new Set(report.tags)]" :key="tag">{{tag}}</span></div>
     </section>
     <section class="report-card">
      <h2>十维天赋详解</h2>
      <article v-for="d in reading.dims" :key="d.id" class="dimension-detail">
       <div class="dimension-title"><strong>{{d.label}}</strong><span class="score-track"><i :style="{width:d.score/20*100+'%'}"></i></span><b>{{d.score}}/20</b><span class="grade" :class="d.grade.className">{{d.grade.label}}</span></div>
       <p>{{d.reading}}</p>
      </article>
     </section>
     <section class="report-card narrative">
      <h2>核心优势深度解读</h2>
      <h3>{{reading.first.label}} · {{reading.first.score}}/20</h3>
      <p>{{reading.first.reading}}</p>
      <div class="detail-block" v-if="reading.first.responses"><h3>你在题目里怎样作答</h3><ul class="evidence-list"><li v-for="item in reading.first.responses" :key="item.title"><span>{{item.scene}}</span><strong>{{item.label||scale[item.choice]}}</strong><small>{{item.title}}</small></li></ul></div>
      <div class="detail-block"><h3>可以发挥的场景</h3><div class="tags"><span v-for="scene in reading.first.scenes" :key="scene">{{scene}}</span></div></div>
      <div class="detail-block caution"><h3>容易卡住的地方</h3><p>可以留意自己是否会{{reading.first.risk}}。{{reading.first.move}}</p></div>
      <div class="detail-block"><h3>与另外两项优势协同</h3><p v-for="d in [reading.second,reading.third]" :key="d.id"><strong>{{reading.first.label}} × {{d.label}}</strong> · 把「{{reading.first.strength}}」和「{{d.strength}}」放在同一个任务里试试。</p></div>
      <div class="detail-block"><h3>本周可以做的一件事</h3><p>{{reading.first.practice}}。</p></div>
     </section>
     <section class="report-card narrative">
      <h2>成长空间</h2>
      <div class="detail-block" v-for="d in reading.bottom" :key="d.id"><h3>{{d.label}} · {{d.score}}/20</h3><p>{{d.reading}}</p><p><strong>动手试试</strong> · {{d.practice}}。</p></div>
     </section>
     <section class="report-card narrative">
      <h2>职业方向与试做</h2>
      <p>从你得分靠前的三个维度出发，先选一项小任务，体验这个工作方向的日常。</p>
      <div class="career-grid"><article class="detail-block" v-for="career in reading.careers" :key="career.name"><div class="career-title"><h3>{{career.name}}</h3><span class="grade clear">{{career.label}}</span></div><p>{{career.reason}}。</p><p><strong>试做</strong> · {{career.trial}}。</p></article></div>
      <h3 class="section-minor">选择前先体验的任务</h3>
      <p>这些任务对本次排名靠后的维度要求较高。可以先试做，再决定是否愿意长期投入。</p>
      <ul class="demand-list"><li v-for="task in reading.demands" :key="task.name"><span>{{task.name}}</span><span>{{task.label}}</span></li></ul>
     </section>
     <section class="report-card"><h2>你的感官手记</h2>
      <p>你偏好的氛围 · {{report.colors.join('、')}}</p>
      <p v-if="tasks.length">听辨与空间小挑战 · 本次答对 {{tasks.filter(t=>t.correct).length}} / {{tasks.length}} 项</p>
      <p v-if="Number.isInteger(report.drawing.category)">画板意象 · {{['风景或自然','人物或动物','建筑或机械','抽象图案','其他'][report.drawing.category]}}</p>
      <p v-if="report.memory">你会这样记录一条老街 · {{report.memory}}</p>
      <img v-if="report.drawing.image" class="report-drawing" :src="report.drawing.image" alt="你亲手完成的意象画作">
     </section>
     <section class="report-card narrative"><h2>行动清单</h2>
      <div class="detail-block action-phase" v-for="phase in reading.plan" :key="phase.label">
       <h3>{{phase.label}} <small>{{phase.time}}</small></h3>
       <ul class="action-items"><li v-for="action in phase.items" :key="action">{{action}}</li></ul>
      </div>
     </section>
    </div>
    </template>
    <TopicReport v-else :report="report" :project="currentProject" />
    <ReportNotice :created-at="createdAt" />
   </article>
   <footer class="report-footer">
    <button class="primary" @click="saveImage" :disabled="exporting">{{exporting?'正在生成长图':quizId==='talent'?'保存高清天赋长图':'保存报告长图'}}</button>
   </footer>
  </section>

  <section v-else-if="page==='expired'" class="loading"><h1>这份报告已过期</h1><p>网页报告自生成后保留 24 小时。</p><a v-if="adminReport" class="text-button" href="/admin/reports">返回报告管理</a><button v-else class="primary" @click="home()">返回首页</button></section>
  <section v-else-if="page==='admin-report-loading'" class="loading"><p role="status">正在读取报告…</p></section>
  <section v-else-if="page==='admin-report-error'" class="loading"><h1>暂时无法查看报告</h1><p role="alert">{{adminError}}</p><a class="text-button" href="/admin/reports">返回报告管理</a></section>
  <div v-if="modal" class="overlay" @click.self="modal=''">
   <form class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" @submit.prevent="activate(input,modal)">
    <button class="close" type="button" aria-label="关闭" @click="modal=''">×</button>
    <h2 id="sheet-title">{{modal==='report'?'查找我的报告':'输入授权码'}}</h2>
    <p>请输入订单发送的 8 位授权码。</p>
    <input ref="inputEl" class="code-input" aria-label="8 位授权码" :value="input" @input="updateLookupInput" :disabled="busy" maxlength="64" autocomplete="off" autocapitalize="characters" placeholder="8 位授权码">
    <p v-if="error" class="error" role="alert">{{error}}</p>
    <button class="primary" :disabled="busy||input.length!==8">{{busy?'正在验证…':'确认'}}</button>
   </form>
  </div>
  <div v-if="preview" class="image-overlay" role="dialog" aria-modal="true" aria-label="报告长图预览">
   <header><span>长按下方图片，保存到相册</span><button class="text-button" @click="preview=''">关闭</button></header>
   <img :src="preview" :alt="quizId==='talent'?'天赋报告高清长图':'测评报告高清长图'">
   <a class="primary download" :href="preview" :download="currentProject.shortTitle+'报告.png'">下载 PNG</a>
  </div>
  <div v-if="message" class="toast" role="status">{{message}}</div>
 </main>`
}).mount('#app');



