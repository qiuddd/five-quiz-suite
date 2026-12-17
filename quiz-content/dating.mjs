const profiles = {
  direct: {
    name: '方向对齐型',
    hero: 'dating-0',
    signal: '先对齐意图，再决定投入',
    interpretation: '你会用清晰的时间安排和目标来降低猜测。比起用聊天热度判断认真程度，你更愿意先说清自己正在了解什么、目前能给出多少时间。这样的方式适合在介绍信息有限时尽早找出共同方向，也给双方保留礼貌退出的空间。',
    ideal: '能用自己的话描述当前对关系的期待，也愿意把见面计划落到具体时间。暂时没有答案的地方，对方可以诚实说不知道，并和你约好何时再谈。',
    boundary: '如果你已经表达想认真了解，对方仍多次回避意图和基本安排，可以暂停推进。给自己一个清楚的复核点，例如下一次约定能否落实，而不是不断延长等待。',
    tradeoff: '提早对齐方向有帮助，一次谈完所有未来议题却容易把初见变成问卷。先谈一项不可回避的现实，再留一个话题给真正的相处。',
    opener: '我比较喜欢先了解彼此现在想要什么。你平时是聊几次再约见，还是愿意先见一面感受一下？',
    practice: '在发送下一次邀约前，写下你真正在确认的一件事，把它变成一个开放且具体的问题。'
  },
  observe: {
    name: '稳步观察型',
    hero: 'dating-1',
    signal: '让时间和行动提供线索',
    interpretation: '你倾向从重复出现的小行动判断是否值得再见。初次遇到冷场、分别后联系不密，未必会立刻改变你的判断。等到双方经历过一次改约、一次意见不一致，再看双方的做法是否符合说过的话，会更贴近你重视的相处质地。',
    ideal: '言行一致，变动时愿意交代，也能接受一段关系由小事慢慢建立。对方可以主动靠近，同时允许你需要时间核对感受。',
    boundary: '慢一点了解需要双方知情。若对方一再催促你承诺、追问具体理由或让你为犹豫道歉，你可以说明现在的节奏并拒绝继续加速。',
    tradeoff: '等待行为证据时，你的好感可能不容易被看见。明确说「我愿意继续认识」不等于承诺关系，可以在保留节奏的同时减少另一个人的误读。',
    opener: '今天见面我觉得挺自然的。我会希望再见一次，认识得慢一点。你下周有一个方便的时段吗？',
    practice: '约一次容易安排、停留时间清楚的见面。结束后只记两件发生过的事实和一个你愿意再观察的问题。'
  },
  warm: {
    name: '对话共鸣型',
    hero: 'dating-2',
    signal: '从被听见的感觉判断靠近度',
    interpretation: '能够互相接住话题、认真听完一件事，是你愿意继续的线索。比起很快达成结论，你会在意双方是否能谈清各自的感受，也允许彼此有不同的解释。你更容易通过真实的小故事认识一个人，并从对方怎样接话了解相处是否自在。',
    ideal: '愿意听也愿意分享，能对你的经验追问一两句，也能在你不想深入时转换话题。遇到压力时，先确认你的需要，再讨论怎么做。',
    boundary: '你可以喜欢深聊，也可以为已经很私人的话题保留选择权。对方若把你的表露当成交换隐私的义务，或者用它贬低你，是可以暂停的信号。',
    tradeoff: '聊得投缘只能说明当下的互动有吸引力。约定能否兑现、分歧时会不会停下来听，是另外两条需要观察的线索。',
    opener: '我喜欢有来有回的交流。你最近有哪件小事让你觉得自己的想法被理解了？答不想谈的也没关系。',
    practice: '见面时尝试讲一个两分钟的真实例子，再观察对方是否接住重点，以及自己听对方讲时能否同样投入。'
  },
  own: {
    name: '自在共建型',
    hero: 'dating-3',
    signal: '各有空间，再商量怎样靠近',
    interpretation: '你倾向先把自己的生活维持好，再和对方决定哪些部分愿意共享。相处是否舒服，通常取决于双方能不能直接表达节奏、保留原有安排，以及在实际条件变化时共同改动规则。',
    ideal: '有自己的安排，也愿意一起讨论可落实的相处方式。理解你对独处、隐私和旧有承诺的需要，也会清楚地表达自己需要的联系频率。',
    boundary: '你可以选择不分享设备、定位或私人聊天记录。需要协商的是联系方式和安全感，而用交出隐私来换取信任可能超出你愿意接受的范围。',
    tradeoff: '给彼此空间时，可以把「现在需要独处」和「还愿意继续认识」分开说明。否则对方可能只能从联系间隔推测关系态度。',
    opener: '我平时会给自己留一些独处和原本的安排，也愿意把相处时间说清楚。你最舒服的联系频率是什么？',
    practice: '为接下来一周标出一个你想共享的时段、一个你想保留的时段，试着提前说清楚，而不是临时解释。'
  }
};

