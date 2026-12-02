/** 每套 kit 的演示文案：卡片未给文案时的兜底，也用于样例渲染 */
export const V3_DEMO = {
  ink: {
    eyebrow: 'INK · 东方美学', title: '书香中国', subtitle: '在旧字里，重新学会慢',
    section: '一卷书香', sectionNo: '01', closing: '谢谢聆听', closingSub: 'READING · 2026',
    presenter: '主讲：麦子', date: '2026', poem: '读书破万卷', seal: '书香', footer: 'TEA & INK',
    items: ['读以致用', '由浅入深', '群书合观', '日课不辍'],
    itemNotes: ['把书里的道理落回到手上的活计，读书才不算白读。', '先立骨架再添血肉，一章一节顺着来。', '同一件事看三家说法，差异处就是真问题。', '每日二十页，比每月一本书更靠得住。'],
  },
  classic: {
    eyebrow: 'CLASSIC · 传统之美', title: '古典中国风', subtitle: '山水之间，见秩序',
    section: '春日在天涯', sectionNo: '01', closing: '敬请指正', closingSub: 'CLASSIC · 2026',
    presenter: '主讲：子佩', date: '岁次甲辰', seal: '甲辰', footer: '青绿山水',
    items: ['立意', '取势', '布白', '点睛'],
    itemNotes: ['先定一句话的主题，其余都是为它让路。', '版面要有一个明确的方向，目光才走得顺。', '留白不是空，是让重点有地方站住。', '全页只留一个最亮的点，多则乱。'],
  },
  fresh: {
    eyebrow: 'FRESH · 清新教学', title: '小清新教学课件', subtitle: '一节课，讲透一件小事',
    section: '课程设计', sectionNo: '01', closing: '谢谢聆听', closingSub: 'TEACHING · 2026',
    presenter: '主讲：林一', date: '2026.05', footer: 'GREEN LEAF', year: '2026',
    items: ['教学目标', '学情分析', '活动设计', '评价反馈'],
    itemNotes: ['一节课只解决一个真问题，目标写小一点。', '先摸清学生已经会什么，再决定从哪里起步。', '把讲解拆成三次动手，注意力才留得住。', '当堂给一次可见的反馈，比课后作业更有效。'],
  },
  water: {
    eyebrow: 'WATERCOLOR · 教育培训', title: '教育培训课件', subtitle: '把经验讲成可复用的方法',
    section: '课程结构', sectionNo: '01', closing: '谢谢', closingSub: 'TRAINING · 2026',
    presenter: '汇报人：晓风', date: '2026.06', footer: 'EDU SERIES',
    items: ['课程定位', '内容拆解', '案例设计', '效果评估'],
    itemNotes: ['先说清这门课给谁、解决什么，招生才不费劲。', '把大主题拆成六个可独立练习的小块。', '每块配一个真实案例，学员才有代入感。', '用作品而非考试来衡量学习是否发生。'],
  },
  pop: {
    eyebrow: 'HOT SALE', title: '双十一预售开启', subtitle: '狂欢节线上活动整理',
    section: '活动节奏', sectionNo: '01', closing: '立即开抢', closingSub: 'SALE · 2026',
    presenter: '策划：市场部', date: '2026', footer: 'BIG SALE', badge: 'NEW',
    items: ['预热期', '预售期', '爆发期', '返场期'],
    itemNotes: ['提前七天蓄水，把收藏和加购先做起来。', '定金膨胀加限量赠品，锁住第一批人。', '整点开抢、整点补货，制造二次进店。', '返场捡漏，把犹豫的人再捞一遍。'],
  },
  comic: {
    eyebrow: 'COMIC ISSUE', title: '潮玩市集', subtitle: '年轻人的第一场市集',
    section: '市集分区', sectionNo: '01', closing: '下期再见', closingSub: 'COMIC · 2026',
    presenter: '主办：城市青年', date: '2026', footer: 'ISSUE 01', badge: 'NEW',
    items: ['潮玩手办', '独立插画', '现场涂鸦', '二手交换'],
    itemNotes: ['限量款抽签发售，排队本身就是内容。', '插画师现场开摊，一张一张画给你。', '整面墙留给观众，谁都能画两笔。', '带一件旧物来，换一件别人的故事。'],
  },
  cute: {
    eyebrow: 'KIDS · 儿童课堂', title: '儿童教学课件', subtitle: '和小象一起认识世界',
    section: '课程内容', sectionNo: '01', closing: '下课啦', closingSub: 'KIDS · 2026',
    presenter: '老师：小满', date: '2026', footer: 'LITTLE ELEPHANT',
    items: ['认识颜色', '形状游戏', '动手拼贴', '讲个故事'],
    itemNotes: ['先玩三分钟颜色卡，把注意力收回来。', '用积木拼出今天要讲的那个形状。', '每人一张彩纸，撕出自己喜欢的样子。', '最后一起把小象送回家。'],
  },
  flow: {
    eyebrow: 'TOP-LEVEL DESIGN', title: '数据流顶层设计', subtitle: '先谋全局，再动一砖一瓦',
    section: '总体架构', sectionNo: '01', closing: '谢谢', closingSub: 'ARCHITECTURE · 2026',
    presenter: '技术架构评审', date: '2026', footer: 'DATA FLOW',
    items: ['战略层', '结构层', '实施层', '运营层'],
    itemNotes: ['定愿景与优先级，回答为什么做、先做什么。', '设计四类架构关系，把边界画清楚。', '分阶段路线图，每阶段有可验收的产出。', '用指标持续校准，架构才不是一次性的图。'],
  },
};

