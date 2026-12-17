const dimensions = [
 {key:'rhythm',label:'日常节奏',kind:'scale',weight:1.1,labels:['留白和恢复','安静为主，偶尔热闹','工作与休息分段','高密度的活动'],
  reading:['你的理想日常会给临时变化和独处留出余量。住处楼下有一条能反复走的路，可能比每周都有热门活动更能增加满意度。','你愿意参与热闹的活动，但希望主动选择时段和频率。可以把工作日的舒适度和周末的可玩性分开评价。','你愿意把活动排进日程，也需要忙碌后的固定休息。优先看能从热闹地带方便回到安静住处的组合。','你愿意在一段时间里主动接触新项目和活动。试住时也要看一周连续忙碌后，是否还有可持续的恢复方式。'],
  check:'在周二和周六分别测试一条回家路线，记下晚饭、噪声和结束活动后回家的实际耗时。'},
 {key:'career',label:'工作选择',kind:'scale',weight:1.25,labels:['安排稳定可预期','兼顾稳定与成长','细分领域的机会','接触更广的项目'],
  reading:['对你而言，工作安排能否配合生活计划，很可能比岗位数量更重要。核对工作地点、现场出勤天数和下班时间，再评估城市。','你愿意为了合适的成长调整计划，也很看重长期连续性。可以分别比较同岗位的职责、上升路径和入行成本。','你更在意能不能在某一类工作里积累。先做行业和园区定位，找到三家实际招聘的单位，再画住处候选范围。','你偏向选择能反复遇到新项目、新客户或新同事的环境。把机会密度换成可验证的职位列表，避免只凭城市名气决定。'],
  check:'收集 3–5 个真实岗位，标出办公室位置、到场频率和入职条件，避免把市级产业介绍当成个人求职结果。'},
 {key:'radius',label:'活动半径',kind:'scale',weight:.8,labels:['邻里步行圈','固定轨道走廊','两三个片区互通','经常跨区切换'],
  reading:['你的满意度很依赖一小块区域能不能完成日常。挑地址时，从菜场、交通、运动和就医这些会反复用到的点看起。','如果住所和工作地能在一条走廊上，你更容易维持可预测的日常。租房时先测步行、候车和换乘的总时间。','你愿意把工作、兴趣或见朋友放在不同片区。选址重点是两个常用片区的连接是否稳定，而不是距离看起来短。','你能接受把生活铺在多个片区。也可以设一个每周的跨区上限，避免短期好奇变成长期疲劳。'],
  check:'选两个住址候选，分别在平日早晚高峰走一次门到门通勤，记录换乘、上下楼和最后一段步行。'},
 {key:'neighbors',label:'社区互动',kind:'scale',weight:.85,labels:['边界清楚','轻量搭话','小圈子有来往','熟人和街坊互动'],
  reading:['你愿意在需要时获得帮助，也需要清楚的私人边界。先感受门口有没有嘈杂活动，或楼道和公共空间能不能保留独处。','你喜欢偶尔打招呼，也能按自己的节奏生活。共享活动可以是加分项，最重要的是进退自由。','你偏好能靠几次自然相遇积累关系的环境。可以挑一个固定的运动、阅读或邻里活动，而非临时到处找人。','你希望社区里有可以持续交往的人。注意房租或房况之外，也比较当地语言习惯、活动参与方式和家人到访的便利。'],
  check:'在普通工作日晚饭前后到目标小区附近走一圈，观察下楼活动和噪声能否兼容，不凭一次热闹的白天造访下结论。'},
 {key:'scene',label:'放松场景',kind:'category',weight:1.5,labels:['旧城街巷','海岸与滨水','湖泊与山野','都市公共文化'],
  reading:['你更容易被有历史层次的街巷吸引，可以看这些地方附近是否也有买菜、交通和休息的日常路径。','你愿意用水边的开阔感恢复注意力。留心从拟住区到达岸边的真正时间，以及天气变化后还有没有替代路线。','你更容易在树木、山坡和湖水之间放松。根据自己的运动频率，区分短途可重复的自然空间和偶尔才去的远郊。','你从展览、图书馆、剧场和街区活动中获取灵感。对你来说，常去馆场是否和下班路线顺路，比城市拥有多少馆场更重要。'],
  check:'把你想保留的一项周末活动放在工作日傍晚试一次，看看它究竟能成为日常习惯，还是只能偶尔打卡。'},
 {key:'climate',label:'气候偏好',kind:'category',weight:1.65,labels:['冷暖季节分明','温暖偏湿','偏爱温和天气','接受海风与潮气'],
  reading:['你愿意按季节调整生活。试住宜覆盖你最难适应的季节，重点看室内供暖方式、窗户保温和实际通勤暴露时间。','你愿意用湿热或连雨换取冬季少一些寒意。可以在雨天实走一遍常用路线，也留意住处通风、除湿和采光。','你比较在意长期舒适和户外活动的可持续性。仍要看昼夜温差、雨季和住处的保温，别只依据短途出游的印象。','你喜欢海边的空气和空间，并能接受季节性大风或潮气的可能。看房时在阴雨或刮风日感受一下朝向、门窗和步行路线。'],
  check:'找一个天气不如预期的一天照常通勤、买菜和运动，记录最想改变的一项条件。'}
];