const themes = {
  pace: {
    title: '认识节奏',
    focus: '谈什么时候见面、联系频率和何时复核，比给关系设一个统一进度更具体。',
    ask: '如果我们都愿意继续认识，下周安排一次见面会不会太赶？你比较舒服的频率是什么？'
  },
  reply: {
    title: '回应与表达',
    focus: '回应偏好可以落到具体动作，例如先确认情绪、给出信息，或约定晚些时候再聊。',
    ask: '你遇到烦心事的时候，通常希望别人先听你说，还是更希望一起想办法？'
  },
  intent: {
    title: '关系意图',
    focus: '把「认真」拆成此刻愿意做的事，例如能否保持联系、是否想排他、何时再讨论下一步。',
    ask: '我目前愿意认真认识，但想在了解一些具体情况后再谈关系安排。你现在期待的是什么？'
  },
  reality: {
    title: '现实协商',
    focus: '交通、时间、预算和生活责任适合讨论可实行的做法，双方都可以提出调整或拒绝。',
    ask: '如果我们两个都忙，本周哪些时间适合见？有哪种安排会让你觉得负担太大？'
  },
  boundary: {
    title: '私人边界',
    focus: '区分你可以分享的内容、暂时不愿分享的内容，以及必须经过你明确同意的事项。',
    ask: '我暂时不想分享这部分信息。你想知道的是哪方面？如果合适，我们可以换一种聊法。'
  },
  repair: {
    title: '分歧修复',
    focus: '在分歧里先把实际发生的事说清楚，再判断何时讨论、是否需要暂停和谁来落实变化。',
    ask: '刚才这件事我和你的理解不太一样。我需要缓一会儿，晚一点我们把具体发生的事说清楚，可以吗？'
  },
  family: {
    title: '家庭与外界参与',
    focus: '把通知家人、让家人提供意见和由双方作决定分开谈，避免把介绍人的热情当成双方的共识。',
    ask: '我们目前的相处情况，你希望哪些先只在我们之间，哪些可以告诉家里？'
  },
  follow: {
    title: '见面后的判断',
    focus: '复盘时把已经发生的行为和自己的推测分开。还没看到的信息，可以留给下一次自然验证。',
    ask: '我想说说这次相处里我觉得舒服的地方，也想确认下一次见面是我们都愿意的。你怎么想？'
  }
};

