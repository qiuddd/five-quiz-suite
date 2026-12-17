import {ref,computed,onBeforeUnmount,onMounted,watch} from 'vue';
import {Spirit} from './spirit.mjs';
import {chime} from './audio.mjs';

export const places=['杭州','青岛','重庆','上海','北京','深圳','广州','成都','昆明','西安'];
const scholars=['司马迁','班昭','李清照','苏轼','徐霞客','沈括','宋应星','王安石'];
export function artwork(topic,title){
 const names=topic==='city'?places:scholars;
 const index=names.indexOf(title);
 return '/art/'+topic+'-folio-'+Math.max(0,index)+'.webp';
}
const labels={talent:'天赋原型',history:'与你相似的古人',city:'你的心动城市',dating:'你的相处定位'};

// The source options remain in scoring order. City 23 presents the same places in a different order.
const galleries={
 'talent/19':['mood'], 'talent/43':['light'],
 'city/2':['city'], 'city/23':['city',[2,0,1,3]],
 'history/14':['history'], 'dating/17':['dating']
};
const tones={
 city:[['#24607d','#56c5ce','#ffebe1'],['#884234','#e48a55','#ffe7a4'],['#253365','#7897cb','#ffe7ac'],['#275e54','#8dbf69','#fff8c6']],
 dating:[['#9e4661','#f49a9e','#ffe6d1'],['#417d98','#acd4e6','#fff1d0'],['#396448','#99c186','#fae3ac'],['#603c77','#bb95df','#fee2af']],
 history:[['#365e61','#90c5b1','#fad8a2'],['#a45c37','#e6ac67','#ffdfb3'],['#343751','#6b7f98','#edbf60'],['#3a5c47','#abbb80','#ffebc1']]
};
export function galleryFor(topic,question){
 const spec=galleries[topic+'/'+question?.id];
 if(!spec)return null;
 const [set,order]=spec;
 return question.options.map((option,i)=>{
  const id=order?.[i]??i;
  const [label,...colors]=Array.isArray(option)?option:[option,...tones[set][id]];
  return {label,colors,src:'/art/gallery-'+set+'-'+id+'.webp'};
 });
}

export const ArtChoices={
 props:['items','value','compact'],emits:['pick'],
 template:`
 <div class="art-choices" :class="{'art-moods':compact}" role="group" aria-label="选择一张画面">
  <button v-for="({src,label,colors},i) in items" :key="src" type="button"
    class="art-choice" :class="[{chosen:value===i},compact?'palette':'scale-option']"
    :style="{'--hue':colors[1],'--depth':colors[0],'--step':i}" :aria-pressed="value===i" @click="$emit('pick',i)">
   <img :src="src" alt="" draggable="false">
   <span class="art-index" aria-hidden="true">{{value===i?'✓':'ABCD'[i]}}</span>
   <span class="art-legend"><span>{{label}}</span>
    <span class="art-hues" aria-hidden="true"><i v-for="color in colors" :key="color" :style="{background:color}"></i></span>
   </span>
  </button>
 </div>`
};

export const Panorama={
 props:['topic','title','active'],
 setup(props){
  const position=ref(0);
  const list=computed(()=>props.title?[props.title]:props.topic==='city'?['杭州','重庆','青岛']:['李清照','徐霞客','司马迁']);
  const loaded=ref(1);
  watch(()=>props.active,(active,_,cleanup)=>{
   if(!active||props.title)return;
   const preload=setTimeout(()=>loaded.value=list.value.length,900);
   const clock=setInterval(()=>position.value=(position.value+1)%list.value.length,1800);
   cleanup(()=>{clearTimeout(preload);clearInterval(clock);});
  },{immediate:true});
  return {list,loaded,position,artwork,places};
 },
 template:`
 <div class="panorama" :class="{'is-result':title}">
   <div v-for="(name,i) in list.slice(0,loaded)" :key="name" class="view-layer" :aria-hidden="position!==i">
    <img class="vista" :src="artwork(topic,name)" :alt="name" draggable="false">
    <div v-if="!title" class="ink-caption">
     <img v-if="topic==='city'" :src="'/art/ink-'+places.indexOf(name)+'.png'" :alt="name">
     <span v-else>{{name}}</span>
    </div>
   </div>
  <div class="drifting-mist"></div>
  <div class="drifting-mist far"></div>
  <i v-for="n in 14" :key="n" :style="{'--n':n,left:(n*37%96)+'%'}"></i>
 </div>`
};