const byKey = Object.fromEntries(dimensions.map(dimension => [dimension.key,dimension]));
const questionBank = [
 ['rhythm','想象搬家三个月后的周三。','下班后，你想把这段时间用在哪？',[
  ['按自己的速度散步，回家留一段安静时间',0],['去看一场活动，出来还能临时和人聊聊',3],['一周约一晚，其他时间留给自己',1],['定期留两晚给兴趣班或线下聚会',2]]],
 ['scene','新家只能优先靠近一类地方。','哪种环境最值得你反复去？',[
  ['沿海岸线走，有灯塔、港口或宽阔水面',1],['在旧城小街慢慢走，转角还有老建筑',0],['下班后顺路去看展或听一场讲座',3],['有树林和坡道，能找地方坐下来',2]]],
 ['career','两份工作的收入和地点都差不多。','你会先细聊哪类岗位？',[
  ['能接触不同项目、团队和客户的岗位',3],['职责清楚、作息大体稳定的岗位',0],['有连续积累机会，也不太挤占生活的岗位',1],['能在某个细分领域中反复做深的岗位',2]]],
 ['climate','下面四种天气代价，总有一种要接受。','哪一种最容易让你和它共处？',[
  ['接受一段时间的闷热或连雨，换偏温暖的冬季',1],['接受海风、阴天或潮气，保留海边日常',3],['接受明显的冷暖变化，按季节添衣',0],['接受昼夜要加减衣物，白天总体温和',2]]],
 ['radius','看房时，最喜欢的一套不在市中心。','哪种位置你仍会考虑？',[
  ['家附近大部分日常事步行就能处理',0],['地铁或公交能直达工作的片区',1],['到两个常去片区的换乘都好安排',2],['通勤和社交各自分布在几个片区也可以',3]]],
 ['neighbors','第一次住进陌生小区。','什么会让你最早产生归属感？',[
  ['遇见会点头打个招呼，互不打扰',1],['总遇见几个熟面孔，可以互相搭把手',3],['出入方便，有让人自在独处的空间',0],['找到一两个可以固定见面的邻里小圈子',2]]],
 ['scene','周末只有半天，没有人约你。','你最可能选哪张路线图？',[
  ['挑个有展览或演出的小街区，结束后顺路吃饭',3],['去接近自然的地方走一段，有树有坡就行',2],['从沿岸步道走到能坐一会儿的水边',1],['走几条旧巷，找没留意过的店面和门牌',0]]],
 ['rhythm','在找长期住处时，你听得到街上的动静。','哪种程度你最能接受？',[
  ['周围有些动静，但进屋后要明显安静',2],['每天都热闹，只要需要时能换个地方休息',3],['晚上通常安静，有活动再去其他地方',1],['楼下和周边都尽量安静，留给休息',0]]],
 ['career','假设你得到一次异地学习或换方向的机会。','你会因为什么更愿意尝试？',[
  ['能逐步补上技能，同时保留熟悉的工作方式',1],['能稳定重复练习，不必经常调整工作地点',0],['比较多跨领域的合作，可以试错和切换',3],['当地有垂直领域的团队和学习社区',2]]],
 ['climate','计划一个不用请假的户外活动。','你更想怎么安排？',[
  ['紧一紧防风外套，沿海边走一段',3],['挑冷热合适的季节，感受树木颜色变化',0],['平常日子也能安排，备好适合温差的衣物',2],['清晨或傍晚出门，绕开闷热和短时降雨',1]]],
 ['neighbors','搬到新城市后的第一个月。','你会怎么认识更多人？',[
  ['在人群中活动可以，但主要维持自己的空间',0],['找固定的兴趣小组，慢慢建立关系',2],['参加街区活动，主动和附近的人熟悉起来',3],['遇到合适的人再聊，不给自己设社交任务',1]]],
 ['radius','同事邀请你下班后参加一次固定活动。','什么距离你比较愿意长期坚持？',[
  ['在同一条通勤路线上，稍微绕一下也行',1],['跨区的话只要能稳定控制时长，也能安排',3],['最好就在住处周围，走路可以解决',0],['工作地和住处之间再多一个常活动片区',2]]],
 ['career','回头看一个工作日结束时的感受。','哪件事最让你觉得今天值得？',[
  ['摸清一个专业问题，有持续深入的反馈',2],['一切按计划收尾，生活安排没有被打乱',0],['接到不同团队的想法，能连接成新项目',3],['完成常规工作之余，还能留一点成长时间',1]]],
 ['rhythm','城市里正好有一整周的主题活动。','你会把它放在日程里的什么位置？',[
  ['看自己的状态，最多挑一个轻松的参加',1],['多选一些想见的人和现场，晚点休息也行',3],['挑两场值得去的活动，其余保持原作息',2],['不改这周节奏，想了解时看看回顾',0]]],
 ['scene','你想在陌生城市找个长期观察的场景。','你最愿意记录什么？',[
  ['建筑、档案和街巷留下的历史变化',0],['自然步道上不同季节的植物和天色',2],['沿水的风、潮、光线和人群流动',1],['书店、展馆、公共交流空间里出现的新内容',3]]],
 ['climate','有些天气只在旅行时遇上几天，生活中则反复发生。','你愿意适应下面哪种组合？',[
  ['秋冬偏冷，季节差异明显，室内外温差大',0],['天气偏温和，但要适应雨季和早晚温差',2],['沿海天气会受风影响，湿度和体感时有变化',3],['一段较长的暖湿季节，安排活动时要看雨',1]]],
 ['radius','工作变动是搬家常见的考验。','如果办公室换了片区，你倾向怎么处理？',[
  ['比较两个常到区域的连接，找可持续中点',2],['守住住处附近的日常便利，尽量少扩大半径',0],['优先找一条直达线路，其他条件稍后再说',1],['接受几个片区来回跑，把交通纳入计划',3]]],
 ['neighbors','你想在住处周边找一家常去的小店。','什么会让你愿意常去？',[
  ['能与人聊聊天，开心时坐久一点',3],['坐着自在，无需刻意应酬',0],['店员对我有印象，偶尔招呼即可',1],['认识一两位同好，也保留独处时间',2]]],
 ['rhythm','想象只能把一天的自由时间分成三段。','你会优先保住哪类安排？',[
  ['有边界地安排一项活动，再留一段收尾时间',2],['留几段连续时间，随心所欲慢慢做事',0],['让几件有意思的事接着来，不必留很多空档',3],['一段见人、一段办事、一段真正留白',1]]],
 ['career','要把一个条件写进下一份工作的筛选标准。','你最希望优先问清哪一项？',[
  ['有没有较稳定的安排，可以提前计划生活',0],['能不能和不同公司或不同方向的人合作',3],['能否累积某个具体方向的专业优势',2],['项目有没有长期空间，忙闲能不能交替',1]]],
 ['neighbors','周末家里正好有些零碎事。','你更希望怎样借助周边的资源？',[
  ['有熟悉的邻里关系，临时有事愿意互助',3],['自己有独立解决方式，基本无需社交',0],['知道几个可靠的小店或固定联系人',2],['有容易使用的服务，需要时联系一下',1]]],
 ['radius','家、工作地点和最常去的放松地点在地图上。','你希望它们形成什么形状？',[
  ['在一条交通走廊上，随时能顺路串起来',1],['分在不同片区，各有值得去的理由',3],['尽量凑成一个小圈，步行或短程就够',0],['跨两三个片区也行，换乘少、路线明确就好',2]]],
 ['scene','在四张下班后的照片里，只能选一张。','什么场景能代表你想过的生活？',[
  ['地铁站旁有书店，步行能到剧场或展馆',3],['水岸能看到很开阔的天色，风能吹进衣袖',1],['走进一条看得见老砖和老招牌的街',0],['拐个弯就有湖、树或缓缓升高的小径',2]]],
 ['climate','如果先试住一个月，你想优先了解天气哪一面？','下面哪条比较接近你最看重的感受？',[
  ['冷暖分明，有比较清晰的季节切换',0],['高原般清爽温和，愿意为早晚温差做准备',2],['喜欢海边的风和水汽，愿意看房时避开潮处',3],['暖和的季节较长，接受雨天与潮湿的安排',1]]]
];

