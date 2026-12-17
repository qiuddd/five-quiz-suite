import D from './love-data.mjs';
const {QUESTIONS,DIMENSIONS,TYPE_ORDER,TYPES}=D;
  var BASE_SCORE = 0.3;

  function computeResult(state) {
    var scores = {};
    var i, k;
    for (i = 0; i < TYPE_ORDER.length; i++) scores[TYPE_ORDER[i]] = BASE_SCORE;

    for (i = 0; i < state.answers.length; i++) {
      var qi = state.answers[i];
      if (qi === null || qi === undefined) continue;
      var opts = QUESTIONS[i].o;
      var picks = Array.isArray(qi) ? qi : [qi];
      for (var a = 0; a < picks.length; a++) {
        if (!opts[picks[a]]) continue;
        var pts = opts[picks[a]].p;
        for (k in pts) {
          if (scores[k] !== undefined) scores[k] += pts[k];
        }
      }
    }

    /* 占比：总分归一到 100 */
    var total = 0;
    for (i = 0; i < TYPE_ORDER.length; i++) total += scores[TYPE_ORDER[i]];
    var pct = {};
    var sumRounded = 0;
    var rawList = [];
    for (i = 0; i < TYPE_ORDER.length; i++) {
      k = TYPE_ORDER[i];
      var raw = scores[k] / total * 100;
      rawList.push({ key: k, raw: raw });
    }
    rawList.sort(function (a, b) { return b.raw - a.raw; });
    // Round to whole percentages with a 1% floor. Allocate residuals without inverting rank.
    for(const {key,raw} of rawList){
      pct[key]=Math.max(1,Math.floor(raw));
      sumRounded+=pct[key];
    }
    while(sumRounded!==100){
      const delta=Math.sign(100-sumRounded);
      const eligible=rawList.filter(({key},j)=>{
        if(delta===1)return j===0||pct[key]<pct[rawList[j-1].key];
        return pct[key]>1&&(j===rawList.length-1||pct[key]>pct[rawList[j+1].key]);
      });
      const residual=({raw,key})=>delta*(raw-pct[key]);
      const best=eligible.sort((a,b)=>residual(b)-residual(a))[0];
      pct[best.key]+=delta;
      sumRounded+=delta;
    }

    /* 排序结果 */
    var order = [];
    for (i = 0; i < rawList.length; i++) order.push(rawList[i].key);

    /* 四维指数 */
    var dims = [];
    for (i = 0; i < DIMENSIONS.length; i++) {
      var d = DIMENSIONS[i];
      var wsum = 0, acc = 0;
      for (k in d.w) wsum += d.w[k];
      for (k in d.w) acc += d.w[k] * (pct[k] || 0);
      /* 加权平均占比 / 均匀分布基准(100/12) * 50 → 均匀≈50，越集中越高 */
      var val = Math.round(acc / wsum * 6);
      if (val < 8) val = 8;
      if (val > 96) val = 96;
      dims.push({ name: d.name, en: d.en, icon: d.icon, pct: val });
    }

    return {
      gender: state.gender,
      pct: pct,
      order: order,
      primary: order[0],
      aux1: order[1],
      aux2: order[2],
      dims: dims,
      date: Date.now()
    };
  }


export const love={
 id:'love',
 questions:QUESTIONS.map((q,i)=>({id:i+1,type:'preference',kind:q.kind,title:q.t,options:q.o.map(o=>o.s),multi:q.multi})),
 buildReport(answers,questions,gender='f'){
  const result=computeResult({answers:QUESTIONS.map((_,i)=>answers[i+1]),gender});
  const t=TYPES[result.primary];
  return {...result,title:gender==='m'&&t.alt?t.alt:t.name};
 }
};
export function loveQuestions(questions){
 return questions.map(({id,title,options,multi})=>{
  const q=QUESTIONS[id-1];
  return {...q,t:title,multi,o:q.o.map(({p,...opt},i)=>({...opt,s:options[i]}))};
 });
}
