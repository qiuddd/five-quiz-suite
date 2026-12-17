export const ReportNotice={
 props:['createdAt'],
 setup(){
  const formatter=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  return {formatter};
 },
 template:`
 <footer class="report-notice">
  <h2>阅读提示</h2>
  <p>这份报告帮助你看见更自然、更容易发挥的优势方向。结果用于自我探索，不代表能力上限，也不作为智力测验、心理诊断或职业录取依据。</p>
  <p class="report-time">时间戳：<time :datetime="new Date(createdAt).toISOString()">{{formatter.format(createdAt)}}（北京时间）</time></p>
 </footer>`
};

export const TopicReport={
 props:['report','project'],
 template:`
 <ul class="topic-highlights" v-if="report.highlights?.length"><li v-for="(tag,i) in report.highlights" :key="i">{{tag}}</li></ul>
 <div class="metric-list" v-if="report.metrics?.length">
  <h2>{{project.id==='city'?'城市偏好匹配度':project.id==='history'?'作答中的相似线索':'优先考虑的相处方式'}}</h2>
  <div v-for="metric in report.metrics" :key="metric.label"><span>{{metric.label}}</span><div><i :style="{width:metric.value/metric.max*100+'%'}"></i></div><b>{{metric.value}}{{metric.unit}}</b></div>
 </div>
 <div class="topic-analysis">
  <section v-for="(section,i) in report.sections" :key="i" class="topic-report-section">
   <h2>{{section.title}}</h2>
   <p v-if="section.intro" class="topic-intro">{{section.intro}}</p>
   <article v-for="(entry,j) in section.entries" :key="j">
    <h3>{{entry.title}}</h3><p>{{entry.text}}</p>
    <p v-if="entry.detail" class="topic-detail">{{entry.detail}}</p>
   </article>
  </section>
  <section v-if="report.sources?.length" class="topic-report-section topic-sources">
   <h2>资料参考</h2>
   <ul><li v-for="source in report.sources" :key="source.url">{{source.title}}</li></ul>
  </section>
 </div>`
};