const questions = questionBank.map(([,scene,title,options],index) => ({
 id:index+1,type:'preference',scene,title,options:options.map(([label])=>label)
}));

// The numeric values are editorial scenarios, not official statistics or city ratings.
// The last two fields list scene and climate fits in the dimensions' option order.
const catalog = [
 {
  name:'北京',hero:'city-0',tagline:'城市机会与历史纵深并存',fit:[2.6,2.9,2.8,1, [3,0,1,3],[3,0,0,0]],
  setting:'北京有都城历史，也汇集文化、科研与国际交往资源。日常可以从博物馆讲座走到老城街巷，也能按住址选择周边公园。',
  upside:'更适合确实会利用馆场、行业交流或专业资源的人。把一个每周能重复的活动放在通勤走廊上，资源丰富就容易转化为自己的生活。',
  tradeoff:'跨片区活动会把时间花在路上。对冬季干冷敏感的话，实地记录走出地铁后还要在室外停留多久，并在不同时间看一次室内体感。',
  trial:'选择一条连接拟工作区和居住区的线路。早高峰通勤、傍晚回家、周末走一段老城，各测一次，记录哪一项你最想保留。',
  sources:[{title:'北京市人民政府 · 北京概况',url:'https://www.beijing.gov.cn/renwen/bjgk/'}]
 },
 {
  name:'上海',hero:'city-0',tagline:'街区日常与公共文化相接',fit:[2.7,2.9,2.5,1.2,[1.8,2.4,.8,3],[2,1,.4,1.1]],
  setting:'上海的金融、贸易、航运等功能与多样的街区共存，黄浦江和苏州河的滨水公共空间让部分日常步行路线可以靠水安排。',
  upside:'若你想把职业机会、公共文化和步行体验放进同一周，先比较同一个居住片区能接住其中几项。常去之处能顺路到达，比把城市名胜排进计划更实用。',
  tradeoff:'不同住址的便利程度不能互相替代。把活动安排在加班或下雨的普通工作日，看看滨水步行、学习或社交还能不能保留。',
  trial:'白天试走一段苏州河两岸公共空间，再把注意力移到拟住街区，晚上测一遍买菜、晚归和去车站的路线。',
  sources:[{title:'上海市人民政府 · 上海概览',url:'https://www.shanghai.gov.cn/shanghai/newshanghai/shgl2025.pdf'}]
 },
 {
  name:'深圳',hero:'city-0',tagline:'科技项目与滨海空间同城',fit:[3,3,2.6,.9,[.5,2.7,1.6,2.7],[.3,3,.5,1.8]],
  setting:'深圳地处珠江口东岸，同时拥有多处海湾。其城市总体规划将创新产业和开放合作空间列为重要发展方向。',
  upside:'如果跨团队协作和密集试新会给你动力，可以先在与你行业有关的片区找位置，再把海边或山边安排成真实可重复的休息时段。',
  tradeoff:'海岸和办公区并不总在同一条生活动线上。南方的暖湿和强降雨情境也值得提前体验，尤其是走到办公室的最后一段。',
  trial:'选一个目标产业片区和一处常去的湾岸，分别记录从备选住处出门到抵达的用时。用雨天再测一次，比较路线是否仍可接受。',
  sources:[{title:'深圳市规划和自然资源局 · 国土空间总体规划',url:'https://pnr.sz.gov.cn/gkmlpt/content/12/12010/post_12010898.html'},{title:'深圳市人民政府 · 地理',url:'https://www.sz.gov.cn/cn/zjsz/gl/content/post_12318788.html'}]
 },
 {
  name:'广州',hero:'city-3',tagline:'岭南街巷里的湾区日常',fit:[2.15,2.55,2.3,2.5,[2.8,1.7,.7,2.25],[.2,3,.5,1.7]],
  setting:'广州位于珠江三角洲，西关恩宁路等街段保留岭南民居和骑楼等街巷特征。当地气候总体温暖多雨。',
  upside:'如果你希望下班后还有可步行到达的餐馆、老街或经常遇见的熟面孔，可以从一段真实的生活路线开始比较广州的住址。',
  tradeoff:'参观一段老街的感受，和在周边买菜、处理生活琐事的感受会不同。要看候选房屋的通风除湿情况，也要算上雨天赶车的时间。',
  trial:'工作日晚饭前在荔湾或自己看中的街区走一圈，在附近吃一顿普通晚饭，再沿真实通勤路线回去。找一天有降雨时复测。',
  sources:[{title:'广州市文化广电旅游局 · 西关永庆坊旅游区',url:'https://wglj.gz.gov.cn/ztmb/gzhyn/ajjq/4a/content/post_8930795.html'},{title:'广州市人民政府 · 防汛防旱防风防冻应急预案',url:'https://yjglj.gz.gov.cn/zwgk/zcwj/gfxwj/content/post_9762699.html'}]
 },
 {
  name:'杭州',hero:'city-1',tagline:'城市发展沿着山水展开',fit:[1.85,2.55,1.8,1.4,[1.8,1.3,3,2.2],[2,1.15,1,.4]],
  setting:'西湖文化景观包含山水、堤岸和园林等空间。杭州的城市功能里，数字产业和现代服务业也是可以进一步调查的方向。',
  upside:'如果你喜欢工作有成长空间，但希望留一些自然景观给日常生活，杭州值得用具体园区和居住区做一次路线匹配。',
  tradeoff:'工作地点离想去的湖边或湿地有多远，需要从实际路线核算。临水风景与住处采光、安静、隔潮应分别判断。',
  trial:'依目标公司位置找两个生活片区。工作日从其中一个片区试通勤，下班后再试走一段你想反复走的水边路，看看两件事能否兼容。',
  sources:[{title:'联合国教科文组织 · 杭州西湖文化景观',url:'https://whc.unesco.org/en/list/1334'},{title:'杭州市人民政府 · 浙江自贸试验区杭州片区建设方案',url:'https://zfgb.hangzhou.gov.cn/10/105220253/t116220253054/518019.shtml'}]
 },
 {
  name:'成都',hero:'city-1',tagline:'绿道、公园与邻里日常',fit:[1,1.75,1.2,2.6,[1.45,.7,2.8,1.4],[.95,1.85,2,.4]],
  setting:'成都位于四川盆地西部。公园城市方案立足当地山水林田和既有公园体系，可以把绿道和公园作为实地比较生活圈的起点。',
  upside:'对你来说，能经常去的小公园、熟悉的餐馆和低压力的社交也许比偶尔的大型活动更能稳住日常。沿一条绿道同时看交通和社区配套。',
  tradeoff:'工作机会与休闲空间可能分布在不同片区。对阴雨天的活动安排比较敏感时，也要看附近有没有室内替代点，避免只看天气好的一天。',
  trial:'按工作地点选一对候选住处。分别试一次工作日晚归和周末绿道散步，写下想保留的那条路线在哪个住址更容易重复。',
  sources:[{title:'国家发展改革委 · 成都公园城市示范区总体方案解读',url:'https://www.ndrc.gov.cn/xwdt/ztzl/xxczhjs/ghzc/202203/t20220316_1319386.html'},{title:'国家林业和草原局 · 成都公园城市风貌',url:'https://www.forestry.gov.cn/c/www/dfdt/574362.jhtml'}]
 },
 {
  name:'青岛',hero:'city-2',tagline:'海岸、坡路和北方季节感',fit:[1.2,1.55,1.15,1.6,[1.8,3,1.5,1],[2.15,.2,.85,3]],
  setting:'青岛位于山东半岛南部，东、南面向黄海。官方自然环境介绍提到，市区受海洋调节，春季回暖较慢，冬季有偏低的气温和较大的风。',
  upside:'如果你能把看海变成每周几次的轻量习惯，青岛值得进入试住名单。找住址时，尽量确认看水的路线也照顾到买菜和交通。',
  tradeoff:'避开节假日的景点印象，比较不同朝向的干燥程度和沿线风感。习惯纯平路步行的话，也可以按坡度筛住址。',
  trial:'选一个居民区，分别在普通白天和滨海风较明显的时段走到拟常去的岸边。确定有没有一条四季都愿意走的替代路线。',
  sources:[{title:'青岛市人民政府 · 自然环境',url:'https://www.qingdao.gov.cn/yfqd/qdgk/zrhj/202009/t20200903_67.shtml'}]
 },
 {
  name:'昆明',hero:'city-1',tagline:'把自然留在平常的日子里',fit:[.45,.85,.7,1.5,[1.3,1,3,.65],[.65,.85,3,.15]],
  setting:'昆明地处低纬高原，滇池与周边山地构成一类开放的山水环境。四季偏温和是整体气候特征，具体居住体验还要看雨季、朝向和昼夜温差。',
  upside:'如果你把户外时间和波动较小的日常排在前面，可以从方便步行、晒太阳和处理日常事务的街区开始找，生活会更容易自洽。',
  tradeoff:'工作机会是否够用取决于你的细分领域和工作形式。先确认实际业务地点、出差路径和居家办公条件，再判断低密度生活是否贴合。',
  trial:'同一区域安排一天白天户外活动和一次晚归，带上可加减的衣服。分别记录日晒、雨季备选活动和社区服务位置。',
  sources:[{title:'工业和信息化部 · 昆明市情',url:'https://www.miit.gov.cn/ztzl/lszt/gjgyyxzdlxcs/csmd/art/2020/art_75133b67cb324d12b1f3c612e914e4b0.html'}]
 },
 {
  name:'西安',hero:'city-3',tagline:'住进有时间层次的街区',fit:[1.5,1.75,1.15,2,[3,.25,1.15,1.7],[3,.15,.7,0]],
  setting:'西安地处关中平原，古称长安。城墙和历史街区可用于比较你是否愿意把文化活动从周末旅游变成日常的一部分。',
  upside:'如果你在意街区的故事，又希望留一点时间给独立学习，西安的多层次历史空间可以成为新生活的观察入口。',
  tradeoff:'住在熟悉的老城步行区和住在靠近行业工作地点的片区，可能是两种不同体验。把要去的人、地点和事情连成线路之后再取舍。',
  trial:'各挑城墙内外一个住址候选，比较公共交通、买菜、安静程度和到实际工作地点的时间。冬季可能与其他季节体验不同。',
  sources:[{title:'西安市人民政府 · 建置沿革',url:'https://www.xa.gov.cn/sq/csgk/lsyg/1.html'},{title:'西安市曲江新区管理委员会 · 西安城墙',url:'https://qjxq.xa.gov.cn/zjqj/qyts/5df21c3a65cbd81235fc1bf1.html'}]
 },
 {
  name:'重庆',hero:'city-3',tagline:'山城的立体路线与江边生活',fit:[1.9,1.85,2.95,2.65,[2.15,1.5,2.25,1],[.65,2.8,.4,.4]],
  setting:'重庆位于长江上游，市区地形受丘陵、江河与高差影响。当地的湿润气候和夏季热感是需要实际体验的生活因素。',
  upside:'如果你喜欢同一段路在不同高度有不同视野，也愿意接受片区之间的差异，可以进城测试几种互补的生活方式。',
  tradeoff:'地图平面距离可能低估上坡、过江、转乘和楼层出入口的成本。带行李、推车或下雨时方便与否，都比一次夜景散步更能预判日常。',
  trial:'按真实路线去一次江边，再按备选通勤方向去楼上或坡上地址。走一遍平时会受阻的路线，试着找出电梯、遮雨与可绕行的位置。',
  sources:[{title:'重庆市人民政府 · 重庆气候',url:'https://www.cq.gov.cn/zjcq/sqgk/cqsq/202412/t20241231_14378522.html'},{title:'重庆市人民政府 · 重庆地理',url:'https://admin.cq.gov.cn/zjcq/sqgk/cqsq/202412/t20241231_14378525.html'}]
 }
];