export const Guide={
 props:['count','total','kind','picked','sync','locked','multi'],
 setup(props){
  const tap=ref(0);
  const left=computed(()=>props.total-props.count);
  const message=computed(()=>{
   if(props.locked)return '这题已记录，继续往前走吧。';
   if(props.kind==='bubble'){
    const {min,max}=props.multi;
    if(props.picked<min)return '再选 '+(min-props.picked)+' 项就可以继续啦。';
    return props.picked<max?'可以继续，也可以再选 '+(max-props.picked)+' 项。':'选好啦，点下一题继续。';
   }
   if(props.kind==='draw')return props.picked?'准备好就继续吧！':'试试放大画板，随心画几笔。';
   if(props.kind==='audio')return '点波形试听，选中答案后自动继续。';
   if(left.value<=1)return '最后一步，你的卡片就要出现啦！';
   if(left.value<=4)return '快到终点啦，再坚持一下！';
   if(props.count===0)return '我陪你一起，跟着第一感觉选。';
   if(props.count===Math.floor(props.total/2))return '走过一半啦，给你一颗星！';
   return ['慢慢来，按自己的节奏就好。','这一站也顺利到达啦！','每个选择都在点亮你的星图。','做得好，下一颗星在等你。','跟着直觉，继续向前吧！'][(props.count+tap.value)%5];
  });
  return {tap,left,message};
 },
 template:`
 <div class="guide">
  <button class="sprite-button" aria-label="和星星精灵打招呼" @click="tap++">
   <span class="sprite-body" :key="tap"><span class="wing left"></span><span class="wing right"></span><i></i><b></b><em></em></span>
  </button>
  <div class="guide-note" :key="count+'-'+tap" aria-live="polite">
   <strong>{{tap%2 && kind!=='bubble'?'收到你的击掌，继续加油！':message}}</strong>
   <small>已完成 {{count}} 题 · 还剩 {{left}} 题</small>
  </div>
  <small class="sync">{{sync}}</small>
 </div>`
};

export const Reveal={
 components:{Spirit,Panorama},props:['topic','report','scene','portrait','fx'],emits:['finish'],
 setup(props,{emit}){
  const title=props.report.profile?.name||props.report.title;
  const stage=ref('back');
  let turn,finish;
  function open(){
   if(stage.value!=='back')return;
   clearTimeout(turn);
   stage.value='opened';
   if(props.fx)chime('reveal');
   finish=setTimeout(()=>emit('finish'),3200);
  }
  onMounted(()=>{turn=setTimeout(open,1900);});
  onBeforeUnmount(()=>{clearTimeout(turn);clearTimeout(finish);});
  return {stage,title,labels,places,open};
 },
 template:`
 <section class="ceremony" :class="stage==='back'?'sealed':'opened'" role="dialog" aria-modal="true" aria-label="揭晓测评卡片">
  <div class="rays"></div><div class="shock"></div>
  <div class="trails" aria-hidden="true"><i v-for="n in 38" :key="n" :style="{'--n':n}"></i></div>
  <p class="reveal-heading">{{stage==='back'?'你的专属卡片已生成':labels[topic]}}</p>
  <button class="card-button" :aria-label="stage==='back'?'翻开卡片':'查看完整报告'" @click="stage==='back'?open():$emit('finish')">
   <span class="turntable">
    <span class="card-reverse" aria-hidden="true">
     <svg class="card-engraving" viewBox="-150 -220 300 440" fill="none" stroke="currentColor" stroke-width=".85">
      <g v-for="d in [0,180]" :key="d" :transform="'rotate('+d+')'">
       <path d="M-130 -125V-170Q-109 -173 -105 -199H-25L0 -181L25 -199H105Q109 -173 130 -170V-125M-119 -142Q-42 -135 0 -85Q42 -135 119 -142M-94 -181Q-36 -176 0 -125Q36 -176 94 -181"/>
       <path d="M0 -173Q3 -154 13 -154Q3 -154 0 -135Q-3 -154 -13 -154Q-3 -154 0 -173" fill="currentColor"/>
       <circle cx="-119" cy="-188" r="4"/><circle cx="119" cy="-188" r="4"/>
      </g>
      <circle r="113" stroke-dasharray="1 5"/>
      <circle r="105"/>
      <path v-for="n in 12" :key="n" :transform="'rotate('+30*n+')'" d="M0 -114L4 -105L0 -96L-4 -105Z" fill="currentColor"/>
     </svg>
     <span class="emblem">✧</span>
    </span>
    <span class="card-face">
     <Panorama v-if="topic==='city'||topic==='history'" :topic="topic" :title="title" />
     <Spirit v-else :topic="topic" :scene="scene" :variant="portrait" />
     <span class="prize">
      <img v-if="topic==='city'" :src="'/art/ink-'+places.indexOf(title)+'.png'" :alt="title">
      <strong v-else>{{title}}</strong>
      <small>{{report.profile?.symbol||report.subtitle}}</small>
     </span>
    </span>
   </span>
  </button>
  <button class="open-now" @click="stage==='back'?open():$emit('finish')">{{stage==='back'?'轻触翻开':'查看完整报告　›'}}</button>
 </section>`
};
