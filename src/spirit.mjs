import {onMounted,onBeforeUnmount,ref} from 'vue';

const pigments={talent:'#bb95ff',dating:'#ff93b5',history:'#ff9959',city:'#66e5eb'};
const tau=Math.PI*2;
const cache=new Map();
function texture(path){
 if(!cache.has(path)){
  const img=new Image();
  img.fetchPriority='high';
  img.src='/art/'+path+'.webp';
  cache.set(path,img.decode().then(()=>img));
 }
 return cache.get(path);
}

function star(ctx,x,y,r){
 ctx.beginPath();
 for(let n=0;n<8;n++){
  const length=n%2?r*.24:r;
  ctx.lineTo(x+Math.cos(n*tau/8)*length,y+Math.sin(n*tau/8)*length);
 }
 ctx.closePath();
 ctx.fill();
}

function dial(ctx,time,tint){
 ctx.save();
 ctx.translate(320,320);
 ctx.rotate(time*.13);
 ctx.strokeStyle='#ffdfaaac';
 ctx.fillStyle='#fff2cd';
 for(const radius of [245,259,286]){
  ctx.beginPath();
  ctx.arc(0,0,radius,0,tau);
  ctx.stroke();
 }
 for(let n=0;n<96;n++){
  ctx.rotate(tau/96);
  ctx.fillRect(-1,260,2,n%4?5:17);
  if(n%8===0)star(ctx,0,286,10);
 }
 ctx.rotate(-time*.38);
 ctx.shadowColor=tint;
 ctx.shadowBlur=17;
 ctx.lineWidth=3;
 for(let n=0;n<3;n++){
  ctx.rotate(tau/3);
  ctx.beginPath();
  ctx.arc(0,0,294,-1,0);
  ctx.stroke();
  star(ctx,294,0,17);
 }
 ctx.restore();
}

// Each strip follows the preceding one with a delay. The root stays pinned.
function flutter(ctx,img,x,y,size,time,amplitude){
 const bands=72;
 for(let k=0;k<bands;k++){
  const fraction=k/bands;
  const wind=amplitude*fraction*Math.sin(time*1.9-4*fraction);
  const top=Math.round(size*fraction);
  const bottom=Math.round(size*(k+1)/bands);
  ctx.drawImage(img,0,img.height*fraction,img.width,img.height/bands,x+wind,y+top,size,bottom-top);
 }
}

