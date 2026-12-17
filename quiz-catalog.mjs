export const catalog={
 talent:{id:'talent',title:'发现你的隐藏天赋密码',shortTitle:'天赋密码',eyebrow:'十维天赋探索',summary:'发现你更自然、更容易发挥的优势。'},
 dating:{id:'dating',title:'相亲市场定位测试',shortTitle:'相亲定位',eyebrow:'关系偏好档案',summary:'梳理你的择偶排序、相处节奏和现实边界，看看怎样的关系更合拍。',features:['关系定位与理想型','底线与相处偏好','沟通脚本与观察清单']},
 city:{id:'city',title:'哪座城市适合你生活？',shortTitle:'城市生活',eyebrow:'城市生活坐标',summary:'从通勤、气候、邻里和周末方式出发，找出与你的日常更契合的中国城市。',features:['生活偏好画像','候选城市取舍','短住和实地验证计划']},
 history:{id:'history',title:'测测你和哪位历史人物相似',shortTitle:'历史人物',eyebrow:'人物行事图鉴',summary:'把你的决策习惯和行事方式，与中国历史人物的具体事迹对照。',features:['最相似的行事原型','史实对照与相似边界','把人物启发用到今天']},
 love:{id:'love',title:'十二系情感人设测试',shortTitle:'十二系情感',eyebrow:'情感人设',summary:'从日常情感反应中找到主人设与两个辅人设。'},
};
export function project(id){return Object.hasOwn(catalog,id)?catalog[id]:null;}
export const quizKeys=Object.keys(catalog);