function readPreferences(answers,bank){
 const buckets = new Map(dimensions.map(({key})=>[key,[]]));
 for (const [index,[key,,title,options]] of questionBank.entries()){
  const [answer,weight]=options[answers[index+1]];
  buckets.get(key).push({title:bank[index].title,answer:bank[index].options[answers[index+1]],weight});
 }
 return dimensions.map(dimension=>{
  const responses=buckets.get(dimension.key);
  if(dimension.kind==='scale'){
   const avg=responses.reduce((sum,answer)=>sum+answer.weight,0)/responses.length;
   return {...dimension,value:avg,index:Math.round(avg),responses};
  }
  const frequency=dimension.labels.map((_,index)=>responses.filter(answer=>answer.weight===index).length);
  const sorted=frequency.map((count,index)=>({count,index})).sort((a,b)=>b.count-a.count);
  return {...dimension,index:sorted[0].index,tied:sorted[1].count===sorted[0].count,value:frequency,responses};
 });
}

function rankCities(preferences){
 return catalog.map(candidate=>{
  const values=preferences.map(({kind,weight},index)=>{
   const characteristic=candidate.fit[index];
   // Use each choice, so opposing extremes do not mimic four moderate answers.
   // Keep 1/4 absolute fit and 3/4 fit relative to this city's equal-choice baseline.
   // The largest deviation on a four-choice 0–3 scale is 2.25; scaling by 2/3 restores 0–3.
   const fit=kind==='scale'?[0,1,2,3].map(v=>3-Math.abs(v-characteristic)):characteristic;
   const profile=preferences[index];
   const raw=profile.responses.reduce((s,r)=>s+fit[r.weight],0)/profile.responses.length;
   const baseline=fit.reduce((sum,v)=>sum+v,0)/fit.length;
   const match=raw*0.25+(1.5+(raw-baseline)*2/3)*0.75;
   return {match,weighted:match*weight};
  });
  return {...candidate,values,score:values.reduce((sum,axis)=>sum+axis.weighted,0)};
 }).sort((a,b)=>b.score-a.score);
}