// The position of each preference is deliberately varied. Every scene offers one of each.
const rows = [
  ['pace', '第一次收到朋友介绍', '对方问你最近有没有空，你倾向怎么接？', [
    ['direct', '直接给出两个可见面的时段'],
    ['warm', '先聊一件最近开心的小事，看看彼此怎么接话'],
    ['observe', '先保持几天正常联系，看是否自然想见面'],
    ['own', '说明我平常的安排，再找双方都方便的方式']
  ]],
  ['reply', '忙了一天后发出一条消息', '哪种回复更让你愿意继续说下去？', [
    ['warm', '听出我最在乎的部分，再多问一句'],
    ['observe', '说晚一点再回，随后真的回来接上话题'],
    ['own', '先问我现在想独处，还是想有人陪'],
    ['direct', '直接说什么时候方便听，免得彼此猜']
  ]],
  ['intent', '刚开始认识一个人', '你希望什么时候谈相处理解与意图？', [
    ['observe', '先见几次，等双方都愿意投入再谈'],
    ['direct', '尽早说清现在想不想认真认识'],
    ['own', '先说明自己的节奏，时间到了自然协商'],
    ['warm', '当彼此愿意聊真实需要时，自然说起']
  ]],
  ['reality', '住得较远，见面要换乘', '你想先确认哪件事？', [
    ['own', '双方能不能保留原有的周末安排'],
    ['warm', '聊聊彼此在这种安排下最担心的地方'],
    ['direct', '能否先定好次数、地点或交替方式'],
    ['observe', '先实际走一趟，看看门到门的负担']
  ]],
  ['boundary', '对方想知道你住在哪个小区', '如果你暂时不想说，会怎么做？', [
    ['direct', '直接说明暂时只分享大致区域'],
    ['own', '说明地址属于私人范围，约会另选方便的公共地点'],
    ['warm', '先问为什么想知道，把约见和私人地址分开谈'],
    ['observe', '先提供有助见面的信息，等熟悉后决定是否分享']
  ]],
  ['repair', '见面前半小时突然取消', '给对方一次解释的机会时，你更看重什么？', [
    ['observe', '对方之后能落实替代安排，而不是只口头说改天'],
    ['warm', '对方能听到这次临时变化对我的影响'],
    ['direct', '对方主动说清原因，并给出备选时间'],
    ['own', '对方尊重我不立刻决定是否改约']
  ]],
  ['family', '介绍人追问见面进展', '你通常希望如何回？', [
    ['warm', '感谢关心，也解释现在需要一点相处空间'],
    ['observe', '等双方多接触几次，再分享阶段性的结果'],
    ['own', '先跟对方商量哪些情况可以对外讲'],
    ['direct', '简单说清还在了解，并给出下次更新的时间']
  ]],
  ['follow', '第一次见面结束', '你最想先回顾哪一部分？', [
    ['own', '和对方在一起时，我还能不能自然地做自己'],
    ['direct', '双方现在想要的关系方向是否大致相同'],
    ['warm', '我说重要的事时，对方有听进去吗'],
    ['observe', '我们说过的事里，有哪些已经落实']
  ]],
  ['pace', '只见过一次，却每天都收到很长的消息', '你觉得更舒服的下一步是？', [
    ['warm', '把联系转向更有来有回、可以慢慢谈的话题'],
    ['own', '说清我能投入的时间，保留不聊天的时段'],
    ['observe', '先维持轻量联系，再看当面相处是否也自然'],
    ['direct', '直接问对方想按什么频率继续认识']
  ]],
  ['reply', '你正因为工作受挫而难过', '你愿意怎样把需求告诉对方？', [
    ['observe', '先讲一件不太私人的事，看对方怎样回应'],
    ['direct', '明确告诉对方现在只需要听十分钟'],
    ['warm', '讲讲心情，也问对方最近有没有类似经历'],
    ['own', '先独处恢复，准备好后再决定要不要聊']
  ]],
  ['intent', '双方见了三次，对方仍称呼你为朋友', '你更愿意怎样理解现在的关系？', [
    ['direct', '直接问双方现在如何看待这段相处'],
    ['observe', '再看看联系和邀约是否一直是双向的'],
    ['warm', '从各自相处时的感受谈起，再讨论期待'],
    ['own', '先明确自己想不想推进，再表达能接受的安排']
  ]],
  ['reality', '两个人常在相反的时段休假', '你更想试哪种办法？', [
    ['observe', '先试一周短见面，看做起来会不会太累'],
    ['own', '找重叠时间，尽量不取消双方的固定休息'],
    ['direct', '把两周的可用时段列出来，定一个可调整方案'],
    ['warm', '先问彼此最舍不得放掉的安排，再一起选']
  ]],
  ['boundary', '对方想在社交平台发你们的合照', '你最希望双方先做什么？', [
    ['own', '互相确认是否愿意公开、能公开到哪里'],
    ['warm', '先说说这张照片对彼此分别意味着什么'],
    ['observe', '先私下留着，等熟悉后再决定要不要公开'],
    ['direct', '直接说目前是否同意，并约定今后如何处理']
  ]],
  ['repair', '一条消息让双方误会了语气', '你最自然的处理方式是？', [
    ['warm', '说说各自读出了什么，听听对方当时的感受'],
    ['direct', '先核对原意，再约一个合适的通话时间'],
    ['own', '先暂停消息，说明什么时候能回来谈'],
    ['observe', '确认一次后，再看现实互动里是否反复出现']
  ]],
  ['family', '家人建议你加快相处进度', '你希望怎么回应？', [
    ['direct', '说明自己目前的计划，并约好下次再谈的时间'],
    ['own', '听取意见，但明确推进时间由相处双方决定'],
    ['observe', '暂不改时间表，用后续相处结果回应关心'],
    ['warm', '先听家人具体担忧什么，再说明自己的体验']
  ]],
  ['follow', '两次见面的感受有些不一致', '在决定要不要再见前，你会先做什么？', [
    ['observe', '回想有哪些具体行为持续、哪些只发生一次'],
    ['warm', '找出最自在和最难受的各一个瞬间'],
    ['direct', '列出一个必须澄清的疑问，下一次直接问'],
    ['own', '判断第三次见面是否还能按我舒服的方式安排']
  ]],
  ['pace', '对方提出下次见面要花一整天', '你更愿意怎么安排？', [
    ['own', '说明自己想保留半天，另外约一个短活动'],
    ['observe', '先约容易结束的一段时间，舒服再延长'],
    ['warm', '挑一项能边做边聊天的活动，优先看相处感受'],
    ['direct', '提前确定开始、结束时间和活动内容']
  ]],
  ['reply', '你们分享一件最近在意的事', '你觉得最自然的交流是什么样？', [
    ['direct', '双方说清想被倾听还是需要一起出主意'],
    ['own', '聊多少可以各自决定，允许跳过话题'],
    ['warm', '从细节接话，双方都有机会说自己的经历'],
    ['observe', '不求一晚聊深，后面还能接得上细节']
  ]],
  ['intent', '对方提到希望尽快确定关系', '你会先谈哪件事？', [
    ['observe', '先说还想多看几次彼此的日常做法'],
    ['warm', '问问双方此刻喜欢和担心的分别是什么'],
    ['direct', '确认「确定关系」对我们各自意味着什么'],
    ['own', '说明自己愿意接受和暂时未准备好接受的安排']
  ]],
  ['reality', '第一次约会时消费方式不同', '你更愿意怎样处理？', [
    ['warm', '先问对方怎么想，让彼此都能自在说出想法'],
    ['direct', '当面说清这次怎样分，下次可以再协商'],
    ['own', '明确自己舒服的花费范围，另提一个轻松计划'],
    ['observe', '先按双方都能接受的方式做一次，再看是否适合']
  ]],
  ['boundary', '认识不久，对方希望通话到很晚', '你会怎样回应？', [
    ['observe', '试看约一个双方都能兑现的短时段'],
    ['own', '说明我需要留出睡前和独处时间'],
    ['direct', '明确今天不能聊到那么晚，提出另一个时间'],
    ['warm', '说我也喜欢聊天，这次不方便，改天再接话题']
  ]],
  ['repair', '你们对下次活动意见不同', '你更愿意从哪里开始谈？', [
    ['direct', '先摆明各自优先的是时间、地点还是活动内容'],
    ['warm', '分别讲讲为什么想选这个活动，再找共同点'],
    ['observe', '轮流选一次，用真实体验比较'],
    ['own', '可以各做各的，再另挑一天做都愿意的事']
  ]],
  ['family', '对方提议见朋友或家人', '答应之前，你更想确认什么？', [
    ['warm', '这种见面对对方意味着什么，双方感受是否一致'],
    ['own', '我是否愿意，现场有哪些情况可以拒绝'],
    ['direct', '见面目的、参与者和双方该如何介绍彼此'],
    ['observe', '双方已有的相处是否够稳定，可以再添一个场景']
  ]],
  ['follow', '聊得好但见面的节奏不太舒服', '你更倾向于做什么？', [
    ['own', '把自己舒服的联系方式说清楚，再决定要不要继续'],
    ['observe', '改一次见面方式，观察实际体验有无改善'],
    ['warm', '交流双方各自最舒服和最不舒服的一个环节'],
    ['direct', '确认对方是否愿意调整一条具体安排']
  ]]
];