export const Spirit={
 props:['topic','variant','scene','seal'],
 setup(props){
  const surface=ref(null);
  let frame,observer,visible=false,disposed=false,last=-100,aim=0,offset=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function follow(event){
   const box=surface.value.getBoundingClientRect();
   aim=((event.clientX-box.left)/box.width-.5)*24;
  }
  onMounted(async()=>{
   const ctx=surface.value.getContext('2d');
   const tint=pigments[props.topic];
   const male=props.variant==='partner';
   const files=props.seal?[]:[props.topic+'-'+(male?'partner':'lead'),male?null:props.topic+'-hair',props.topic+'-silk'];
   if(props.scene)files.push(props.scene);
   const canvas=surface.value;
   const loading=Promise.all(files.map(file=>file?texture(file):null));
   canvas.ready=loading;
   const [body,hair,silk,scene]=await loading;
   if(disposed)return;
   function paint(now){
    if(!visible||disposed)return;
    if(!reduced.matches)frame=requestAnimationFrame(paint);
    if(now-last<32)return;
    last=now;
    const t=reduced.matches?0:now/1000;
    offset+=(aim-offset)*.09;
    ctx.clearRect(0,0,640,640);
    ctx.save();
    if(scene){
     ctx.globalAlpha=.64;
     ctx.drawImage(scene,-12-offset,0,664,640);
     ctx.globalAlpha=1;
    }
    const aura=ctx.createRadialGradient(320,300,36,320,300,328);
    aura.addColorStop(0,tint);
    aura.addColorStop(.57,tint+'69');
    aura.addColorStop(1,tint+'00');
    ctx.fillStyle=aura;
    ctx.fillRect(0,0,640,640);
    dial(ctx,props.seal?t*5:t*2.35,tint);
    if(props.seal){
     ctx.fillStyle='#fff6dc';
     star(ctx,320,320,72+Math.sin(t*4)*15);
    }else{
     const breath=Math.sin(t*1.85);
     ctx.save();
     ctx.translate(offset+7*Math.sin(t*1.5),breath*9);
     if(!male)flutter(ctx,hair,-16,87,681,t*1.24,64);
     ctx.translate(320,600);
     ctx.rotate(.024*Math.sin(t*1.2));
     ctx.drawImage(body,-279,-548-4*breath,558,558+4*breath);
     ctx.restore();
     ctx.save();
     ctx.translate(334+offset*1.6,666);
     ctx.globalAlpha=.79;
     ctx.rotate(1.18+.16*Math.sin(t*1.55));
     flutter(ctx,silk,-358,-369,755,t+1,67);
     ctx.restore();
    }
    ctx.globalCompositeOperation='lighter';
    for(let n=1;n<=62;n++){
     const angle=n*2.4+t*.35;
     const distance=props.seal?320-(n*83+t*130)%320:155+n*43%170;
     const x=320+Math.cos(angle)*distance;
     const y=320+Math.sin(angle)*distance;
     ctx.globalAlpha=.55+.43*Math.sin(n+t*2);
     ctx.fillStyle=n%3?tint:'#ffe9af';
     if(n%7===0){
      const glow=ctx.createRadialGradient(x,y,0,x,y,24);
      glow.addColorStop(0,'#fff2cd');
      glow.addColorStop(.24,tint+'9a');
      glow.addColorStop(1,tint+'00');
      ctx.fillStyle=glow;
      ctx.fillRect(x-24,y-24,48,48);
      ctx.fillStyle='#fff9df';
     }
     star(ctx,x,y,n%7?2+n%3:11+6*Math.sin(n+t*4));
    }
    ctx.restore();
    if(scene){
     const fade=ctx.createLinearGradient(0,500,0,640);
     fade.addColorStop(0,'#000f');
     fade.addColorStop(1,'#0000');
     ctx.globalCompositeOperation='destination-in';
     ctx.fillStyle=fade;
     ctx.fillRect(0,0,640,640);
     ctx.globalCompositeOperation='source-over';
    }
   }
   visible=true;
   paint(performance.now());
   observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    cancelAnimationFrame(frame);
    if(visible&&!reduced.matches)frame=requestAnimationFrame(paint);
   });
   observer.observe(surface.value);
  });
  onBeforeUnmount(()=>{disposed=true;observer?.disconnect();cancelAnimationFrame(frame);});
  return {surface,follow,reset:()=>{aim=0;}};
 },
 template:'<canvas class="spirit" width="640" height="640" ref="surface" aria-hidden="true" @pointermove="follow" @pointerleave="reset"></canvas>'
};

export const SkyMap={
 props:['labels','src'],
 setup({labels}){
  const points=labels.map(([label],i)=>{
   const angle=i*tau/labels.length;
   const radius=labels.length===10?40:38;
   return {label,x:labels[i][1],y:labels[i][2]-6,left:50+radius*Math.sin(angle)+'%',top:50-radius*Math.cos(angle)+'%'};
  });
  return {points,marks:['✧','◇','◈','☾','◎','✦','♫','❧','✺','✵']};
 },
 template:`
 <div class="orrery">
  <img :src="src" alt="" draggable="false">
  <div class="orbit-line"></div>
  <div v-for="(point,i) in points" :key="point.label" class="satellite" :style="{left:point.left,top:point.top,'--order':i}">
    <i v-if="labels.length===10" class="gem" aria-hidden="true" :style="{backgroundImage:'url('+src+')',backgroundPosition:((point.x-6)/88*100)+'% '+((point.y-6)/88*100)+'%'}"></i>
    <i v-else aria-hidden="true">{{marks[i]}}</i><b>{{point.label}}</b>
  </div>
 </div>`
};
