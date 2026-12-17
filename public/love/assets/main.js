/* 《十二系情感人设测试》主逻辑 — 十二系情感人设 · ES2017 经典脚本 */
(function () {
  'use strict';

  var D = window.LOVE_DATA;
  var TYPES = D.TYPES;
  var TYPE_ORDER = D.TYPE_ORDER;
  var QUESTIONS=[], TOTAL=45;
  var KIND_LABEL = {
    scene: '场景题', quick: '快问快答', level: '程度题',
    exclude: '排除题', imagine: '想象题', instinct: '直觉二选一',
    image: '图片情境', gallery: '看图选一选', audio: '听音联想',
    color: '色彩氛围', word: '词语联想', multi: '多选 · 选 2-3 项'
  };

  var state = {
    gender: 'f',        /* f=女生 m=男生 */
    idx: 0,
    answers: new Array(TOTAL).fill(null),
    result: null,
    saving: false
  };

  /* ===== 工具 ===== */
  function $(id) { return document.getElementById(id); }

  // The same local SVG is used by the report and its downloadable poster.
  var ILLUS = {};
  function ensureIllus(){
    var key=state.result.primary;
    if(!ILLUS[key]){
      var img=new Image();
      img.src=TYPES[key].illus;
      ILLUS[key]=img;
    }
    return ILLUS[key].decode().catch(function(){});
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /* 性别相关的显示名：郁娇系（男称「阴郁系」） */
  function tName(t) {
    return (state.gender === 'm' && t.alt) ? t.alt : t.name;
  }

  function vibrate(){if(navigator.vibrate)navigator.vibrate(10);}
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function hexRgba(hex, a) {
    var h = hex.replace('#', '');
    var r = parseInt(h.substring(0, 2), 16);
    var g = parseInt(h.substring(2, 4), 16);
    var b = parseInt(h.substring(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function show(viewId) {
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) views[i].classList.remove('active');
    $(viewId).classList.add('active');
    window.scrollTo(0, 0);
  }

  function renderTypeGrid() {
    var grid = $('typeGrid');
    grid.textContent = '';
    for (var i = 0; i < TYPE_ORDER.length; i++) {
      var t = TYPES[TYPE_ORDER[i]];
      var chip = el('div', 'type-chip');
      var inner = el('div', 'type-chip-in');
      var dot = el('span', 'dot');
      dot.style.background = t.theme[0];
      inner.appendChild(dot);
      inner.appendChild(el('div', 'e', t.emoji));
      inner.appendChild(el('div', 'n', tName(t)));
      inner.appendChild(el('div', 's', t.slogan));
      chip.appendChild(inner);
      grid.appendChild(chip);
    }
  }

  function renderGenderSeg() {
    $('genderF').classList.toggle('on', state.gender === 'f');
    $('genderM').classList.toggle('on', state.gender === 'm');
  }

  /* ===== 题面媒体：图片 / 音效 / 词卡 ===== */
  function svgEl(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var key in attrs) if (Object.prototype.hasOwnProperty.call(attrs, key)) n.setAttribute(key, attrs[key]);
    return n;
  }

  /* 波形：纯 SVG 绘制，不依赖音频是否可播放 */
  function buildWave(bars) {
    var wrap = el('div', 'q-wave');
    var svg = svgEl('svg', { viewBox: '0 0 240 100', width: '240', height: '76' });
    for (var i = 0; i < bars.length; i++) {
      var h = Math.max(8, Math.min(94, bars[i]));
      svg.appendChild(svgEl('rect', {
        x: 12 + i * 23, y: (100 - h) / 2, width: 11, height: h, rx: 5.5,
        fill: '#bd7b8e', opacity: 0.72
      }));
    }
    wrap.appendChild(svg);
    return wrap;
  }

  /* Web Audio 实时合成：纯数学波形，不加载任何音频文件，无采样素材 */
  var audioCtx = null;
  function stopAudio() {
    if (!audioCtx) return;
    try { audioCtx.close(); } catch (e) { /* 静默降级 */ }
    audioCtx = null;
  }
  function playTone(notes, btn) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !notes || !notes.length) return;
    stopAudio();
    try {
      audioCtx = new AC();
      var ctx = audioCtx;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') ctx.resume();
      var t0 = ctx.currentTime + 0.06;
      for (var i = 0; i < notes.length; i++) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i].f, t0);
        var dur = notes[i].d || 0.28;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.13, t0 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
        t0 += dur + 0.07;
      }
      btn.textContent = '♪ 正在播放';
      setTimeout(function () {
        if (btn && btn.textContent === '♪ 正在播放') btn.textContent = '▶ 再听一次';
      }, 1500);
    } catch (e) {
      stopAudio();
      btn.textContent = '▶ 听一听';
      toast('当前环境暂不支持播放，看波形凭感觉选就好');
    }
  }

  /* 题面媒体构建 */
  function buildMedia(q) {
    var m = q.m;
    if (!m) return null;
    var box = el('div', 'q-media');
    if (m.t === 'image') {
      var frame = el('div', 'q-image');
      var im = document.createElement('img');
      im.src = m.src; im.alt = '';
      frame.appendChild(im);
      box.appendChild(frame);
      box.appendChild(el('div', 'q-media-cap', m.cap));
      return box;
    }
    if (m.t === 'word') {
      var wcard = el('div', 'q-word');
      wcard.appendChild(el('div', 'q-word-hint', m.hint));
      wcard.appendChild(el('div', 'q-word-big', m.word));
      box.appendChild(wcard);
      return box;
    }
    if (m.t === 'audio') {
      var acard = el('div', 'q-audio');
      var headRow = el('div', 'q-audio-head');
      var btn = el('button', 'q-audio-btn', '▶ 听一听');
      btn.type = 'button';
      headRow.appendChild(btn);
      headRow.appendChild(el('div', 'q-audio-cap', m.cap));
      acard.appendChild(headRow);
      acard.appendChild(buildWave(m.bars || []));
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        btn.style.display = 'none';
        acard.appendChild(el('div', 'q-audio-fallback', '当前环境暂不支持播放，看波形凭感觉选就好'));
      } else {
        btn.addEventListener('click', function () { playTone(m.notes, btn); });
      }
      box.appendChild(acard);
      return box;
    }
    return null;
  }

  /* 多选题确认按钮状态 */
  function updateConfirmBtn() {
    var q = QUESTIONS[state.idx];
    var arr = Array.isArray(state.answers[state.idx]) ? state.answers[state.idx] : [];
    var btn = $('confirmBtn');
    var need = q.multi.min - arr.length;
    btn.disabled = need > 0;
    btn.querySelector('.nav-label').textContent = need > 0 ? ('再选 ' + need + ' 项') : '确认';
    btn.querySelector('.nav-ico').style.display = need > 0 ? 'none' : '';
  }

  var code, revision, reportId, busy=false, last, expiryTimer;
  var admin=location.pathname.startsWith('/admin/report/');
  async function api(path,data,headers){
    var response=await fetch('/api/v1/'+path,data===undefined?{headers:headers||{}}:{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    });
    var payload=await response.json();
    if(!response.ok)throw new Error(payload.error||'暂时无法连接，请重试');
    return payload;
  }
  function pathFor(path){history.replaceState(null,'','/love/'+path);}
  async function report(id){
    var item=await api((admin?'admin/report/':'report/')+id+'?quiz=love');
    if(item.quiz!=='love')throw new Error('当前测评找不到这份报告');
    state.result=item.report;
    reportId=id;
    renderResult(state.result);
    $('stamp').textContent=new Date(item.createdAt).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
    if(!admin)pathFor('report/'+id);
    show('viewResult');
    clearTimeout(expiryTimer);
    expiryTimer=setTimeout(function(){location.replace(admin?'/admin/reports':'/love');},item.ttlSeconds*1000);
  }
  async function enter(intent,resume){
    if(busy)return;
    busy=true;
    var key=resume?resume.code:$('accessCode').value.toUpperCase().replace(/\s/g,'');
    try{
      if(!key&&intent==='report'&&last)return await report(last.reportId);
      if(!/^[A-Z2-9]{8}$/.test(key))throw new Error('请输入 8 位授权码');
      var auth=await api('auth/verify',{quiz:'love',code:key,intent:intent});
      if(auth.state==='report')return await report(auth.reportId);
      code=auth.code||key;
      QUESTIONS=(await api('quiz/love',undefined,{'X-Talent-Code':code})).questions;
      TOTAL=QUESTIONS.length;
      revision=auth.revision;
      state.idx=auth.cursor-1;
      state.gender=auth.gender||state.gender;
      state.answers=QUESTIONS.map(function(_,i){return auth.answers[i+1]??null;});
      $('accessCode').value='';
      pathFor('quiz');
      renderQuestion();
      show('viewQuiz');
    }catch(e){toast(e.message);}
    finally{busy=false;}
  }
  async function advance(){
    if(busy)return;
    busy=true;
    stopAudio();
    var complete=state.idx===TOTAL-1;
    var answers={};
    state.answers.forEach(function(a,i){
      if(a!=null&&(!QUESTIONS[i].multi||a.length>=QUESTIONS[i].multi.min))answers[i+1]=a;
    });
    var data={quiz:'love',code:code,gender:state.gender,cursor:Math.min(TOTAL,state.idx+2),answers:answers,revision:revision};
    try{
      if(complete){
        var missing=QUESTIONS.findIndex(function(_,i){return !Object.hasOwn(answers,i+1);});
        if(missing>=0){state.idx=missing;renderQuestion();toast('请先完成这道题');return;}
        $('progressFill').style.width='100%';
        await finishQuiz(data);
      }else{
        var reply=await api('quiz/progress',data);
        if(reply.reportId)return await report(reply.reportId);
        if(reply.conflict){location.reload();return;}
        revision=reply.revision;
        state.idx++;
        renderQuestion();
      }
    }catch(e){show('viewQuiz');renderQuestion();toast(e.message);}
    finally{busy=false;}
  }

  function renderQuestion() {
    var i = state.idx;
    var q = QUESTIONS[i];
    stopAudio();
    $('quizCount').textContent = '';
    $('quizCount').appendChild(el('span', null, String(i + 1)));
    var small = el('small', null, ' / ' + TOTAL);
    $('quizCount').appendChild(small);
    $('quizKind').textContent = q.multi?'多选 · 选 '+(q.multi.min===q.multi.max?q.multi.min:q.multi.min+'-'+q.multi.max)+' 项':KIND_LABEL[q.kind]||'情境题';
    $('progressFill').style.width = (i / TOTAL * 100) + '%';

    var card = $('qCard');
    card.textContent = '';
    card.className = 'q-card';
    var isVisual = (q.kind === 'gallery' || q.kind === 'color');
    var isMulti = !!q.multi;
    if (isVisual) card.classList.add('q-card-visual');
    if (isMulti) card.classList.add('q-card-multi');
    card.appendChild(el('div','q-text',q.multi?q.t.replace(/（选 [0-9-]+ 项）/,''):q.t));

    var media = buildMedia(q);
    if (media) card.appendChild(media);
    if (isMulti) {
      card.appendChild(el('div', 'multi-hint', '请选择 ' + q.multi.min + '-' + q.multi.max + ' 项，再点下方确认'));
    }

    var letters = ['A', 'B', 'C', 'D', 'E'];
    var prev = state.answers[i];
    var optWrap = el('div', isVisual ? 'opt-grid' : 'opt-list');
    for (var j = 0; j < q.o.length; j++) {
      (function (optIndex) {
        var o = q.o[optIndex];
        var opt = el('div', 'opt' + (isVisual ? ' opt-visual' : ''));
        var sel = isMulti
          ? (Array.isArray(prev) && prev.indexOf(optIndex) >= 0)
          : (prev === optIndex);
        if (sel) opt.classList.add('selected');
        opt.appendChild(el('div', 'opt-letter', letters[optIndex]));
        if (o.img) {
          var thumb = el('div', 'opt-thumb');
          var im = document.createElement('img');
          im.src = o.img; im.alt = '';
          thumb.appendChild(im);
          opt.appendChild(thumb);
        } else if (o.sw) {
          var sw = el('div', 'opt-swatch');
          sw.style.background = 'linear-gradient(135deg,' + o.sw[0] + ',' + o.sw[1] + ')';
          opt.appendChild(sw);
        }
        opt.appendChild(el('div', 'opt-text', o.s));
        opt.addEventListener('click', function () { pickOption(optIndex, opt); });
        optWrap.appendChild(opt);
      })(j);
    }
    card.appendChild(optWrap);

    var confirmBtn = $('confirmBtn');
    var navTip = $('navTip');
    if (isMulti) {
      navTip.style.display = 'none';
      confirmBtn.style.display = 'inline-flex';
      updateConfirmBtn();
    } else {
      navTip.style.display = 'block';
      confirmBtn.style.display = 'none';
    }

    var backBtn = $('backBtn');
    backBtn.disabled = i === 0;
    backBtn.querySelector('.nav-label').textContent = '上一题';
  }

  function pickOption(optIndex, optNode) {
    if(busy)return;
    var i = state.idx;
    var q = QUESTIONS[i];
    vibrate();

    /* 多选题：切换选中态，不自动跳题，由确认按钮推进 */
    if (q.multi) {
      var arr = Array.isArray(state.answers[i]) ? state.answers[i].slice() : [];
      var pos = arr.indexOf(optIndex);
      if (pos >= 0) arr.splice(pos, 1);
      else if (arr.length < q.multi.max) arr.push(optIndex);
      else { toast('最多选 ' + q.multi.max + ' 项哦'); return; }
      state.answers[i] = arr;
      var opts = $('qCard').querySelectorAll('.opt');
      for (var k = 0; k < opts.length; k++) {
        opts[k].classList.toggle('selected', arr.indexOf(k) >= 0);
      }
      updateConfirmBtn();
      return;
    }

    var wasAnswered = state.answers[i] !== null && state.answers[i] !== undefined;
    state.answers[i] = optIndex;
    var opts2 = $('qCard').querySelectorAll('.opt');
    for (var m = 0; m < opts2.length; m++) opts2[m].classList.remove('selected');
    if (optNode) optNode.classList.add('selected');

    /* 已答过的题（含返回后重选原答案 / 换答案）→ 同样跳到下一题 */
    busy=true;setTimeout(function () { busy=false;advance(); }, wasAnswered ? 260 : 140);
  }

  async function finishQuiz(data) {
    show('viewAnalyzing');
    var texts = [
      '正在生成十二系人设雷达…',
      '正在解析你的主人设…',
      '正在寻找辅人设的痕迹…',
      '正在生成综合解读…'
    ];
    var dots = $('analyzeDots');
    var step = 0;
    dots.textContent = texts[0];
    var timer = setInterval(function () {
      step++;
      if (step < texts.length) {
        dots.textContent = texts[step];
      } else {
        clearInterval(timer);
      }
    }, 750);
    try{
      var pair=await Promise.all([api('quiz/submit',data),new Promise(function(resolve){setTimeout(resolve,3000);})]);
      if(pair[0].conflict){location.reload();return;}
      await report(pair[0].reportId);
    }finally{clearInterval(timer);}
  }

  /* ===== 报告页 ===== */
  /* ===== 十二系人设雷达（SVG） ===== */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var RADAR_CX = 170, RADAR_CY = 160, RADAR_R = 100;

  function radarPoint(index, ratio, cx, cy, r) {
    var ang = (-90 + index * 30) * Math.PI / 180;
    return [cx + Math.cos(ang) * r * ratio, cy + Math.sin(ang) * r * ratio];
  }

  function buildRadarSvg(res) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 340 330');
    svg.setAttribute('class', 'radar-svg');

    /* 同心网格 */
    var rings = [0.25, 0.5, 0.75, 1];
    for (var ri = 0; ri < rings.length; ri++) {
      var pts = [];
      for (var i = 0; i < 12; i++) {
        var p = radarPoint(i, rings[ri], RADAR_CX, RADAR_CY, RADAR_R);
        pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
      }
      var poly = document.createElementNS(SVG_NS, 'polygon');
      poly.setAttribute('points', pts.join(' '));
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', ri === 3 ? '#d9c9ab' : '#e9dec9');
      poly.setAttribute('stroke-width', '1');
      svg.appendChild(poly);
    }

    /* 轴线 */
    for (i = 0; i < 12; i++) {
      var p2 = radarPoint(i, 1, RADAR_CX, RADAR_CY, RADAR_R);
      var line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(RADAR_CX));
      line.setAttribute('y1', String(RADAR_CY));
      line.setAttribute('x2', p2[0].toFixed(1));
      line.setAttribute('y2', p2[1].toFixed(1));
      line.setAttribute('stroke', '#eee3cf');
      line.setAttribute('stroke-width', '1');
      svg.appendChild(line);
    }

    /* 数据面 */
    var dpts = [];
    for (i = 0; i < 12; i++) {
      var key = TYPE_ORDER[i];
      var v = res.pct[key] * 4;
      if (v < 14) v = 14;
      if (v > RADAR_R) v = RADAR_R;
      var p3 = radarPoint(i, v / RADAR_R, RADAR_CX, RADAR_CY, RADAR_R);
      dpts.push([p3[0], p3[1], key]);
    }
    var g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'radar-data');
    var polyD = document.createElementNS(SVG_NS, 'polygon');
    var s = [];
    for (i = 0; i < dpts.length; i++) s.push(dpts[i][0].toFixed(1) + ',' + dpts[i][1].toFixed(1));
    polyD.setAttribute('points', s.join(' '));
    polyD.setAttribute('fill', hexRgba(TYPES[res.primary].theme[0], 0.30));
    polyD.setAttribute('stroke', TYPES[res.primary].theme[0]);
    polyD.setAttribute('stroke-width', '2');
    polyD.setAttribute('stroke-linejoin', 'round');
    g.appendChild(polyD);
    for (i = 0; i < dpts.length; i++) {
      var c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', dpts[i][0].toFixed(1));
      c.setAttribute('cy', dpts[i][1].toFixed(1));
      c.setAttribute('r', i === 0 ? '4.5' : '3');
      c.setAttribute('fill', i === 0 ? TYPES[res.primary].theme[1] : TYPES[TYPE_ORDER[i]].theme[0]);
      if (i === 0) c.setAttribute('stroke', '#fffdf9');
      g.appendChild(c);
    }
    svg.appendChild(g);

    /* 轴标签 */
    for (i = 0; i < 12; i++) {
      var key2 = TYPE_ORDER[i];
      var t2 = TYPES[key2];
      var isTop3 = key2 === res.primary || key2 === res.aux1 || key2 === res.aux2;
      var ang2 = (-90 + i * 30) * Math.PI / 180;
      var lx = RADAR_CX + Math.cos(ang2) * (RADAR_R + 22);
      var ly = RADAR_CY + Math.sin(ang2) * (RADAR_R + 22);
      var txt = document.createElementNS(SVG_NS, 'text');
      txt.setAttribute('x', lx.toFixed(1));
      txt.setAttribute('y', ly.toFixed(1));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', isTop3 ? '11.5' : '10.5');
      txt.setAttribute('fill', key2 === res.primary ? TYPES[res.primary].theme[1] : '#8d8272');
      txt.setAttribute('font-weight', isTop3 ? '700' : '400');
      txt.setAttribute('font-family', '-apple-system, PingFang SC, sans-serif');
      txt.textContent = (key2 === res.primary ? '★ ' : '') + t2.emoji + tName(t2);
      svg.appendChild(txt);
      if (isTop3) {
        var vtxt = document.createElementNS(SVG_NS, 'text');
        vtxt.setAttribute('x', lx.toFixed(1));
        vtxt.setAttribute('y', (ly + 12).toFixed(1));
        vtxt.setAttribute('text-anchor', 'middle');
        vtxt.setAttribute('font-size', '9.5');
        vtxt.setAttribute('fill', '#a89c8c');
        vtxt.setAttribute('font-family', 'Georgia, serif');
        vtxt.textContent = res.pct[key2] + '%';
        svg.appendChild(vtxt);
      }
    }
    return svg;
  }

  /* 雷达下方：十二系占比 + 一句话简介（按占比降序） */
  function buildRadarBreakdown(res) {
    var box = el('div', 'radar-breakdown');
    var maxPct = res.pct[res.primary] || 1;
    for (var i = 0; i < res.order.length; i++) {
      var key = res.order[i];
      var t = TYPES[key];
      var rank = i === 0 ? '主人设' : (i === 1 ? '辅人设一' : (i === 2 ? '辅人设二' : ''));
      var row = el('div', 'rb-item' + (i === 0 ? ' main' : ''));
      var head = el('div', 'rb-head');
      head.appendChild(el('span', 'rb-emoji', t.emoji));
      head.appendChild(el('span', 'rb-name', tName(t)));
      if (rank) head.appendChild(el('span', 'rb-rank', rank));
      var pv = el('span', 'rb-pct');
      pv.appendChild(document.createTextNode(String(res.pct[key])));
      pv.appendChild(el('small', null, '%'));
      pv.style.color = t.theme[1];
      head.appendChild(pv);
      row.appendChild(head);
      var track = el('div', 'rb-track');
      var fill = el('div', 'rb-fill');
      fill.style.width = Math.round(res.pct[key] / maxPct * 100) + '%';
      fill.style.background = 'linear-gradient(90deg,' + t.theme[0] + ',' + t.theme[1] + ')';
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('div', 'rb-desc', t.blurb));
      box.appendChild(row);
    }
    return box;
  }

  function renderResult(res) {
    state.gender = res.gender || state.gender;
    renderGenderSeg();
    var t = TYPES[res.primary];
    var aux1 = TYPES[res.aux1];
    var aux2 = TYPES[res.aux2];

    /* ---- 主视觉卡 ---- */
    var hero = $('resultHero');
    hero.textContent = '';
    hero.style.background = 'linear-gradient(172deg,' +
      hexRgba(t.theme[0], 0.20) + ' 0%,' + hexRgba(t.theme[1], 0.10) + ' 46%,' +
      hexRgba(t.theme[1], 0.04) + ' 72%, rgba(255,255,255,0) 100%)';
    hero.style.setProperty('--t1', t.theme[1]);
    var band = el('div', 'rh-band');
    var badge = el('div', 'rh-badge', 'MOOD · NO.1');
    badge.style.background = 'linear-gradient(135deg,' + t.theme[0] + ',' + t.theme[1] + ')';
    band.appendChild(badge);
    var illusWrap = el('div', 'rh-illus-wrap');
    var illus = el('div', 'rh-illus');
    var img = document.createElement('img');
    img.src = t.illus;
    img.alt = tName(t);
    illus.appendChild(img);
    illusWrap.appendChild(illus);
    band.appendChild(illusWrap);
    band.appendChild(el('div', 'rh-kicker', '你的情感人设 · 主人设'));
    band.appendChild(el('div', 'rh-name', tName(t)));
    band.appendChild(el('div', 'rh-en', t.en + ' · ' + t.emoji));
    var orn = el('div', 'rh-orn');
    orn.appendChild(el('span', null, '❖'));
    band.appendChild(orn);
    var pctEl = el('div', 'rh-pct');
    pctEl.appendChild(document.createTextNode(String(res.pct[res.primary])));
    pctEl.appendChild(el('small', null, '%'));
    pctEl.style.color = t.theme[1];
    band.appendChild(pctEl);
    band.appendChild(el('div', 'rh-slogan', '「' + t.slogan + '」'));
    hero.appendChild(band);

    var auxRow = el('div', 'rh-aux');
    var a1 = el('div');
    a1.appendChild(el('div', 'role', '辅人设一'));
    a1.appendChild(el('div', 'val', aux1.emoji + ' ' + tName(aux1)));
    a1.appendChild(el('div', 'pct2', res.pct[res.aux1] + '%'));
    var a2 = el('div');
    a2.appendChild(el('div', 'role', '辅人设二'));
    a2.appendChild(el('div', 'val', aux2.emoji + ' ' + tName(aux2)));
    a2.appendChild(el('div', 'pct2', res.pct[res.aux2] + '%'));
    auxRow.appendChild(a1);
    auxRow.appendChild(a2);
    hero.appendChild(auxRow);

    /* ---- 主辅人设 TOP3 ---- */
    var pc = $('rPersonas');
    pc.textContent = '';
    var h1 = el('h3');
    h1.appendChild(document.createTextNode('主辅人设'));
    h1.appendChild(el('span', 'h-en', 'TOP 3'));
    pc.appendChild(h1);
    var body1 = el('div', 'r-body');
    var roles = [['主人设', res.primary, res.pct[res.primary], true],
                 ['辅人设一', res.aux1, res.pct[res.aux1], false],
                 ['辅人设二', res.aux2, res.pct[res.aux2], false]];
    for (var i = 0; i < roles.length; i++) {
      var rt = TYPES[roles[i][1]];
      var card = el('div', 'persona-card' + (roles[i][3] ? ' main' : ''));
      card.appendChild(el('div', 'persona-role', roles[i][0]));
      var head = el('div', 'persona-head');
      head.appendChild(el('span', 'persona-emoji', rt.emoji));
      head.appendChild(el('span', 'persona-name', tName(rt)));
      var pp = el('span', 'persona-pct');
      pp.appendChild(document.createTextNode(String(roles[i][2])));
      pp.appendChild(el('small', null, '%'));
      head.appendChild(pp);
      card.appendChild(head);
      card.appendChild(el('div', 'persona-desc', rt.blurb));
      body1.appendChild(card);
    }
    pc.appendChild(body1);

    /* ---- 十二系人设雷达 ---- */
    var rr = $('rRadar');
    rr.textContent = '';
    var h2 = el('h3');
    h2.appendChild(document.createTextNode('十二系人设雷达'));
    h2.appendChild(el('span', 'h-en', 'MOOD RADAR'));
    rr.appendChild(h2);
    rr.appendChild(buildRadarSvg(res));
    rr.appendChild(el('div', 'radar-note', '落点越靠近外圈，该系人设占比越高 · 主人设以主题色标出'));
    rr.appendChild(buildRadarBreakdown(res));

    /* ---- 综合解读 ---- */
    var syn = $('rSyn');
    syn.textContent = '';
    var h3 = el('h3');
    h3.appendChild(document.createTextNode('综合解读'));
    h3.appendChild(el('span', 'h-en', t.en + ' × ' + aux1.en));
    syn.appendChild(h3);
    var body3 = el('div', 'r-body');
    var p1 = el('p', 'para',
      '你的情感底色是' + tName(t) + '：' + t.blurb +
      '与此同时，' + tName(aux1) + '在你的关系里' + aux1.mix + '，' +
      tName(aux2) + '则让你' + aux2.mix + '。');
    body3.appendChild(p1);
    var p2 = el('p', 'para',
      '主人设与辅人设交织，你呈现出一种独特的关系气质：' + t.mix + '，同时' + aux1.mix + '。' +
      '占比越接近，两种人设的切换越频繁——它们不是矛盾，而是你在不同情境下的两副面孔。');
    body3.appendChild(p2);
    syn.appendChild(body3);

    /* ---- 类型深度画像 ---- */
    var intro = $('rIntro');
    intro.textContent = '';
    var h4 = el('h3');
    h4.appendChild(document.createTextNode('深度画像'));
    h4.appendChild(el('span', 'h-en', tName(t) + ' · ' + t.en));
    intro.appendChild(h4);
    var body4 = el('div', 'r-body');
    for (var m = 0; m < t.desc.length; m++) {
      body4.appendChild(el('p', 'para', t.desc[m]));
    }
    intro.appendChild(body4);

    /* ---- 行为 / 闪光 / 雷区 ---- */
    renderListCard('rBehavior', '恋爱中的你', 'IN LOVE', t.behaviors, '💫');
    renderListCard('rStrength', '你的闪光点', 'SHINE', t.strengths, '✨');
    renderListCard('rPitfall', '潜在雷区', 'TRAP', t.pitfalls, '⚠️');

    /* ---- 恋爱指数 ---- */
    var rd = $('rDims');
    rd.textContent = '';
    var h5 = el('h3');
    h5.appendChild(document.createTextNode('恋爱指数'));
    h5.appendChild(el('span', 'h-en', 'INDEX'));
    rd.appendChild(h5);
    var body5 = el('div', 'r-body');
    for (var n = 0; n < res.dims.length; n++) {
      var d = res.dims[n];
      var dim = el('div', 'dim');
      var line = el('div', 'dim-line1');
      line.appendChild(el('span', 'dim-name', d.icon + ' ' + d.name));
      line.appendChild(el('span', 'dim-en', d.en));
      line.appendChild(el('span', 'dim-val', d.pct + '%'));
      dim.appendChild(line);
      var track = el('div', 'dim-track');
      var dfill = el('div', 'dim-fill');
      dfill.style.width = '0%';
      track.appendChild(dfill);
      dim.appendChild(track);
      body5.appendChild(dim);
      (function (fillRef, valRef) {
        setTimeout(function () { fillRef.style.width = valRef + '%'; }, 250);
      })(dfill, d.pct);
    }
    rd.appendChild(body5);

    /* ---- 需要的伴侣 ---- */
    renderListCard('rNeed', '你需要的伴侣', 'MATCH', t.need, '🤝');

    /* ---- 契合类型 ---- */
    var rc = $('rCompat');
    rc.textContent = '';
    var h6 = el('h3');
    h6.appendChild(document.createTextNode('契合类型 TOP3'));
    h6.appendChild(el('span', 'h-en', 'CHEMISTRY'));
    rc.appendChild(h6);
    var body6 = el('div', 'r-body');
    for (var c = 0; c < t.compat.length; c++) {
      var ct = TYPES[t.compat[c].t];
      var item = el('div', 'compat-item');
      item.appendChild(el('div', 'compat-emoji', ct.emoji));
      var box = el('div');
      box.appendChild(el('div', 'compat-name', tName(ct)));
      box.appendChild(el('div', 'compat-note', t.compat[c].note));
      item.appendChild(box);
      body6.appendChild(item);
    }
    rc.appendChild(body6);

    /* ---- 成长建议 ---- */
    renderListCard('rGrowth', '成长建议', 'GROWTH', t.growth, '🌱', true);

    window.scrollTo(0, 0);
  }

  function renderListCard(containerId, title, en, items, icon, numbered) {
    var card = $(containerId);
    card.textContent = '';
    var h = el('h3');
    h.appendChild(document.createTextNode(title));
    h.appendChild(el('span', 'h-en', en));
    card.appendChild(h);
    var body = el('div', 'r-body');
    for (var i = 0; i < items.length; i++) {
      var item = el('div', 'list-item');
      var ico = el('span', 'li-ico', numbered ? (i + 1) + '.' : icon);
      if (numbered) { ico.style.fontFamily = 'Georgia, serif'; ico.style.fontWeight = '700'; ico.style.color = '#9c4652'; ico.style.minWidth = '18px'; }
      item.appendChild(ico);
      var span = el('span');
      span.textContent = items[i];
      item.appendChild(span);
      body.appendChild(item);
    }
    card.appendChild(body);
  }

  /* ===== 结果图（Canvas · 编辑杂志风） ===== */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 顶部多色弥散渐变浅背景 + 下方米白纯色无缝衔接（卡片区干净无竖向色带） */
  function paintDiffuseBg(ctx, W, H, t) {
    var CREAM = '#faf7f2';
    /* 1) 整幅米白纯色打底 */
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, W, H);

    /* 2) 顶部弥散渐变区：多色柔和色团，浅浅晕开，裁剪在顶部范围内 */
    var gradH = Math.min(Math.round(H * 0.40), 720);
    var fadeTop = Math.round(gradH * 0.52);
    var palette = [
      [t.theme[0], 0.17], [t.theme[1], 0.13],
      ['#f8c4cd', 0.18], ['#fcd3b0', 0.16],
      ['#c5cdf6', 0.14], ['#e0beee', 0.16]
    ];
    var spots = [
      [0.16, 0.06], [0.84, 0.12], [0.50, 0.24],
      [0.06, 0.46], [0.94, 0.52], [0.48, 0.72]
    ];
    var R = Math.max(W * 0.52, 400);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, gradH);
    ctx.clip();
    for (var i = 0; i < spots.length; i++) {
      var c = palette[i % palette.length];
      blob(ctx, W * spots[i][0], gradH * spots[i][1], R, c[0], c[1]);
    }
    ctx.restore();

    /* 3) 下缘淡出：透明 → 米白，让顶部弥散无缝衔接到下方纯色 */
    var fade = ctx.createLinearGradient(0, fadeTop, 0, gradH);
    fade.addColorStop(0, hexRgba(CREAM, 0));
    fade.addColorStop(1, hexRgba(CREAM, 1));
    ctx.fillStyle = fade;
    ctx.fillRect(0, fadeTop, W, gradH - fadeTop);
  }

  function blob(ctx, x, y, r, hex, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexRgba(hex, alpha));
    g.addColorStop(1, hexRgba(hex, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* 字间距居中绘制（Canvas 无 letter-spacing，手动排版） */
  function drawSpaced(ctx, text, cx, y, spacing) {
    var i, total = 0;
    ctx.textAlign = 'center';
    for (i = 0; i < text.length; i++) total += ctx.measureText(text.charAt(i)).width + spacing;
    total -= spacing;
    var x = cx - total / 2;
    for (i = 0; i < text.length; i++) {
      var w = ctx.measureText(text.charAt(i)).width;
      ctx.fillText(text.charAt(i), x + w / 2, y);
      x += w + spacing;
    }
  }

  /* 纸感卡片：白底 + 细边 + 柔和投影（与 UI 封面卡同一语言） */
  function paperCard(ctx, x, y, w, h, r, alpha) {
    ctx.save();
    ctx.shadowColor = 'rgba(120,74,78,0.07)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(255,253,249,' + (alpha === undefined ? 0.9 : alpha) + ')';
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(226,214,193,0.98)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
  }

  /* 小装饰：✦ 星芒 */
  function spark(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = size + 'px serif';
    ctx.fillText('✦', x, y);
    ctx.restore();
  }

  /* 爆款雷达图：大尺寸 + 光晕 + 渐变数据面 + 高亮 TOP3 */
  function drawViralRadar(ctx, res, t, cx, cy, rr) {
    var i;
    function pt(idx, ratio) {
      var a = (-90 + idx * 30) * Math.PI / 180;
      return [cx + Math.cos(a) * rr * ratio, cy + Math.sin(a) * rr * ratio];
    }
    /* 外发光 */
    var glow = ctx.createRadialGradient(cx, cy, rr * 0.45, cx, cy, rr * 1.25);
    glow.addColorStop(0, hexRgba(t.theme[0], 0.15));
    glow.addColorStop(0.65, hexRgba(t.theme[1], 0.07));
    glow.addColorStop(1, hexRgba(t.theme[1], 0));
    ctx.fillStyle = glow;
    ctx.fillRect(cx - rr * 1.3, cy - rr * 1.3, rr * 2.6, rr * 2.6);

    /* 外圈双层光环 */
    ctx.beginPath();
    ctx.arc(cx, cy, rr + 12, 0, Math.PI * 2);
    ctx.strokeStyle = hexRgba(t.theme[0], 0.22);
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rr + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* 同心网格 */
    var rings = [0.25, 0.5, 0.75, 1];
    for (var ri = 0; ri < rings.length; ri++) {
      ctx.beginPath();
      for (var rj = 0; rj < 12; rj++) {
        var gp = pt(rj, rings[ri]);
        if (rj === 0) ctx.moveTo(gp[0], gp[1]); else ctx.lineTo(gp[0], gp[1]);
      }
      ctx.closePath();
      ctx.strokeStyle = ri === 3 ? 'rgba(190,150,110,0.5)' : 'rgba(220,205,180,0.55)';
      ctx.lineWidth = ri === 3 ? 1.6 : 1;
      ctx.stroke();
    }
    for (var ai = 0; ai < 12; ai++) {
      var ap = pt(ai, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ap[0], ap[1]);
      ctx.strokeStyle = 'rgba(222,208,185,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    /* 数据面 */
    function value(key) {
      var v = res.pct[key] * 5.2;
      if (v < 16) v = 16;
      if (v > rr) v = rr;
      return v;
    }
    ctx.beginPath();
    for (var di = 0; di < 12; di++) {
      var dk = TYPE_ORDER[di];
      var dp = pt(di, value(dk) / rr);
      if (di === 0) ctx.moveTo(dp[0], dp[1]); else ctx.lineTo(dp[0], dp[1]);
    }
    ctx.closePath();
    var dg = ctx.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr);
    dg.addColorStop(0, hexRgba(t.theme[0], 0.60));
    dg.addColorStop(1, hexRgba(t.theme[1], 0.38));
    ctx.fillStyle = dg;
    ctx.fill();
    ctx.strokeStyle = hexRgba(t.theme[0], 0.95);
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    /* 顶点 */
    for (var vi = 0; vi < 12; vi++) {
      var vk = TYPE_ORDER[vi];
      var vp = pt(vi, value(vk) / rr);
      var isTop = vk === res.primary || vk === res.aux1 || vk === res.aux2;
      ctx.beginPath();
      ctx.arc(vp[0], vp[1], isTop ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = vk === res.primary ? t.theme[1] : hexRgba(TYPES[vk].theme[0], 0.9);
      ctx.fill();
      if (isTop) {
        ctx.beginPath();
        ctx.arc(vp[0], vp[1], 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#fffdf9';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    /* 中心光点 */
    var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 22);
    cg.addColorStop(0, hexRgba(t.theme[0], 0.55));
    cg.addColorStop(1, hexRgba(t.theme[0], 0));
    ctx.fillStyle = cg;
    ctx.fillRect(cx - 22, cy - 22, 44, 44);
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();

    /* 十二系标签（TOP3 高亮胶囊） */
    for (var li = 0; li < 12; li++) {
      var lk = TYPE_ORDER[li];
      var lt = TYPES[lk];
      var la = (-90 + li * 30) * Math.PI / 180;
      var lx = cx + Math.cos(la) * (rr + 42);
      var ly = cy + Math.sin(la) * (rr + 42);
      var top = lk === res.primary || lk === res.aux1 || lk === res.aux2;
      var label = (lk === res.primary ? '★ ' : '') + lt.emoji + tName(lt);
      ctx.textAlign = 'center';
      ctx.font = (top ? 'bold ' : '') + '17px sans-serif';
      if (top) {
        var tw = ctx.measureText(label).width;
        ctx.fillStyle = lk === res.primary ? hexRgba(t.theme[0], 0.16) : 'rgba(255,253,249,0.94)';
        roundRect(ctx, lx - tw / 2 - 10, ly - 17, tw + 20, 26, 13);
        ctx.fill();
        ctx.strokeStyle = lk === res.primary ? hexRgba(t.theme[0], 0.45) : 'rgba(229,218,198,0.9)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.fillStyle = lk === res.primary ? t.theme[1] : (top ? '#6f675c' : '#8a8175');
      ctx.fillText(label, lx, ly + 2);
      if (top) {
        ctx.font = '14px Georgia, serif';
        ctx.fillStyle = '#b98a56';
        ctx.fillText(res.pct[lk] + '%', lx, ly + 34);
      }
    }

    spark(ctx, cx - rr - 100, cy - rr + 18, 18, 'rgba(185,138,86,0.5)');
    spark(ctx, cx + rr + 96, cy - rr + 40, 14, 'rgba(189,95,107,0.42)');
    spark(ctx, cx - rr - 88, cy + rr - 10, 13, 'rgba(140,120,200,0.38)');
    spark(ctx, cx + rr + 92, cy + rr - 30, 16, 'rgba(185,138,86,0.42)');
  }

  function drawShareCard() {
    var res = state.result;
    if (!res) return null;
    var t = TYPES[res.primary];

    var W = 750, H = 1400;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    paintDiffuseBg(ctx, W, H, t);

    var CX = W / 2;
    var cardX = 54, cardY = 78, cardW = W - 108, cardH = H - 156;

    /* 主卡：暖白纸面 + 双层细内框 */
    ctx.save();
    ctx.shadowColor = 'rgba(120,74,78,0.20)';
    ctx.shadowBlur = 52;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = 'rgba(255,253,250,0.94)';
    roundRect(ctx, cardX, cardY, cardW, cardH, 46);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    roundRect(ctx, cardX + 2, cardY + 2, cardW - 4, cardH - 4, 44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(176,92,108,0.22)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, cardX + 20, cardY + 20, cardW - 40, cardH - 40, 34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(185,138,86,0.13)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cardX + 28, cardY + 28, cardW - 56, cardH - 56, 28);
    ctx.stroke();

    spark(ctx, cardX + 76, cardY + 96, 20, 'rgba(185,138,86,0.55)');
    spark(ctx, cardX + cardW - 78, cardY + 82, 15, 'rgba(189,95,107,0.42)');

    /* 顶部 kicker */
    ctx.fillStyle = 'rgba(185,138,86,0.9)';
    ctx.font = '19px Georgia, serif';
    drawSpaced(ctx, 'LOVE MOODS · TWELVE', CX, cardY + 72, 4);
    ctx.fillStyle = 'rgba(185,138,86,0.42)';
    ctx.fillRect(CX - 250, cardY + 66, 62, 1.3);
    ctx.fillRect(CX + 188, cardY + 66, 62, 1.3);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a89c8c';
    ctx.font = '21px sans-serif';
    drawSpaced(ctx, '你的情感人设', CX, cardY + 128, 6);

    /* 主人设插画：圆形裁切 SVG 插画，未加载时回退到 emoji */
    var img = ILLUS[res.primary];
    var hasImg = img && img.complete && img.naturalWidth > 0;
    if (hasImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, cardY + 316, 154, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, CX - 154, cardY + 162, 308, 308);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(CX, cardY + 316, 154, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(185,138,86,0.38)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CX, cardY + 316, 165, 0, Math.PI * 2);
      ctx.strokeStyle = hexRgba(t.theme[0], 0.18);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      var hg = ctx.createRadialGradient(CX, cardY + 316, 0, CX, cardY + 316, 160);
      hg.addColorStop(0, hexRgba(t.theme[0], 0.24));
      hg.addColorStop(0.6, hexRgba(t.theme[1], 0.11));
      hg.addColorStop(1, hexRgba(t.theme[1], 0));
      ctx.fillStyle = hg;
      ctx.fillRect(CX - 160, cardY + 156, 320, 320);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '126px sans-serif';
      ctx.fillText(t.emoji, CX, cardY + 312);
      ctx.textBaseline = 'alphabetic';
    }

    /* 名称 / 英文 / 口号 */
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3a3129';
    ctx.font = 'bold 76px Georgia, "Songti SC", serif';
    ctx.fillText(tName(t), CX, cardY + 526);
    ctx.fillStyle = '#b98a56';
    ctx.font = '21px Georgia, serif';
    drawSpaced(ctx, t.en + '  ·  ' + res.pct[res.primary] + '%', CX, cardY + 568, 2.4);
    ctx.fillStyle = '#6f675c';
    ctx.font = '25px Georgia, "Songti SC", serif';
    ctx.fillText('「' + t.slogan + '」', CX, cardY + 616);

    /* 分隔线 + 菱形 */
    var dvY = cardY + 652;
    ctx.fillStyle = 'rgba(185,138,86,0.4)';
    ctx.fillRect(CX - 132, dvY, 116, 1.2);
    ctx.fillRect(CX + 16, dvY, 116, 1.2);
    ctx.save();
    ctx.translate(CX, dvY + 0.6);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#bd5f6b';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();

    /* 爆款雷达 */
    drawViralRadar(ctx, res, t, CX, cardY + 890, 156);

    /* 页脚 */
    var date = new Date(res.date);
    var ds = date.getFullYear() + '.' + (date.getMonth() + 1) + '.' + date.getDate();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b98a56';
    ctx.font = '16px Georgia, serif';
    drawSpaced(ctx, 'THE TWELVE MOODS OF LOVE · ' + ds, CX, cardY + 1156, 2.4);
    ctx.fillStyle = '#b9ae9e';
    ctx.font = '15px sans-serif';
    ctx.fillText('测试结果仅供娱乐与自我觉察参考，不用于心理或医学诊断', CX, cardY + 1194);

    return canvas;
  }

  /* ===== 完整报告长图（Canvas · 全部结果） ===== */
  function wrapText(ctx, text, x, y, maxW, lh) {
    var i = 0, n = text.length, noHead = '，。、；：！？）」』】…%';
    while (i < n) {
      var len = 1;
      while (i + len <= n && ctx.measureText(text.substr(i, len)).width <= maxW) len++;
      len--;
      if (len < 1) len = 1;
      while (i + len < n && noHead.indexOf(text.charAt(i + len)) >= 0) len++;
      ctx.fillText(text.substr(i, len), x, y);
      y += lh;
      i += len;
    }
    return y;
  }

  /* 报告正文：卡片式排版（先测量再绘制，cardBoxes 由测量遍产出） */
  function paintReport(ctx, W, preBoxes) {
    var res = state.result;
    var t = TYPES[res.primary];
    var aux1 = TYPES[res.aux1];
    var aux2 = TYPES[res.aux2];
    var CARD_X = 50, CARD_W = W - 100, CARD_R = 30;
    var PAD = 34;
    var X = CARD_X + PAD;
    var MAXW = CARD_W - PAD * 2;
    var CX = W / 2;
    var y = 0;
    var boxes = [];
    var open = null;

    function closeCard() {
      if (!open) return;
      open.h = y - 10 - open.y;
      boxes.push(open);
      open = null;
    }
    function beginCard(pad) {
      closeCard();
      open = { y: y, pad: pad };
      y += pad;
    }
    function section(title, en) {
      closeCard();
      y += 34;
      beginCard(50);
      ctx.fillStyle = t.theme[0];
      roundRect(ctx, X, y - 22, 5, 29, 2.5);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#35312c';
      ctx.font = 'bold 31px Georgia, "Songti SC", serif';
      ctx.fillText(title, X + 20, y + 1);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#c3b6a4';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(en, X + MAXW, y - 1);
      y += 18;
      ctx.fillStyle = 'rgba(232,222,206,0.9)';
      ctx.fillRect(X, y, MAXW, 1.2);
      y += 34;
    }
    function para(text, color) {
      ctx.textAlign = 'left';
      ctx.fillStyle = color || '#6f675c';
      ctx.font = '22px sans-serif';
      y = wrapText(ctx, text, X, y, MAXW, 37);
      y += 12;
    }
    function list(items, numbered) {
      for (var i = 0; i < items.length; i++) {
        if (numbered) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#bd5f6b';
          ctx.font = 'bold 22px Georgia, serif';
          ctx.fillText(String(i + 1), X + 2, y);
          ctx.fillStyle = '#6f675c';
          ctx.font = '22px sans-serif';
          y = wrapText(ctx, items[i], X + 36, y, MAXW - 36, 35);
        } else {
          ctx.beginPath();
          ctx.arc(X + 7, y - 7, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = hexRgba(t.theme[0], 0.85);
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.fillStyle = '#6f675c';
          ctx.font = '22px sans-serif';
          y = wrapText(ctx, items[i], X + 26, y, MAXW - 26, 35);
        }
        y += 10;
      }
      y += 8;
    }
    function personas() {
      var roles = [['主人设', res.primary], ['辅人设一', res.aux1], ['辅人设二', res.aux2]];
      for (var i = 0; i < roles.length; i++) {
        var rt = TYPES[roles[i][1]];
        var pct = res.pct[roles[i][1]];
        ctx.textAlign = 'left';
        ctx.font = '26px sans-serif';
        ctx.fillStyle = '#35312c';
        ctx.fillText(rt.emoji, X, y);
        ctx.fillStyle = '#35312c';
        ctx.font = 'bold 27px sans-serif';
        ctx.fillText((i === 0 ? '★ ' : '') + tName(rt), X + 42, y - 1);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9c4652';
        ctx.font = 'bold 26px Georgia, serif';
        ctx.fillText(pct + '%', X + MAXW, y - 1);
        y += 26;
        /* 进度条 */
        ctx.fillStyle = 'rgba(232,222,206,0.85)';
        roundRect(ctx, X, y, MAXW, 8, 4);
        ctx.fill();
        ctx.fillStyle = i === 0 ? t.theme[0] : hexRgba(t.theme[0], 0.72);
        roundRect(ctx, X, y, MAXW * pct / 100, 8, 4);
        ctx.fill();
        y += 34;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6f675c';
        ctx.font = '20px sans-serif';
        y = wrapText(ctx, rt.blurb, X, y, MAXW, 33);
        y += 24;
      }
      y += 4;
    }
    function radar() {
      var RCX = CX, RCY = y + 208, RR = 138;
      function rPt(idx, ratio) {
        var ang = (-90 + idx * 30) * Math.PI / 180;
        return [RCX + Math.cos(ang) * RR * ratio, RCY + Math.sin(ang) * RR * ratio];
      }
      var rings = [0.25, 0.5, 0.75, 1];
      for (var gi = 0; gi < rings.length; gi++) {
        ctx.beginPath();
        for (var gj = 0; gj < 12; gj++) {
          var gp = rPt(gj, rings[gi]);
          if (gj === 0) ctx.moveTo(gp[0], gp[1]); else ctx.lineTo(gp[0], gp[1]);
        }
        ctx.closePath();
        ctx.strokeStyle = gi === 3 ? '#dfd0b4' : '#ecdfc6';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (var ai = 0; ai < 12; ai++) {
        var ap = rPt(ai, 1);
        ctx.beginPath();
        ctx.moveTo(RCX, RCY);
        ctx.lineTo(ap[0], ap[1]);
        ctx.strokeStyle = '#f0e6d2';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.beginPath();
      for (var di = 0; di < 12; di++) {
        var dk = TYPE_ORDER[di];
        var dv = res.pct[dk] * 4;
        if (dv < 18) dv = 18;
        if (dv > RR) dv = RR;
        var dp = rPt(di, dv / RR);
        if (di === 0) ctx.moveTo(dp[0], dp[1]); else ctx.lineTo(dp[0], dp[1]);
      }
      ctx.closePath();
      var dg = ctx.createLinearGradient(RCX - RR, RCY - RR, RCX + RR, RCY + RR);
      dg.addColorStop(0, hexRgba(t.theme[0], 0.40));
      dg.addColorStop(1, hexRgba(t.theme[1], 0.26));
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.strokeStyle = hexRgba(t.theme[0], 0.9);
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.stroke();
      for (var vi = 0; vi < 12; vi++) {
        var vk = TYPE_ORDER[vi];
        var vv = res.pct[vk] * 4;
        if (vv < 18) vv = 18;
        if (vv > RR) vv = RR;
        var vp = rPt(vi, vv / RR);
        ctx.beginPath();
        ctx.arc(vp[0], vp[1], vi === 0 ? 5.5 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = vi === 0 ? t.theme[1] : hexRgba(TYPES[vk].theme[0], 0.85);
        ctx.fill();
        if (vi === 0) {
          ctx.beginPath();
          ctx.arc(vp[0], vp[1], 5.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#fffdf9';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      for (var li = 0; li < 12; li++) {
        var lk = TYPE_ORDER[li];
        var lt = TYPES[lk];
        var ang = (-90 + li * 30) * Math.PI / 180;
        var lx = RCX + Math.cos(ang) * (RR + 52);
        var ly = RCY + Math.sin(ang) * (RR + 52);
        var isTop = lk === res.primary || lk === res.aux1 || lk === res.aux2;
        ctx.textAlign = 'center';
        ctx.font = (isTop ? 'bold ' : '') + '17px sans-serif';
        ctx.fillStyle = lk === res.primary ? t.theme[1] : '#6f675c';
        ctx.fillText((lk === res.primary ? '★' : '') + lt.emoji + tName(lt), lx, ly + 6);
        if (isTop) {
          ctx.font = '14px Georgia, serif';
          ctx.fillStyle = '#b3a794';
          ctx.fillText(res.pct[lk] + '%', lx, ly + 25);
        }
      }
      y = RCY + RR + 104;

      /* 十二系占比与简介（按占比从高到低） */
      ctx.textAlign = 'left';
      ctx.fillStyle = t.theme[0];
      roundRect(ctx, X, y - 20, 5, 26, 2.5);
      ctx.fill();
      ctx.fillStyle = '#35312c';
      ctx.font = 'bold 23px Georgia, "Songti SC", serif';
      ctx.fillText('各系占比与解读', X + 16, y + 1);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#c3b6a4';
      ctx.font = '14px Georgia, serif';
      ctx.fillText('DISTRIBUTION', X + MAXW, y - 1);
      y += 14;
      ctx.fillStyle = 'rgba(232,222,206,0.9)';
      ctx.fillRect(X, y, MAXW, 1.2);
      y += 30;

      var maxPct = res.pct[res.primary] || 1;
      for (var oi = 0; oi < res.order.length; oi++) {
        var ok = res.order[oi];
        var ot = TYPES[ok];
        var opct = res.pct[ok];
        var rank = oi === 0 ? '主人设' : (oi === 1 ? '辅人设一' : (oi === 2 ? '辅人设二' : ''));
        var isMain = oi === 0;
        ctx.textAlign = 'left';
        ctx.font = '22px sans-serif';
        ctx.fillStyle = '#35312c';
        ctx.fillText(ot.emoji, X, y);
        ctx.fillStyle = isMain ? t.theme[1] : '#35312c';
        ctx.font = (isMain ? 'bold ' : '') + '22px sans-serif';
        var nameX = X + 32;
        ctx.fillText(tName(ot), nameX, y - 1);
        var nameW = ctx.measureText(tName(ot)).width;
        if (rank) {
          ctx.font = '14px sans-serif';
          ctx.fillStyle = '#b98a56';
          ctx.fillText(rank, nameX + nameW + 10, y - 1);
        }
        ctx.textAlign = 'right';
        ctx.font = 'bold 21px Georgia, serif';
        ctx.fillStyle = isMain ? t.theme[1] : '#9c4652';
        ctx.fillText(opct + '%', X + MAXW, y - 1);
        y += 13;
        ctx.fillStyle = 'rgba(232,222,206,0.85)';
        roundRect(ctx, X, y, MAXW, 7, 3.5);
        ctx.fill();
        var og = ctx.createLinearGradient(X, 0, X + MAXW, 0);
        og.addColorStop(0, hexRgba(ot.theme[0], 0.95));
        og.addColorStop(1, hexRgba(ot.theme[1], 0.85));
        ctx.fillStyle = og;
        roundRect(ctx, X, y, Math.max(MAXW * opct / maxPct, 8), 7, 3.5);
        ctx.fill();
        y += 34;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#6f675c';
        ctx.font = '18px sans-serif';
        y = wrapText(ctx, ot.blurb, X + 2, y, MAXW - 2, 27);
        y += 12;
      }
      y += 2;
    }
    function dims() {
      for (var i = 0; i < res.dims.length; i++) {
        var d = res.dims[i];
        ctx.textAlign = 'left';
        ctx.fillStyle = '#35312c';
        ctx.font = '21px sans-serif';
        ctx.fillText(d.name, X, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9c4652';
        ctx.font = 'bold 21px Georgia, serif';
        ctx.fillText(d.pct + '%', X + MAXW, y);
        y += 20;
        ctx.fillStyle = 'rgba(232,222,206,0.85)';
        roundRect(ctx, X, y, MAXW, 9, 4.5);
        ctx.fill();
        var g2 = ctx.createLinearGradient(X, 0, X + MAXW, 0);
        g2.addColorStop(0, hexRgba(t.theme[0], 0.95));
        g2.addColorStop(1, hexRgba(t.theme[1], 0.85));
        ctx.fillStyle = g2;
        roundRect(ctx, X, y, MAXW * d.pct / 100, 9, 4.5);
        ctx.fill();
        y += 40;
      }
      y += 4;
    }
    function compat() {
      for (var i = 0; i < t.compat.length; i++) {
        var ct = TYPES[t.compat[i].t];
        ctx.textAlign = 'left';
        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#35312c';
        ctx.fillText(ct.emoji, X, y);
        ctx.fillStyle = '#35312c';
        ctx.font = 'bold 25px sans-serif';
        ctx.fillText(tName(ct), X + 40, y - 1);
        y += 38;
        ctx.fillStyle = '#6f675c';
        ctx.font = '21px sans-serif';
        y = wrapText(ctx, t.compat[i].note, X + 4, y, MAXW - 4, 33);
        y += 22;
      }
      y += 2;
    }

    /* 先铺各分区纸卡底（测量遍已知精确高度） */
    if (preBoxes) {
      for (var bi = 0; bi < preBoxes.length; bi++) {
        var b = preBoxes[bi];
        paperCard(ctx, CARD_X, b.y, CARD_W, b.h, CARD_R, 0.88);
      }
    }

    /* 报头 */
    var date = new Date(res.date);
    var dstr = date.getFullYear() + '.' + (date.getMonth() + 1) + '.' + date.getDate();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(185,138,86,0.95)';
    ctx.font = '19px Georgia, serif';
    drawSpaced(ctx, 'LOVE MOODS · TWELVE', CX, 88, 4.4);
    ctx.fillStyle = 'rgba(185,138,86,0.42)';
    ctx.fillRect(CX - 268, 82, 74, 1.3);
    ctx.fillRect(CX + 194, 82, 74, 1.3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3a3129';
    ctx.font = 'bold 54px Georgia, "Songti SC", serif';
    ctx.fillText('十二系情感人设测试', CX, 166);
    ctx.fillStyle = 'rgba(185,138,86,0.45)';
    ctx.fillRect(CX - 196, 202, 152, 1.2);
    ctx.fillRect(CX + 44, 202, 152, 1.2);
    ctx.save();
    ctx.translate(CX, 202.6);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#bd5f6b';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a89c8c';
    ctx.font = '19px sans-serif';
    ctx.fillText('完整结果报告 · ' + dstr, CX, 246);
    y = 292;

    /* 主人设卡（固定高度，纸感 + 光晕） */
    var heroH = 432;
    paperCard(ctx, CARD_X, y, CARD_W, heroH, CARD_R, 0.92);
    var haloY = y + 168;
    var hg = ctx.createRadialGradient(CX, haloY, 0, CX, haloY, 172);
    hg.addColorStop(0, hexRgba(t.theme[0], 0.22));
    hg.addColorStop(0.58, hexRgba(t.theme[1], 0.10));
    hg.addColorStop(1, hexRgba(t.theme[1], 0));
    ctx.fillStyle = hg;
    ctx.fillRect(CX - 172, haloY - 172, 344, 344);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a89c8c';
    ctx.font = '18px sans-serif';
    drawSpaced(ctx, '你的情感人设', CX, y + 54, 5);
    ctx.textBaseline = 'middle';
    ctx.font = '96px sans-serif';
    ctx.fillText(t.emoji, CX, haloY - 4);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#3a3129';
    ctx.font = 'bold 64px Georgia, "Songti SC", serif';
    ctx.fillText(tName(t), CX, y + 312);
    ctx.fillStyle = '#b98a56';
    ctx.font = '21px Georgia, serif';
    drawSpaced(ctx, t.en + '  ·  ' + res.pct[res.primary] + '%', CX, y + 350, 2.4);
    ctx.fillStyle = '#6f675c';
    ctx.font = '24px Georgia, "Songti SC", serif';
    ctx.fillText('「' + t.slogan + '」', CX, y + 396);
    y += heroH;

    section('主辅人设', 'TOP 3'); personas(); closeCard();
    section('十二系人设雷达', 'MOOD RADAR'); radar();
    section('综合解读', t.en + ' × ' + aux1.en);
    para('你的情感底色是' + tName(t) + '：' + t.blurb + '与此同时，' + tName(aux1) + '在你的关系里' + aux1.mix + '，' + tName(aux2) + '则让你' + aux2.mix + '。');
    para('主人设与辅人设交织，你呈现出一种独特的关系气质：' + t.mix + '，同时' + aux1.mix + '。占比越接近，两种人设的切换越频繁——它们不是矛盾，而是你在不同情境下的两副面孔。');
    section('深度画像', tName(t) + ' · ' + t.en);
    for (var m = 0; m < t.desc.length; m++) para(t.desc[m]);
    section('恋爱中的你', 'IN LOVE'); list(t.behaviors, false);
    section('你的闪光点', 'SHINE'); list(t.strengths, false);
    section('潜在雷区', 'TRAP'); list(t.pitfalls, false);
    section('恋爱指数', 'INDEX'); dims();
    section('你需要的伴侣', 'MATCH'); list(t.need, false);
    section('契合类型 TOP3', 'CHEMISTRY'); compat();
    section('成长建议', 'GROWTH'); list(t.growth, true);
    section('阅读提示','NOTE');
    para('这份报告帮助你看见更自然、更容易发挥的优势方向。结果用于自我探索，不代表能力上限，也不作为智力测验、心理诊断或职业录取依据。');
    para('时间戳：'+$('stamp').textContent);
    closeCard();

    y += 52;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b9ae9e';
    ctx.font = '17px sans-serif';
    ctx.fillText('测试结果仅供娱乐与自我觉察参考，不用于心理或医学诊断。', CX, y);
    y += 32;
    ctx.fillStyle = '#b98a56';
    ctx.font = '15px Georgia, serif';
    drawSpaced(ctx, 'THE TWELVE MOODS OF LOVE', CX, y, 3);
    return { height: y + 48, boxes: boxes };
  }

  function drawFullReport() {
    if (!state.result) return null;
    var W = 750;
    var probe = document.createElement('canvas');
    probe.width = W; probe.height = 100;
    var pctx = probe.getContext('2d');
    if (!pctx) return null;
    var m = paintReport(pctx, W);
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = m.height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var t = TYPES[state.result.primary];
    paintDiffuseBg(ctx, W, m.height, t);
    paintReport(ctx, W, m.boxes);
    return canvas;
  }

  /* ===== 保存 / 分享 ===== */
  var SAVE_MAIN = '💾 保存结果海报';
  var SAVE_SUB = '仅保存当前结果卡片，适合分享';
  var LONG_MAIN = '🖼️ 保存完整长图';
  var LONG_SUB = '保存全部分析结果、雷达与解读';

  function setBtnState(btn, busy, main, sub) {
    var m = btn.querySelector('.sa-main');
    var s = btn.querySelector('.sa-sub');
    btn.disabled = busy;
    m.textContent = busy ? '⏳ 正在生成…' : main;
    s.textContent = busy ? '内容较多，请稍候' : sub;
  }

  function saveCanvasToAlbum(canvas,btn,main,sub){
    try{
      var link=document.createElement('a');
      link.download='十二系情感人设-'+state.result.title+(btn===$('saveBtn')?'-海报':'-完整报告')+'.png';
      link.href=canvas.toDataURL('image/png');
      if(link.href==='data:,')throw new Error('图片过大');
      document.body.appendChild(link);link.click();link.remove();
      if(!admin)api('report-export',{reportId:reportId}).catch(function(){});
    }catch(e){toast('下载失败，请尝试系统浏览器或截图保存');}
    finally{state.saving=false;setBtnState(btn,false,main,sub);}
  }

  function saveResultImage(btn) {
    if (state.saving) return;
    state.saving = true;
    setBtnState(btn, true, SAVE_MAIN, SAVE_SUB);
    ensureIllus().then(function () {
      var canvas = drawShareCard();
      if (!canvas) {
        state.saving = false;
        setBtnState(btn, false, SAVE_MAIN, SAVE_SUB);
        toast('生成图片失败');
        return;
      }
      saveCanvasToAlbum(canvas, btn, SAVE_MAIN, SAVE_SUB);
    });
  }

  function saveLongImage(btn) {
    if (state.saving) return;
    var canvas = drawFullReport();
    if (!canvas) { toast('生成长图失败'); return; }
    state.saving = true;
    setBtnState(btn, true, LONG_MAIN, LONG_SUB);
    saveCanvasToAlbum(canvas, btn, LONG_MAIN, LONG_SUB);
  }

  function bind() {
    $('genderF').addEventListener('click', function () {
      state.gender = 'f';
      renderGenderSeg();
      renderTypeGrid();

      vibrate();
    });
    $('genderM').addEventListener('click', function () {
      state.gender = 'm';
      renderGenderSeg();
      renderTypeGrid();

      vibrate();
    });

    $('confirmBtn').addEventListener('click', function () {
      var q = QUESTIONS[state.idx];
      if (busy||!q.multi) return;
      var arr = Array.isArray(state.answers[state.idx]) ? state.answers[state.idx] : [];
      if (arr.length < q.multi.min) { toast('至少选 ' + q.multi.min + ' 项哦'); return; }
      vibrate();
      advance();
    });

    $('startBtn').onclick=function(){enter('quiz');};
    $('accessCode').onkeydown=function(e){if(e.key==='Enter')enter('quiz');};
    $('lookup').onclick=function(){enter('report');};
    $('backBtn').addEventListener('click', function () {
      if (busy||state.idx === 0) return;
      state.idx--;
      vibrate();
      renderQuestion();
    });

    $('saveBtn').addEventListener('click', function () { saveResultImage($('saveBtn')); });
    $('saveLongBtn').addEventListener('click', function () { saveLongImage($('saveLongBtn')); });
    $('returnBtn').textContent=admin?'返回报告管理':'返回首页';
    $('returnBtn').onclick=function(){location.assign(admin?'/admin/reports':'/love');};
  }

  async function init(){
    bind();renderGenderSeg();renderTypeGrid();
    try{
      if(location.pathname.includes('/report/'))return await report(location.pathname.split('/').filter(Boolean).pop());
      var session=await api('session?quiz=love');
      last=session.report;
      if(session.quiz){
        var btn=$('resumeBtn');
        btn.hidden=false;
        btn.textContent='继续第 '+session.quiz.cursor+' 题';
        btn.onclick=function(){enter('quiz',session.quiz);};
        if(location.pathname.startsWith('/love/quiz'))await enter('quiz',session.quiz);
      }else if(location.pathname.startsWith('/love/quiz')&&last)await report(last.reportId);
    }catch(e){toast(e.message);}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