const sources = [
  {title:'Joel 等（2020）｜43 组纵向伴侣数据中的关系质量相关因素',url:'https://doi.org/10.1073/pnas.1917036117'},
  {title:'Rusbult 等（1998）｜关系承诺、满意度与投资模型',url:'https://doi.org/10.1111/j.1475-6811.1998.tb00177.x'},
  {title:'Laurenceau 等（1998）｜自我表露、对方回应与亲密互动',url:'https://doi.org/10.1037/0022-3514.74.5.1238'}
];

const questions = rows.map(([theme, scene, title, options], index) => ({
  id:index+1, type:'preference', scene:themes[theme].title + ' · ' + scene, title, options:options.map(([, label])=>label)
}));

function buildReport(answers,bank=questions) {
  const selections = rows.map(([theme, scene, title, options], index)=>{
    const [key, label] = options[answers[index+1]];
    return {theme, scene:bank[index].scene, title:bank[index].title, key, label:bank[index].options[answers[index+1]]};
  });
  const counts = Object.fromEntries(Object.keys(profiles).map(key=>[key,0]));
  for (const {key} of selections) counts[key]++;
  const [first,second] = Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
  const lead = profiles[first];
  const support = profiles[second];
  const close = counts[first]-counts[second]<=1;
  const examples = selections.filter(item=>item.key===first);
  const secondExamples = selections.filter(item=>item.key===second);
  const representative = theme=>selections.filter(item=>item.theme===theme).sort((a,b)=>counts[b.key]-counts[a.key])[0];
  const voice = item=>`面对「${item.scene}」，你选择了「${item.label}」。`;
  const evidence = (item, index)=>({title:`线索 ${index+1} · ${themes[item.theme].title}`,text:voice(item),detail:themes[item.theme].focus});
  const keyTopics = ['intent','reality','boundary','family'];
  const questionsToAsk = ['pace','reply','repair'].map(key=>{
    const selected = representative(key);
    return {title:themes[key].title,text:themes[key].ask,detail:voice(selected)};
  });

  return {
    title:close?'双线探索者':lead.name,
    subtitle:close?`你在「${lead.name}」和「${support.name}」的选项之间来回切换。`:`你更常${lead.signal}，也会用「${support.name}」的方式补充判断。`,
    hero:lead.hero,
    metrics:[first,second].map(key=>({label:key===first?lead.name:support.name,value:counts[key],max:questions.length,unit:' 次'})),
    highlights:[lead.signal,support.signal,close?'前两种偏好接近':'8 个相处议题'],
    sections:[
      {
        title:'你的相处定位', intro:'把「定位」理解成你在不同相处阶段里会优先确认什么。选中次数来自本次作答。',
        entries:[
          {title:lead.name,text:lead.interpretation,detail:`对应选项出现 ${counts[first]} 次，共 ${questions.length} 道题。`},
          {title:support.name,text:support.interpretation,detail:close?`对应选项出现 ${counts[second]} 次。两种偏好接近，读报告时适合并列参考。`:`对应选项出现 ${counts[second]} 次。你也可以回看在哪些情境下更愿意用这种方式。`},
          {title:'两种方式怎样一起用',text:lead.tradeoff,detail:support.practice}
        ]
      },
      {
        title:'这些判断从哪里来', intro:'看看这些具体场景是否符合现实里的你。场景变化后换一种做法，也有价值。',
        entries:[...examples.slice(0,3),...secondExamples.slice(0,1)].map(evidence)
      },
      {
        title:'八个相处议题',
        entries:Object.entries(themes).map(([key,data])=>{
          const votes=selections.filter(item=>item.theme===key);
          return {title:data.title,text:votes.map(voice).join(''),detail:data.focus};
        })
      },
      {
        title:'你可能愿意继续了解怎样的人',
        entries:[
          {title:'首要观察',text:lead.ideal,detail:lead.practice},
          {title:'补充观察',text:support.ideal,detail:support.practice},
          {title:'温度和行动分开看',text:'聊得舒服、双方愿意再见、实际安排可行，是三种不同的线索。给下一次见面选一个想确认的问题，结束后记下发生的事，留出继续了解和停止推进两种选择。'}
        ]
      },
      {
        title:'把底线变成能沟通的约定',
        entries:[
          {title:lead.name+'的节奏提醒',text:lead.boundary,detail:lead.opener},
          ...keyTopics.map(key=>{
            const selected=representative(key);
            return {title:themes[key].title,text:themes[key].focus,detail:`${voice(selected)} 可以试着说：「${themes[key].ask}」`};
          })
        ]
      },
      {
        title:'三句可以直接说的话',
        intro:'挑适合此刻的那一句，也给对方留出回答或拒绝的空间。',
        entries:questionsToAsk
      },
      {
        title:'接下来两次接触怎么安排',
        entries:[
          {title:'发出邀请前',text:lead.practice,detail:'把见面安排控制在双方都能承受的范围。忙、远、费用不便时，改时间或活动也能继续了解。'},
          {title:'第一次见面后',text:support.practice,detail:`可以按你在「${themes.follow.title}」上的选择复盘：${representative('follow').label}。`},
          {title:'第二次见面时',text:'挑一个上次还没有证据的问题，只聊一项就好。问完也给对方提问的机会，之后看双方有没有说到做到。',detail:'没有想继续的意愿时，可以礼貌直接地表达：「谢谢你今天的时间，我想停在这里，祝你接下来顺利。」'}
        ]
      },
      {
        title:'结果怎么读',
        entries:[
          {title:'出题参考',text:'纵向伴侣研究把投入、欣赏、回应与分歧列为值得追踪的互动线索。我们把这些主题转成中文相亲情境，选项和判读规则由本测评编写。'},
          {title:'你的本次答案如何汇总',text:`本测评把选项汇成四种常见相处取向。你本次的选择为：${Object.entries(counts).map(([key,n])=>profiles[key].name+' '+n+' 次').join('、')}。这是一份用于练习表达和观察的自述记录。`}
        ]
      }
    ],
    sources
  };
}

export const dating = {
  id:'dating',
  theme:'dating',
  title:'相亲市场定位测试',
  shortTitle:'你的相亲定位',
  eyebrow:'关系探索 · 24 道情境题',
  summary:'从聊天、见面到现实安排，找出你更舒服的相处节奏。报告包含择偶画像、边界提醒和可直接使用的沟通例句。',
  questions,
  buildReport
};