/** 数据页演示：每套 kit 给一份自己的指标/柱标/结论，避免八套数据页长得一模一样 */
export const V3_DATA = {
  ink: {
    unit: '单位：本 / 期',
    metrics: [{ v: '128 本', l: '年度阅读量' }, { v: '42 期', l: '读书会' }, { v: '9.6 h', l: '人均周阅读' }],
    labels: ['8', '14', '11', '19', '16', '23', '31'],
    conclusion: '结论：把读书排进日程之后，年度完成量从三成抬到了七成。',
  },
  classic: {
    unit: '单位：卷 / 幅',
    metrics: [{ v: '7 卷', l: '画论辑要' }, { v: '36 幅', l: '临摹范本' }, { v: '5 法', l: '用笔要诀' }],
    labels: ['9', '15', '12', '21', '18', '26', '34'],
    conclusion: '结论：先立骨再上色，画面的秩序才站得住。',
  },
  fresh: {
    unit: '单位：%',
    metrics: [{ v: '96%', l: '课堂参与' }, { v: '4 步', l: '教学闭环' }, { v: '28 人', l: '班额' }],
    labels: ['62%', '71%', '68%', '80%', '76%', '88%', '94%'],
    conclusion: '结论：目标写小之后，当堂达成率从六成升到九成。',
  },
  water: {
    unit: '单位：%',
    metrics: [{ v: '6 模块', l: '课程单元' }, { v: '12 例', l: '真实案例' }, { v: '87%', l: '作业完成' }],
    labels: ['54%', '66%', '61%', '74%', '70%', '82%', '87%'],
    conclusion: '结论：每块配一个真实案例，作业完成率提高了二十个百分点。',
  },
  pop: {
    unit: '单位：万元 / %',
    metrics: [{ v: '2.4 亿', l: '预售 GMV' }, { v: '68%', l: '加购转化' }, { v: '36 h', l: '爆发窗口' }],
    labels: ['1200', '2600', '2100', '3800', '3200', '4600', '5800'],
    conclusion: '结论：定金膨胀叠限量赠品，预售首日就完成了全周期目标的六成。',
  },
  comic: {
    unit: '单位：摊 / 人次',
    metrics: [{ v: '32 摊', l: '独立插画' }, { v: '4 区', l: '市集分区' }, { v: '6 千', l: '到场人次' }],
    labels: ['260', '420', '380', '610', '540', '760', '980'],
    conclusion: '结论：把“看”改成“动手”，停留时长翻了一倍。',
  },
  cute: {
    unit: '单位：分钟',
    metrics: [{ v: '12 色', l: '色彩认知' }, { v: '8 形', l: '形状游戏' }, { v: '20 分', l: '单节时长' }],
    labels: ['8', '12', '10', '15', '13', '17', '20'],
    conclusion: '结论：每 8 分钟换一次活动，注意力能撑满整节。',
  },
  flow: {
    unit: '单位：%',
    metrics: [{ v: '1.76×', l: '效率提升' }, { v: '92%', l: '任务完成率' }, { v: '24 h', l: '平均交付时长' }],
    labels: ['18%', '26%', '22%', '34%', '31%', '42%', '48%'],
    conclusion: '结论：四层架构同步推进，交付周期缩短三成。',
  },
};