function labelFor(dimension){
 return dimension.tied?'两种或更多偏好接近':dimension.labels[dimension.index];
}

function evidenceFor(dimension){
 const example=dimension.responses.find(({weight})=>weight===dimension.index)??dimension.responses[0];
 return '作答例子「'+example.answer+'」。'+dimension.check;
}

function buildReport(answers,bank=questions){
 const preferences=readPreferences(answers,bank);
 const ranked=rankCities(preferences);
 const [top,second,third]=ranked;
 const signals=top.values.map(({match},index)=>({match,profile:preferences[index]})).sort((a,b)=>b.match-a.match);
 const [firstSignal,secondSignal]=signals;
 const gap=signals.at(-1).profile;
 const climate=preferences.find(({key})=>key==='climate');
 const scene=preferences.find(({key})=>key==='scene');
 const close=top.score-second.score<1.15;
 const sources=[...new Map([top,second,third].flatMap(result=>result.sources).map(source=>[source.url,source])).values()];
 return {
  title:top.name,
  subtitle:top.tagline,
  hero:top.hero,
  metrics:[top,second,third].map(city=>({label:city.name,value:Math.round(city.score*100/preferences.reduce((sum,pref)=>sum+3*pref.weight,0)),max:100,unit:'%'})),
  highlights:[firstSignal.profile.label+'较贴合',labelFor(secondSignal.profile),close?'前两城较接近':'对照城市 · '+second.name],
  sections:[
   {title:'你的第一站',intro:close
     ?'你的前两座候选城市差距较小，可以把短期试住的验证结果放在城市顺序前面。'
     :'按这次填写的生活习惯与偏好，你在当前候选库里与这座城市的生活场景较相合。',
    entries:[{title:'为什么先看 '+top.name,text:top.setting,detail:top.upside},
     {title:'这份匹配靠什么',text:'你填写的「'+firstSignal.profile.label+'」和「'+secondSignal.profile.label+'」在这座城市的编辑画像中贴合较多。可以先找到能同时满足它们的一处居住片区，再看整座城市是否适合自己。',detail:top.tradeoff},
     {title:'最该确认的地方 · '+gap.label,text:gap.check,detail:'如果这项条件是你不会妥协的底线，可以把另外两座放到前面。城市画像只作为选址的起点。'}]},
   {title:'六个生活维度',intro:'结论来自本次选择。题目要求优先做取舍，有些偏好会随工作、同住人和生活阶段变化。',entries:preferences.map(profile=>({
    title:profile.label+' · '+labelFor(profile),
    text:profile.tied?'你在几种场景之间没有明显的一票。试住时分别安排两类不同的日常，不必为自己固定一个风格。':profile.reading[profile.index],
    detail:evidenceFor(profile)
   }))},
   {title:'另外两座值得对照',intro:'每个城市在不同维度的优势不同。用同一套通勤与生活检查表比较，才能看见差别。',entries:[second,third].map((candidate,index)=>{
    const best=candidate.values.map(({match},j)=>({match,key:preferences[j].key})).sort((a,b)=>b.match-a.match)[0].key;
    return {title:(index+2)+' · '+candidate.name+' · '+candidate.tagline,text:'它在「'+byKey[best].label+'」上与你的选择较相合。'+candidate.upside,detail:candidate.tradeoff};
   })},
   {title:'把推荐变成一段真实日常',intro:'不用立刻作决定。先把最重要的条件放进真实行程，对照一晚、一周和一个月时的体验。',entries:[
    {title:'到达前 · 排一份现实条件',text:'确定工作地点、照护范围、能承受的居住支出和最大单程时间。每个候选城市只挑两个满足这些条件的住址，比较时使用同样的标准。',detail:'如果你得先跨城往返照顾家人，先把常去交通枢纽和往返频率放进路线表。这里不推测房租、薪资或公共服务资格。'},
    {title:'第一个工作日 · 测路线',text:top.trial,detail:'记下出门时间、到达时间、临时改变的路段和一周可能发生几次。不要用一次空闲时的通勤结果代替高峰日。'},
    {title:'第二个休息日 · 实测偏好',text:'你在「'+scene.label+'」和「'+climate.label+'」上的选择是「'+labelFor(scene)+'」与「'+labelFor(climate)+'」。尽量把活动放在拟住区的普通一天，并选一次没那么理想的天气。',detail:'如果预设的休闲活动太远，换一个附近的替代点，再问自己愿不愿意每周都去。'},
    {title:'结束后 · 同一张表回看',text:'按“愿意长期保留的习惯、会慢慢消耗的条件、可以花一次调整解决的麻烦”做三栏记录。若同一个问题反复出现，优先换片区或对照'+second.name+'。',detail:'只在两边现实条件都成立时比较喜好。搬家目标可以是每周实际得到多少可支配时间和余力。'}
   ]},
   {title:'匹配怎么得出来',entries:[
    {title:'题目与城市画像',text:'本测评从日常节奏、工作选择、活动半径、社区互动、放松场景和气候偏好六方面匹配。逐题比较偏好与城市画像，综合直接匹配程度和相对四项均选时的偏好变化，减少居中选项的影响。匹配百分比仅供候选城市之间比较。城市画像根据公开资料和可体验的生活场景整理。不同区县、住址和职业会带来不同结果。'},
    {title:'这份结果怎么用',text:'候选范围为北京、上海、深圳、广州、杭州、成都、青岛、昆明、西安和重庆。报告不对全部中国城市排名。对城市气候、工作和居住制度有硬要求时，应查阅当地实际条件并优先实地核验。'}
   ]}
  ],
  sources
 };
}

export const city = {
 id:'city',theme:'city',
 title:'你本应在中国的哪个城市生活？',
 shortTitle:'中国城市生活测试',
 eyebrow:'城市漫游',
 summary:'从日常节奏、通勤半径和四季偏好出发，找到值得试住的城市与两座备选。',
 questions,
 buildReport
};


