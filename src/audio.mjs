const AudioEngine=window.AudioContext||window.webkitAudioContext;
const pitches={ref:[60,64,62,67,65],A:[62,59,61,63,64],B:[56,58,60,59,57],C:[64,67,69,65,67],D:[63,67,65,70,68]};
let context, active, generation=0;
const buffers=new Map();
const patterns={
 ref:[0,.46,1.38,1.84,2.76,3.22],
 A:[0,.46,.92,1.84,2.30,3.22],
 B:[0,.46,1.38,1.84,2.76,3.22],
 C:[0,.92,1.38,2.30,2.76,3.22],
 D:[0,.46,1.38,2.30,2.76,3.22]
};

// A tuned frame drum and a felt mallet share the same small stereo room.
function room(buffer){
 const rate=buffer.sampleRate;
 const dry=buffer.getChannelData(0).slice();
 for(let side=0;side<2;side++){
  const channel=buffer.getChannelData(side);
  channel.set(dry);
  for(const [seconds,amount] of [[.029,.13],[.052,.085],[.081,.06],[.127,.035]]){
   const delay=Math.round((seconds+side*.008)*rate);
   for(let i=delay;i<dry.length;i++)channel[i]+=dry[i-delay]*amount;
  }
  for(let i=0;i<channel.length;i++)channel[i]=Math.tanh(1.18*channel[i]);
 }
 return buffer;
}
function makeBuffer(question,option){
 const drum=question===8;
 const rate=context.sampleRate;
 const starts=drum?patterns[option]:[0,.76,1.52,2.28,3.04];
 const buffer=context.createBuffer(2,Math.ceil((starts.at(-1)+1.22)*rate),rate);
 const data=buffer.getChannelData(0);
 let seed=1417;
 starts.forEach((start,index)=>{
  const fundamental=drum?164.81:440*2**((pitches[option][index]-69)/12);
  const offset=Math.round((start+.08)*rate);
  let membrane=0;
  for(let n=0;n<rate;n++){
   const t=n/rate;
   const phase=2*Math.PI*fundamental*t;
   const bend=drum?2.9*(1-Math.exp(-45*t)):0;
   const attack=(1-Math.exp(-t*680))*Math.min(1,(1-t)*20);
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   membrane=.68*membrane+.32*(seed/2147483648-1);
   const strike=membrane*Math.exp(-88*t)*(drum?.6:.16);
   const body=.57*Math.sin(phase+bend)*Math.exp(-(drum?10:4.8)*t);
   const harmonics=drum
    ?.29*Math.sin(phase*2.012+bend)*Math.exp(-16*t)+.16*Math.sin(phase*3.85)*Math.exp(-32*t)
    :.21*Math.sin(phase*2.003)*Math.exp(-7*t)+.12*Math.sin(phase*3.01)*Math.exp(-10*t)+.055*Math.sin(phase*5.04)*Math.exp(-18*t);
   data[offset+n]+=attack*(strike+body+harmonics);
  }
 });
 return room(buffer);
}
export function stop(){
 generation++;
 if(!active) return;
 const {source,gain}=active;
 active=null;
 gain.gain.cancelScheduledValues(context.currentTime);
 gain.gain.setTargetAtTime(0,context.currentTime,.018);
 try{source.stop(context.currentTime+.08);}catch{}
}
export async function play(question,option,onFinish,onLevels){
 stop();
 const request=generation;
 if(!AudioEngine) throw new Error('当前浏览器无法播放，请使用跳过选项');
 context ||= new AudioEngine();
 await context.resume();
 if(request!==generation)return false;
 const key=question+':'+option;
 if(!buffers.has(key)) buffers.set(key,makeBuffer(question,option));
 const source=context.createBufferSource();
 const gain=context.createGain();
 source.buffer=buffers.get(key);
 const analyser=context.createAnalyser();
 analyser.fftSize=512;
 analyser.smoothingTimeConstant=.64;
 source.connect(gain).connect(analyser).connect(context.destination);
 const bins=new Uint8Array(analyser.frequencyBinCount);
 function levels(){
  if(active?.source!==source)return;
  analyser.getByteFrequencyData(bins);
  onLevels?.(Array.from(bins.slice(0,17),value=>3+value/10));
  requestAnimationFrame(levels);
 }
 active={source,gain};
 levels();
 source.onended=()=>{source.disconnect();gain.disconnect();analyser.disconnect();if(active?.source===source){active=null;onFinish();}};
 source.start();
 return true;
}


const cues={
 pick:[659.26,987.77],
 next:[440,659.26],
 gather:[146.83,220,293.66,440,587.33,880,1174.66,1318.51],
 reveal:[146.83,293.66,440,587.33,739.99,880,1174.66,1760]
};
function note(frequency,start,duration,volume,pan){
 const voice=context.createOscillator();
 const level=context.createGain();
 const stereo=context.createStereoPanner();
 stereo.pan.value=pan;
 voice.frequency.value=frequency;
 level.gain.setValueAtTime(0,start);
 level.gain.linearRampToValueAtTime(volume,start+.012);
 level.gain.exponentialRampToValueAtTime(.0001,start+duration);
 voice.connect(level).connect(stereo).connect(context.destination);
 voice.start(start);
 voice.stop(start+duration);
}
export async function chime(kind){
 if(!AudioEngine||active)return;
 try{
  context ||= new AudioEngine();
  await context.resume();
  const long=kind==='reveal'||kind==='gather';
  const spacing=kind==='gather'?.18:.052;
  const start=context.currentTime+(kind==='reveal'?.24:0);
  cues[kind].forEach((frequency,i)=>{
   const time=start+i*spacing;
   const duration=long?1.65:.28;
   const volume=long?.081:.034;
   const pan=i%2?.28:-.28;
   note(frequency,time,duration,volume,pan);
   note(frequency*2.005,time,duration*.52,volume*.24,-pan);
   if(long)note(frequency*1.002,time+.09,duration,volume*.29,-pan);
  });
 }catch{ /* Interface audio may be blocked until a gesture. */ }
}
