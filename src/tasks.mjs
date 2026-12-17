import {onBeforeUnmount, ref} from 'vue/dist/vue.esm-bundler.js';

export const Draw={
 props:['skipped'],emits:['ready','skip'],
 setup(_, {emit,expose}){
  const canvas=ref(null),color=ref('#603576');
  const colors=['#603576','#e78851','#222229'];
  const ink=[];
  const width=ref(3.7),expanded=ref(false),strokes=ref(0);
  function undo(){
   current=null;
   ink.pop();
   strokes.value=ink.length;
   render();
   emit('ready',ink.length>0);
  }
  function capture(){
   if(!ink.length)return {category:null,image:''};
   const result=document.createElement('canvas');
   let size=canvas.value.width;
   let image;
   do{
    result.width=result.height=size;
    result.getContext('2d').drawImage(canvas.value,0,0,size,size);
    image=result.toDataURL('image/png');
    size=Math.floor(size*.76);
   }while(image.length>=300000);
   return {category:null,image};
  }
  let current=null;
  function render(){
   const el=canvas.value;
   if(!el)return;
   const c=el.getContext('2d');
   c.clearRect(0,0,el.width,el.height);
   c.setTransform(el.width/280,0,0,el.height/280,0,0);
   c.lineCap='round';c.lineJoin='round';
   for(const stroke of ink){
    c.strokeStyle=stroke.color;c.fillStyle=stroke.color;c.lineWidth=stroke.width;c.beginPath();
    const [first,...points]=stroke.points;
    if(!points.length){c.arc(first[0],first[1],stroke.width/2,0,Math.PI*2);c.fill();continue;}
    c.moveTo(...first);for(const p of points)c.lineTo(...p);c.stroke();
   }
   c.setTransform(1,0,0,1,0,0);
  }
  function attach(el){
   canvas.value=el;
   if(el&&!el.dataset.ready){const size=840;el.width=size;el.height=size;el.dataset.ready='true';render();}
  }
  function point(e){const r=canvas.value.getBoundingClientRect();return [(e.clientX-r.left)*280/r.width,(e.clientY-r.top)*280/r.height];}
  function start(e){
   if(current||e.button!==0)return;
   current={id:e.pointerId,color:color.value,width:width.value,points:[point(e)]};ink.push(current);strokes.value=ink.length;
   e.currentTarget.setPointerCapture(e.pointerId);render();emit('ready',true);
  }
  function move(e){if(current?.id!==e.pointerId)return;current.points.push(point(e));render();}
  function release(e){if(current?.id===e.pointerId)current=null;}
  function clear(){current=null;ink.length=0;strokes.value=0;render();emit('ready',false);}
  expose({capture});
  onBeforeUnmount(()=>{if(canvas.value){canvas.value.width=1;canvas.value.height=1;}});
  return {undo,expanded,width,strokes,attach,start,move,release,clear,colors,color,skip:()=>{clear();emit('skip');}};
 },
 template:`
  <div class="studio" :class="{expanded}" @keydown.esc="expanded=false">
   <div class="studio-bar"><span>{{strokes?'自由画板':'在这里画下第一笔'}}</span><button class="text-button" @click="expanded=!expanded">{{expanded?'完成绘画':'放大画板'}}</button></div>
   <canvas :ref="attach" class="drawing" aria-label="自由绘画画板" @pointerdown="start" @pointermove="move" @pointerup="release" @pointercancel="release"></canvas>
   <div class="pens">
    <button v-for="(swatch,i) in colors" :key="swatch" class="swatch" :style="{background:swatch}" :aria-label="['紫色','橙色','黑色'][i]" :aria-pressed="color===swatch" @click="color=swatch"></button>
    <button class="text-button pen-width" @click="width=width===3.7?8:3.7">笔触 · {{width===3.7?'细':'粗'}}</button>
    <button class="text-button" :disabled="!strokes" @click="undo">撤销</button>
    <button class="text-button clear" @click="clear">清空</button>
   </div>
  </div>
   <button class="text-button optional-task" :aria-pressed="skipped" @click="skip">{{skipped?'已选择跳过绘画':'跳过绘画'}}</button>`
};

const rotateRight=grid=>grid.map((row,y)=>row.map((_,x)=>grid[2-x][y]));

export const Spatial={
 props:['question','selected'],emits:['answer'],
 setup(props,{emit}){
  const source=props.question.id===13?[[0,1,0],[1,1,1],[2,0,0]]:[[1,2,0],[1,1,0],[0,0,1]];
  const mirror=source.map(row=>row.slice().reverse());
  const turn=rotateRight(source);
  const options=props.question.id===13?[mirror,rotateRight(turn),turn,source]:[mirror,source.slice().reverse(),turn,source];
  function describe(grid){
   const names=['空格','紫色','金色星星'];
   return grid.map(row=>row.map(cell=>names[cell]).join('、')).join('；');
  }
  function choose(option){emit('answer',option);}
  return {source,options,describe,choose};
 },
 template:`
 <div class="spatial-source">
  <span>原图</span>
  <div class="shape-grid" role="img" :aria-label="describe(source)">
   <i v-for="(cell,i) in source.flat()" :key="i" :class="'shape-'+cell" aria-hidden="true">{{cell===2?'✦':''}}</i>
  </div>
 </div>
 <div class="spatial-options">
  <button class="option spatial-option" v-for="(grid,i) in options" :key="i" :class="{chosen:selected==='ABCD'[i]}" :aria-label="'ABCD'[i]+'，'+describe(grid)" :aria-pressed="selected==='ABCD'[i]" @click="choose('ABCD'[i])">
   <span class="answer-letter">{{'ABCD'[i]}}</span>
   <span class="shape-grid" aria-hidden="true"><i v-for="(cell,j) in grid.flat()" :key="j" :class="'shape-'+cell">{{cell===2?'✦':''}}</i></span>
   <span class="answer-mark" aria-hidden="true"></span>
  </button>
 </div>`
};
