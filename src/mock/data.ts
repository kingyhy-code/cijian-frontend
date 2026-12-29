/**
 * 演示用静态数据源（内存态，页面内的增删改会实时反映，刷新后重置）
 * 覆盖模块：书库 / 灵感广场 / 作品详情与互动 / 个人空间 / 搜索 / 后台管理 / 通知私信 / 草稿
 * 真实后端模块（认证、用户、Agent、AI）不走此文件，见 index.ts 白名单
 */

// ---- 内部数据结构 ----

export interface MockUser {
  id: number
  username: string
  nickname: string
  bio: string | null
  avatarUrl: string | null
  status: number // 1 正常 2 禁用
  role: string
  email: string
  createdAt: string
}

export interface MockWork {
  id: number
  title: string
  summary: string | null
  content: string
  coverUrl: string | null
  isInspiration: number
  isMasterpiece: number
  source?: string // USER / AI_GENERATED（AI 帮写生成，前端展示「AI 生成」角标）
  originalAuthor: string | null
  country: string | null
  inspirationFrom: number | null
  topicId: number | null
  topicName: string | null
  tagNames: string[]
  viewCount: number
  likeCount: number
  commentCount: number
  collectCount: number
  inspirationRefCount: number
  status: number // 0 待审 1 已发布 2 已驳回 3 草稿
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  authorId: number
  rejectReason?: string
}

export interface MockComment {
  id: number
  workId: number
  userId: number
  parentId: number
  content: string
  likeCount: number
  status: number
  createdAt: string
}

export interface MockAnnotation {
  id: number
  workId: number
  userId: number
  sentenceIndex: number
  content: string
  likeCount: number
  createdAt: string
}

export interface MockNotification {
  id: number
  senderId: number
  senderName: string
  senderAvatar: string | null
  type: string
  targetType: string | null
  targetId: number | null
  content: string
  isRead: number
  createdAt: string
}

export interface MockConversation {
  id: number
  otherUserId: number
  lastMessage: string
  lastMessageAt: string
  unreadCount: number
}

export interface MockMessage {
  id: number
  conversationId: number
  senderId: number
  content: string
  isRead: number
  createdAt: string
}

// ---- 时间工具 ----

function daysAgo(n: number, hour = 10, minute = 30): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

// ---- 用户 ----

export const users: MockUser[] = [
  { id: 1, username: 'xieyunzhou', nickname: '谢云舟', bio: '在字句之间，寻找自己的渡口。', avatarUrl: null, status: 1, role: 'USER', email: 'xieyunzhou@cijian.com', createdAt: daysAgo(180) },
  { id: 2, username: 'morann', nickname: '墨染', bio: '笔落惊风雨，诗成泣鬼神。', avatarUrl: null, status: 1, role: 'USER', email: 'morann@cijian.com', createdAt: daysAgo(170) },
  { id: 3, username: 'suwanqing', nickname: '苏晚晴', bio: '晚来天欲雪，能饮一杯无。', avatarUrl: null, status: 1, role: 'USER', email: 'suwanqing@cijian.com', createdAt: daysAgo(160) },
  { id: 4, username: 'cheguyan', nickname: '陈孤雁', bio: '写诗的人，先学会流浪。', avatarUrl: null, status: 1, role: 'USER', email: 'cheguyan@cijian.com', createdAt: daysAgo(150) },
  { id: 5, username: 'linjianshan', nickname: '林见山', bio: '行到水穷处，坐看云起时。', avatarUrl: null, status: 1, role: 'USER', email: 'linjianshan@cijian.com', createdAt: daysAgo(140) },
  { id: 6, username: 'gunian', nickname: '顾念安', bio: '把日子过成诗。', avatarUrl: null, status: 1, role: 'USER', email: 'gunian@cijian.com', createdAt: daysAgo(120) },
  { id: 7, username: 'bailuzhou', nickname: '白鹭洲', bio: '汀上白沙看不尽。', avatarUrl: null, status: 1, role: 'USER', email: 'bailuzhou@cijian.com', createdAt: daysAgo(100) },
  { id: 8, username: 'ahe', nickname: '阿禾', bio: '田园将芜胡不归。', avatarUrl: null, status: 1, role: 'USER', email: 'ahe@cijian.com', createdAt: daysAgo(90) },
  { id: 9, username: 'zhoushiguang', nickname: '周拾光', bio: '拾一点光，写一寸诗。', avatarUrl: null, status: 1, role: 'USER', email: 'zhoushiguang@cijian.com', createdAt: daysAgo(60) },
  { id: 10, username: 'jiumengke', nickname: '旧梦客', bio: '', avatarUrl: null, status: 2, role: 'USER', email: 'jiumengke@cijian.com', createdAt: daysAgo(45) },
  { id: 11, username: 'youke520', nickname: '游客520', bio: '', avatarUrl: null, status: 2, role: 'USER', email: 'youke520@cijian.com', createdAt: daysAgo(30) },
  { id: 12, username: 'admin', nickname: '慈简管理员', bio: '平台管理员', avatarUrl: null, status: 1, role: 'ADMIN', email: 'admin@cijian.com', createdAt: daysAgo(200) },
]

// ---- 话题 ----

export const topics = [
  { id: 1, name: '春日物语', description: '写下你与春天的相遇', coverUrl: null, workCount: 42 },
  { id: 2, name: '月夜无边', description: '月亮是所有诗人的故乡', coverUrl: null, workCount: 36 },
  { id: 3, name: '乡愁四韵', description: '离乡越远，乡愁越近', coverUrl: null, workCount: 28 },
  { id: 4, name: '山水行吟', description: '仁者乐山，智者乐水', coverUrl: null, workCount: 31 },
]

// ---- 标签 ----

export const tags = [
  { id: 1, name: '抒情', useCount: 30 },
  { id: 2, name: '婉约', useCount: 18 },
  { id: 3, name: '豪放', useCount: 12 },
  { id: 4, name: '田园', useCount: 9 },
  { id: 5, name: '现代诗', useCount: 22 },
  { id: 6, name: '咏物', useCount: 7 },
  { id: 7, name: '边塞', useCount: 5 },
  { id: 8, name: '哲思', useCount: 11 },
]

// ---- 作品（UGC + 名家收录混存于同一作品流） ----

export const works: MockWork[] = [
  {
    id: 101, title: '春夜听雨', summary: '一场夜雨，把春天说给了屋檐听。',
    content: '雨脚轻轻，踏过瓦檐的脊背\n每一滴，都是春天没说出口的话\n\n泥土在黑暗里翻身\n种子听见了自己的名字\n\n灯下的我，像一封等待投递的信\n被这场雨，慢慢泡软了心事',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 1, topicName: '春日物语', tagNames: ['田园', '抒情'],
    viewCount: 328, likeCount: 56, commentCount: 3, collectCount: 18, inspirationRefCount: 2,
    status: 1, publishedAt: daysAgo(12), createdAt: daysAgo(12), updatedAt: daysAgo(12), authorId: 2,
  },
  {
    id: 102, title: '月落乌堤', summary: '月亮沉进湖里，像一枚没寄出的邮票。',
    content: '月亮落进乌堤的湖心\n涟漪一圈圈，把光推给岸边\n\n我数着水里的碎银\n一半喂了鱼，一半还给了夜\n\n若有归人问路\n就指着那枚湿了的月亮',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 2, topicName: '月夜无边', tagNames: ['婉约'],
    viewCount: 256, likeCount: 41, commentCount: 2, collectCount: 12, inspirationRefCount: 1,
    status: 1, publishedAt: daysAgo(9), createdAt: daysAgo(9), updatedAt: daysAgo(9), authorId: 3,
  },
  {
    id: 103, title: '归乡辞', summary: '故乡是一枚倒着走的钟。',
    content: '火车把平原折叠又展开\n每一站，都倒掉一点乡音\n\n村口的槐树老了\n它记得我，比我记得它更多\n\n母亲的白发是新的\n其余的一切，都旧得刚刚好',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 3, topicName: '乡愁四韵', tagNames: ['抒情'],
    viewCount: 412, likeCount: 73, commentCount: 1, collectCount: 25, inspirationRefCount: 3,
    status: 1, publishedAt: daysAgo(7), createdAt: daysAgo(7), updatedAt: daysAgo(7), authorId: 4,
  },
  {
    id: 104, title: '山行偶记', summary: '山路替我把烦恼一节一节抬走。',
    content: '石阶向上，苔痕向下\n我把自己交给一条路的耐心\n\n风从峡谷里来\n捎走了半身的疲惫\n\n山顶不承诺什么\n它只是安静地，比云高一点',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 4, topicName: '山水行吟', tagNames: ['田园', '哲思'],
    viewCount: 189, likeCount: 34, commentCount: 0, collectCount: 9, inspirationRefCount: 0,
    status: 1, publishedAt: daysAgo(6), createdAt: daysAgo(6), updatedAt: daysAgo(6), authorId: 5,
  },
  {
    id: 105, title: '旧信', summary: '抽屉深处，一封没有寄出的信。',
    content: '信纸黄了，字迹没有\n那些称呼还站在原地\n像等末班车的人\n\n邮票是那时候的月亮\n一直没涨价\n\n我终于没有把它寄出去\n有些话说给抽屉听，就够了',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 3, topicName: '乡愁四韵', tagNames: ['现代诗', '抒情'],
    viewCount: 356, likeCount: 62, commentCount: 0, collectCount: 20, inspirationRefCount: 1,
    status: 1, source: 'AI_GENERATED', publishedAt: daysAgo(5), createdAt: daysAgo(5), updatedAt: daysAgo(5), authorId: 6,
  },
  {
    id: 106, title: '听雪', summary: '雪落下的声音，是世界最轻的心跳。',
    content: '雪来的时候，不用开门\n它自己会找到每一扇窗\n\n松枝弯下腰\n替大地收下这封白信\n\n我屏住呼吸\n怕惊动了这满世界的安静',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 1, topicName: '春日物语', tagNames: ['婉约', '咏物'],
    viewCount: 275, likeCount: 48, commentCount: 0, collectCount: 15, inspirationRefCount: 1,
    status: 1, publishedAt: daysAgo(4), createdAt: daysAgo(4), updatedAt: daysAgo(4), authorId: 2,
  },
  {
    id: 107, title: '檐下', summary: '燕子回来了，旧巢添了新泥。',
    content: '檐下的巢，空了一年\n燕子衔着春天回来了\n\n它们不问旧事\n只管把新泥垒在旧梦上\n\n我坐在门槛上\n学着它们，把日子过成动词',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 1, topicName: '春日物语', tagNames: ['田园'],
    viewCount: 143, likeCount: 27, commentCount: 0, collectCount: 6, inspirationRefCount: 0,
    status: 1, publishedAt: daysAgo(3), createdAt: daysAgo(3), updatedAt: daysAgo(3), authorId: 7,
  },
  {
    id: 108, title: '麦浪', summary: '五月的田野，风是唯一的诗人。',
    content: '风一吹，麦田就翻开自己的书页\n每一株麦子，都是一行押了光的韵\n\n父亲站在田埂上\n像一枚朴素的标点\n\n丰收还在路上\n香气已经先到了',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 1, topicName: '春日物语', tagNames: ['田园', '抒情'],
    viewCount: 198, likeCount: 39, commentCount: 0, collectCount: 8, inspirationRefCount: 0,
    status: 1, publishedAt: daysAgo(3), createdAt: daysAgo(3), updatedAt: daysAgo(3), authorId: 8,
  },
  {
    id: 109, title: '渡口', summary: '所有的河流，都记得离别的形状。',
    content: '渡口的老船工\n把一生摇成了来回\n\n水面上漂着夕阳\n像一枚烧红的印章\n\n我在这岸写诗\n你在那岸，成了诗里的字',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: 4, topicName: '山水行吟', tagNames: ['抒情', '哲思'],
    viewCount: 301, likeCount: 52, commentCount: 0, collectCount: 14, inspirationRefCount: 2,
    status: 1, publishedAt: daysAgo(2), createdAt: daysAgo(2), updatedAt: daysAgo(2), authorId: 4,
  },
  {
    id: 110, title: '霓虹与蝉', summary: '城市睡去之后，蝉声接管了夜晚。',
    content: '霓虹熄灭的时候\n蝉声就从树冠里涨起来\n\n一浪一浪，漫过天桥\n漫过便利店的白光\n\n这座城市的失眠者啊\n都在蝉声里，认领了自己的童年',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['现代诗'],
    viewCount: 687, likeCount: 108, commentCount: 2, collectCount: 33, inspirationRefCount: 5,
    status: 1, source: 'AI_GENERATED', publishedAt: daysAgo(1), createdAt: daysAgo(1), updatedAt: daysAgo(1), authorId: 9,
  },
  {
    id: 111, title: '灵感：关于桥的十三个比喻', summary: '桥是河流的逗号，是两岸握了千年的手。',
    content: '桥是河流的逗号\n是两岸握了千年的手\n是月亮在水里的拐杖\n\n（记录一则灵感，期待与更多创作者碰撞）',
    coverUrl: null, isInspiration: 1, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['现代诗', '哲思'],
    viewCount: 154, likeCount: 36, commentCount: 0, collectCount: 11, inspirationRefCount: 4,
    status: 1, publishedAt: daysAgo(1), createdAt: daysAgo(1), updatedAt: daysAgo(1), authorId: 2,
  },
  // ---- 名家书库（isMasterpiece = 1） ----
  {
    id: 201, title: '静夜思', summary: '千年的月光，落在每个游子的窗前。',
    content: '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。',
    coverUrl: null, isInspiration: 0, isMasterpiece: 1, originalAuthor: '李白', country: '中国',
    inspirationFrom: null, topicId: 2, topicName: '月夜无边', tagNames: ['抒情'],
    viewCount: 1520, likeCount: 321, commentCount: 0, collectCount: 96, inspirationRefCount: 12,
    status: 1, publishedAt: daysAgo(200), createdAt: daysAgo(200), updatedAt: daysAgo(200), authorId: 12,
  },
  {
    id: 202, title: '水调歌头·明月几时有', summary: '但愿人长久，千里共婵娟。',
    content: '明月几时有？把酒问青天。\n不知天上宫阙，今夕是何年。\n我欲乘风归去，又恐琼楼玉宇，高处不胜寒。\n起舞弄清影，何似在人间。\n\n转朱阁，低绮户，照无眠。\n不应有恨，何事长向别时圆？\n人有悲欢离合，月有阴晴圆缺，此事古难全。\n但愿人长久，千里共婵娟。',
    coverUrl: null, isInspiration: 0, isMasterpiece: 1, originalAuthor: '苏轼', country: '中国',
    inspirationFrom: null, topicId: 2, topicName: '月夜无边', tagNames: ['豪放', '抒情'],
    viewCount: 2380, likeCount: 512, commentCount: 0, collectCount: 187, inspirationRefCount: 18,
    status: 1, publishedAt: daysAgo(200), createdAt: daysAgo(200), updatedAt: daysAgo(200), authorId: 12,
  },
  {
    id: 203, title: '将进酒（节选）', summary: '人生得意须尽欢，莫使金樽空对月。',
    content: '君不见黄河之水天上来，奔流到海不复回。\n君不见高堂明镜悲白发，朝如青丝暮成雪。\n人生得意须尽欢，莫使金樽空对月。\n天生我材必有用，千金散尽还复来。',
    coverUrl: null, isInspiration: 0, isMasterpiece: 1, originalAuthor: '李白', country: '中国',
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['豪放'],
    viewCount: 1890, likeCount: 433, commentCount: 0, collectCount: 142, inspirationRefCount: 9,
    status: 1, publishedAt: daysAgo(198), createdAt: daysAgo(198), updatedAt: daysAgo(198), authorId: 12,
  },
  {
    id: 204, title: '我像一朵云孤独地飘荡', summary: '华兹华斯与水仙的相遇。',
    content: '我像一朵云孤独地飘荡\n飘过山谷，飘过山冈\n忽然我看见一群水仙\n金色的，在树下在湖畔\n\n它们开在湖边，开在树下\n在微风中快乐地摇摆\n\n（William Wordsworth · 飞白 译）',
    coverUrl: null, isInspiration: 0, isMasterpiece: 1, originalAuthor: '威廉·华兹华斯', country: '英国',
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['现代诗'],
    viewCount: 967, likeCount: 205, commentCount: 0, collectCount: 74, inspirationRefCount: 6,
    status: 1, publishedAt: daysAgo(190), createdAt: daysAgo(190), updatedAt: daysAgo(190), authorId: 12,
  },
  {
    id: 205, title: '飞鸟集（节选）', summary: '生如夏花之绚烂，死如秋叶之静美。',
    content: '夏天的飞鸟，飞到我的窗前唱歌，又飞去了。\n秋天的黄叶，它们没有什么可唱，只叹息一声，飞落在那里。\n\n世界以痛吻我，要我报之以歌。\n\n生如夏花之绚烂，死如秋叶之静美。\n\n（泰戈尔 · 郑振铎 译）',
    coverUrl: null, isInspiration: 0, isMasterpiece: 1, originalAuthor: '泰戈尔', country: '印度',
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['哲思', '现代诗'],
    viewCount: 2140, likeCount: 489, commentCount: 0, collectCount: 165, inspirationRefCount: 15,
    status: 1, publishedAt: daysAgo(185), createdAt: daysAgo(185), updatedAt: daysAgo(185), authorId: 12,
  },
  // ---- 后台演示：待审 / 已驳回 ----
  {
    id: 301, title: '秋辞', summary: '秋风起时，适合把心事晾一晾。',
    content: '秋风起时\n梧桐叶把自己寄给了大地\n\n我站在阳台上\n把夏天的事，一件一件收进箱子\n\n天凉了\n记得给远方的人添一句问候',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['抒情'],
    viewCount: 0, likeCount: 0, commentCount: 0, collectCount: 0, inspirationRefCount: 0,
    status: 0, publishedAt: null, createdAt: daysAgo(0, 9), updatedAt: daysAgo(0, 9), authorId: 6,
  },
  {
    id: 302, title: '雾中人', summary: '在雾里，每个人都是轮廓。',
    content: '雾把城市调成了低分辨率\n每个人都是一幅未完成的素描',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: ['现代诗'],
    viewCount: 0, likeCount: 0, commentCount: 0, collectCount: 0, inspirationRefCount: 0,
    status: 2, publishedAt: null, createdAt: daysAgo(2, 14), updatedAt: daysAgo(1, 10), authorId: 7,
    rejectReason: '内容过短，且包含未标明的引用片段，请修改后重新投稿',
  },
  // ---- 草稿（status = 3，仅作者本人可见） ----
  {
    id: 401, title: '未完成的序', summary: null,
    content: '这本诗集还没有名字\n就像清晨六点的窗\n\n（草稿：还差最后两节）',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: [],
    viewCount: 0, likeCount: 0, commentCount: 0, collectCount: 0, inspirationRefCount: 0,
    status: 3, publishedAt: null, createdAt: daysAgo(3, 20), updatedAt: daysAgo(0, 8), authorId: 1,
  },
  {
    id: 402, title: '半句晚安', summary: null,
    content: '把晚安说一半\n另一半，留给自己失眠',
    coverUrl: null, isInspiration: 0, isMasterpiece: 0, originalAuthor: null, country: null,
    inspirationFrom: null, topicId: null, topicName: null, tagNames: [],
    viewCount: 0, likeCount: 0, commentCount: 0, collectCount: 0, inspirationRefCount: 0,
    status: 3, publishedAt: null, createdAt: daysAgo(1, 23), updatedAt: daysAgo(1, 23), authorId: 1,
  },
]

// ---- 评论 ----

export const comments: MockComment[] = [
  { id: 1, workId: 101, userId: 3, parentId: 0, content: '“种子听见了自己的名字”，这句绝了！', likeCount: 12, status: 1, createdAt: daysAgo(11) },
  { id: 2, workId: 101, userId: 5, parentId: 1, content: '同感，整首诗的画面感都立起来了', likeCount: 5, status: 1, createdAt: daysAgo(11, 12) },
  { id: 3, workId: 101, userId: 8, parentId: 0, content: '读来有王维的味道，宁静而湿润。', likeCount: 8, status: 1, createdAt: daysAgo(10) },
  { id: 4, workId: 102, userId: 2, parentId: 0, content: '“一半喂了鱼，一半还给了夜”，洒脱。', likeCount: 9, status: 1, createdAt: daysAgo(8) },
  { id: 5, workId: 102, userId: 9, parentId: 0, content: '末句很有画面，收得漂亮。', likeCount: 4, status: 1, createdAt: daysAgo(8, 15) },
  { id: 6, workId: 103, userId: 1, parentId: 0, content: '“母亲的白发是新的”戳中我了。', likeCount: 21, status: 1, createdAt: daysAgo(6) },
  { id: 7, workId: 110, userId: 3, parentId: 0, content: '蝉声漫过便利店的白光，城市诗写活了。', likeCount: 15, status: 1, createdAt: daysAgo(1) },
  { id: 8, workId: 110, userId: 6, parentId: 0, content: '失眠者认领童年，结尾太温柔了。', likeCount: 7, status: 1, createdAt: daysAgo(0, 9) },
]

// ---- 批注 ----

export const annotations: MockAnnotation[] = [
  { id: 1, workId: 101, userId: 3, sentenceIndex: 1, content: '“泡软了心事”——通感用得妙。', likeCount: 6, createdAt: daysAgo(10) },
  { id: 2, workId: 103, userId: 2, sentenceIndex: 3, content: '槐树视角的“记得”，反向抒情很动人。', likeCount: 4, createdAt: daysAgo(6) },
]

// ---- 后台·名家作品库 ----

export interface MockMasterpiece {
  id: number
  title: string
  originalAuthor: string | null
  country: string | null
  summary: string | null
  content: string
  coverUrl: string | null
  viewCount: number
  likeCount: number
  commentCount: number
  collectCount: number
  publishedAt: string
  createTime: string
}

export const masterpieces: MockMasterpiece[] = [
  { id: 1, title: '静夜思', originalAuthor: '李白', country: '中国', summary: '千年的月光，落在每个游子的窗前。', content: '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。', coverUrl: null, viewCount: 1520, likeCount: 321, commentCount: 48, collectCount: 96, publishedAt: daysAgo(200), createTime: daysAgo(200) },
  { id: 2, title: '水调歌头·明月几时有', originalAuthor: '苏轼', country: '中国', summary: '但愿人长久，千里共婵娟。', content: '明月几时有？把酒问青天。\n……\n但愿人长久，千里共婵娟。', coverUrl: null, viewCount: 2380, likeCount: 512, commentCount: 66, collectCount: 187, publishedAt: daysAgo(200), createTime: daysAgo(200) },
  { id: 3, title: '将进酒', originalAuthor: '李白', country: '中国', summary: '天生我材必有用，千金散尽还复来。', content: '君不见黄河之水天上来，奔流到海不复回。\n……\n与尔同销万古愁。', coverUrl: null, viewCount: 1890, likeCount: 433, commentCount: 52, collectCount: 142, publishedAt: daysAgo(198), createTime: daysAgo(198) },
  { id: 4, title: '春晓', originalAuthor: '孟浩然', country: '中国', summary: '春眠不觉晓，处处闻啼鸟。', content: '春眠不觉晓，处处闻啼鸟。\n夜来风雨声，花落知多少。', coverUrl: null, viewCount: 1120, likeCount: 264, commentCount: 31, collectCount: 78, publishedAt: daysAgo(195), createTime: daysAgo(195) },
  { id: 5, title: '面朝大海，春暖花开', originalAuthor: '海子', country: '中国', summary: '从明天起，做一个幸福的人。', content: '从明天起，做一个幸福的人\n喂马、劈柴，周游世界\n从明天起，关心粮食和蔬菜\n我有一所房子，面朝大海，春暖花开', coverUrl: null, viewCount: 1720, likeCount: 401, commentCount: 58, collectCount: 133, publishedAt: daysAgo(180), createTime: daysAgo(180) },
  { id: 6, title: '飞鸟集（节选）', originalAuthor: '泰戈尔', country: '印度', summary: '世界以痛吻我，要我报之以歌。', content: '夏天的飞鸟，飞到我的窗前唱歌，又飞去了。\n世界以痛吻我，要我报之以歌。', coverUrl: null, viewCount: 2140, likeCount: 489, commentCount: 73, collectCount: 165, publishedAt: daysAgo(185), createTime: daysAgo(185) },
  { id: 7, title: '我像一朵云孤独地飘荡', originalAuthor: '威廉·华兹华斯', country: '英国', summary: '华兹华斯与水仙的相遇。', content: '我像一朵云孤独地飘荡\n……\n在微风中快乐地摇摆', coverUrl: null, viewCount: 967, likeCount: 205, commentCount: 22, collectCount: 74, publishedAt: daysAgo(190), createTime: daysAgo(190) },
]

// ---- 敏感词 ----

export const sensitiveWords: Array<{
  id: number; word: string; replacement: string | null; level: number
  createdAt: string; updatedAt: string
}> = [
  { id: 1, word: '赌博', replacement: '**', level: 2, createdAt: daysAgo(120), updatedAt: daysAgo(120) },
  { id: 2, word: '诈骗', replacement: '**', level: 2, createdAt: daysAgo(120), updatedAt: daysAgo(120) },
  { id: 3, word: '代写', replacement: '代笔', level: 1, createdAt: daysAgo(90), updatedAt: daysAgo(90) },
  { id: 4, word: '兼职刷单', replacement: '**', level: 2, createdAt: daysAgo(80), updatedAt: daysAgo(80) },
  { id: 5, word: '约稿加V', replacement: '', level: 1, createdAt: daysAgo(60), updatedAt: daysAgo(60) },
  { id: 6, word: '外挂', replacement: '**', level: 2, createdAt: daysAgo(45), updatedAt: daysAgo(45) },
  { id: 7, word: '抄袭', replacement: '', level: 1, createdAt: daysAgo(30), updatedAt: daysAgo(30) },
  { id: 8, word: '刷粉', replacement: '**', level: 1, createdAt: daysAgo(20), updatedAt: daysAgo(20) },
]

// ---- 通知 / 私信 ----

export const notifications: MockNotification[] = [
  { id: 1, senderId: 2, senderName: '墨染', senderAvatar: null, type: 'LIKE', targetType: 'WORK', targetId: 101, content: '赞了你的作品《春夜听雨》', isRead: 0, createdAt: daysAgo(0, 9, 12) },
  { id: 2, senderId: 3, senderName: '苏晚晴', senderAvatar: null, type: 'COMMENT', targetType: 'WORK', targetId: 110, content: '评论了你的作品《霓虹与蝉》：写得太好了', isRead: 0, createdAt: daysAgo(1, 21) },
  { id: 3, senderId: 5, senderName: '林见山', senderAvatar: null, type: 'FOLLOW', targetType: null, targetId: null, content: '关注了你', isRead: 1, createdAt: daysAgo(2, 15) },
  { id: 4, senderId: 12, senderName: '慈简管理员', senderAvatar: null, type: 'SYSTEM', targetType: null, targetId: null, content: '你的作品《归乡辞》已通过审核并发布', isRead: 1, createdAt: daysAgo(7) },
]

export const conversations: MockConversation[] = [
  { id: 1, otherUserId: 3, lastMessage: '《月落乌堤》的尾句我改了一版，你帮看看？', lastMessageAt: daysAgo(0, 10), unreadCount: 1 },
  { id: 2, otherUserId: 2, lastMessage: '下周的采风活动一起来呀', lastMessageAt: daysAgo(2, 19), unreadCount: 0 },
]

export const messages: MockMessage[] = [
  { id: 1, conversationId: 1, senderId: 3, content: '云舟，你上次说的那个意象我写进新诗了', isRead: 1, createdAt: daysAgo(1, 16) },
  { id: 2, conversationId: 1, senderId: 1, content: '好呀，发来看看', isRead: 1, createdAt: daysAgo(1, 17) },
  { id: 3, conversationId: 1, senderId: 3, content: '《月落乌堤》的尾句我改了一版，你帮看看？', isRead: 0, createdAt: daysAgo(0, 10) },
  { id: 4, conversationId: 2, senderId: 2, content: '下周的采风活动一起来呀', isRead: 1, createdAt: daysAgo(2, 19) },
]

// ---- 会话内互动状态（当前用户视角） ----

export const likedWorkIds = new Set<number>([101, 110, 202])
export const followedIds = new Set<number>([2, 3, 4])
export const collectedWorkIds = new Set<number>([101, 205])

export let collections: Array<{
  id: number
  collectionType: number
  targetId: number
  workId: number | null
  sentenceIndex: number | null
  note: string | null
  createdAt: string
}> = [
  { id: 1, collectionType: 1, targetId: 101, workId: 101, sentenceIndex: null, note: null, createdAt: daysAgo(11) },
  { id: 2, collectionType: 1, targetId: 205, workId: 205, sentenceIndex: null, note: '世界以痛吻我', createdAt: daysAgo(5) },
]

// ---- 学模块：画像 / 学习计划 / 四维诊断报告 / 评估记录（方案 §6.5） ----

export interface MockStudyProfile {
  goal: string
  level: string // 初级 / 中级 / 高级（由最近一次 overall_score 推导）
  weakPoints: string[]
  masteredPoints: string[]
  updatedAt: string
}

export const studyProfile: MockStudyProfile = {
  goal: '议论文写作',
  level: '中级',
  weakPoints: ['句式单一', '词汇重复率高', '论证层次不清'],
  masteredPoints: ['论点明确', '开头引入自然', '善用修辞'],
  updatedAt: daysAgo(1, 21),
}

export interface MockStudyPlanItem {
  id: number
  planId: number
  name: string
  content: string
  status: number // 0 待完成 1 已完成
  completedAt: string | null
  sortOrder: number
}

export interface MockStudyPlan {
  id: number
  goal: string
  status: number // 1 进行中 2 已完成
  totalItems: number
  completedItems: number
  createdAt: string
  updatedAt: string
  items: MockStudyPlanItem[]
}

const planItemSeed: Array<[string, string]> = [
  ['论点提炼训练', '阅读 3 篇议论文范文，用一句话概括每篇的中心论点，对比自己提炼的论点找差距。'],
  ['句式多样性练习', '针对同一观点分别用陈述句、反问句、排比句各写一段，体会句式对说服力的影响。'],
  ['词汇升级打卡', '把近期作品里的高频词（非常/然后/就是）各替换 5 次，建立个人替换词库。'],
  ['段落结构仿写', '选取名家议论文的论证段，按「观点—论据—分析—结论」结构仿写两段。'],
  ['限时立意写作', '15 分钟内就随机话题完成审题、立意与提纲，训练快速构思能力。'],
  ['完整议论文写作', '运用前五个阶段所学，完成一篇 800 字以上的完整议论文并提交批改。'],
]

export const studyPlan: MockStudyPlan = (() => {
  const items: MockStudyPlanItem[] = planItemSeed.map(([name, content], i) => {
    const done = i < 2
    return {
      id: 101 + i, planId: 1, name, content,
      status: done ? 1 : 0,
      completedAt: done ? daysAgo(10 - i * 3) : null,
      sortOrder: i + 1,
    }
  })
  return {
    id: 1, goal: '议论文写作', status: 1,
    totalItems: items.length, completedItems: items.filter((i) => i.status === 1).length,
    createdAt: daysAgo(14), updatedAt: daysAgo(4),
    items,
  }
})()

export interface MockDiagnosisDim {
  score: number
  comment: string
  suggestions: string[]
}

export interface MockDiagnosisReport {
  id: number
  sourceTaskId: number | null
  sourceType: string // correct_file / assess（对齐 ai_task.task_type，小写）
  dims: { vocabulary: MockDiagnosisDim; sentence: MockDiagnosisDim; structure: MockDiagnosisDim; style: MockDiagnosisDim }
  overallScore: number
  summary: string
  createdAt: string
}

export const diagnosisReports: MockDiagnosisReport[] = [
  {
    id: 1, sourceTaskId: 1003, sourceType: 'assess',
    dims: {
      vocabulary: { score: 76, comment: '核心词汇准确，但形容词与动词重复率偏高，「非常」「然后」出现频次过多。', suggestions: ['建立个人替换词库，写完通读一遍圈出重复词', '每段尝试使用 1~2 个新学的书面语词汇'] },
      sentence: { score: 64, comment: '句式以单句和简单复句为主，长句占比低，缺少节奏变化。', suggestions: ['尝试用排比、反问增强气势', '长短句交错，避免连续三句结构雷同'] },
      structure: { score: 85, comment: '总—分—总结构完整，分论点之间递进关系清晰，过渡自然。', suggestions: ['继续保持分论点的并列与递进设计', '结尾可增加一处对开头的呼应'] },
      style: { score: 78, comment: '语言平实晓畅，但个性化表达不足，风格偏模板化。', suggestions: ['在论证中融入个人经历与观察', '适当使用比喻让抽象道理具象化'] },
    },
    overallScore: 76,
    summary: '整体结构清晰、论点明确，主要短板在句式单一与词汇重复。建议下一阶段重点做句式变体练习，并建立替换词库。',
    createdAt: daysAgo(2, 20),
  },
  {
    id: 2, sourceTaskId: 1001, sourceType: 'correct_file',
    dims: {
      vocabulary: { score: 68, comment: '用词基本达意，书面语比例偏低，口语化表达较多。', suggestions: ['减少口语助词，改用更凝练的书面表达', '积累 20 个议论文高频动词'] },
      sentence: { score: 58, comment: '句子普遍偏短，多为「主谓宾」简单结构，逻辑连接词使用不足。', suggestions: ['学习「虽然…但是…」「与其…不如…」等关联句式', '每段至少写一个 30 字以上的长句'] },
      structure: { score: 80, comment: '段落实排合理，每段有明确分论点，但论据与论点的黏合度不够。', suggestions: ['每个论据后补一句「所以」式的分析句', '避免论据堆砌，一段精选一个典型事例'] },
      style: { score: 72, comment: '文风真诚自然，情感真挚是亮点，说理部分略显生硬。', suggestions: ['多读评论版文章，学习权威评论的语感', '试着用一组数据或名言开头提升说服力'] },
    },
    overallScore: 70,
    summary: '首次文件批改整体 70 分：结构意识不错，句子层面（句式、词汇）是当前最薄弱环节，与画像中的薄弱点一致。',
    createdAt: daysAgo(9, 15),
  },
]

export interface MockAssessment {
  id: number
  knowledgePoint: string
  question: string
  userAnswer: string
  aiScore: string // AI 评分（库字段为 VARCHAR）
  aiFeedback: string
  createdAt: string
}

export const assessments: MockAssessment[] = [
  {
    id: 1, knowledgePoint: '论点提炼',
    question: '阅读材料：「短视频平台上的三分钟解读电影……」请用一句话概括材料反映的核心现象，并提炼一个可写的议论文论点。',
    userAnswer: '核心现象：人们越来越依赖二手浓缩信息，不愿花时间完整体验。论点：碎片化的捷径正在偷走深度思考的能力。',
    aiScore: '90',
    aiFeedback: '现象概括精准，论点有思辨性且可展开。建议补充一个反例让论证更立体。',
    createdAt: daysAgo(2, 20, 10),
  },
  {
    id: 2, knowledgePoint: '句式改写',
    question: '将「网络让很多人变得不会说话了」改写成三个不同句式的版本，要求有说服力。',
    userAnswer: '1. 排比：键盘多了，寒暄少了；表情包多了，表达少了；观点多了，思考少了。2. 反问：当表达只剩下梗，我们真的还会说话吗？3. 对比：从前书信很慢，字字千钧；如今消息很快，句句潦草。',
    aiScore: '85',
    aiFeedback: '三种句式运用到位，排比组气势最足。反问句可再推敲，改为「我们还剩下多少自己的话」更严谨。',
    createdAt: daysAgo(6, 19, 40),
  },
  {
    id: 3, knowledgePoint: '论据选用',
    question: '以「深度思考的价值」为论点，从名人事例中选一个论据并用三句话完成论证。',
    userAnswer: '钱钟书治学不慕繁华，一人一桌一灯，遍读清华图书馆。正是这种远离喧嚣的深度阅读，成就了《管锥编》的博大精深。可见深度思考需要与浮躁保持距离。',
    aiScore: '78',
    aiFeedback: '论据典型，但「可见」前的论证跳跃——从个例到普遍结论需要补充分析句，建议加上「当专注成为稀缺品」的现实语境。',
    createdAt: daysAgo(11, 16, 25),
  },
]

// ---- 任务运维台：AI 异步任务（方案 §6.6，ai_task 状态机） ----

export interface MockAiTask {
  id: number
  userId: number
  taskType: string // write / correct / correct_file / study_plan / assess
  status: number // 0 待处理 1 处理中 2 成功 3 失败
  input: string // 输入参数摘要（演示用）
  errorMsg: string | null
  retryCount: number // 重试次数，≥3 不再自动投递、标记失败；运维台可手动重试
  tokens: number
  durationMs: number | null
  createdAt: string
  updatedAt: string
}

export const aiTasks: MockAiTask[] = [
  { id: 1001, userId: 1, taskType: 'correct_file', status: 2, input: '批改《我的家乡》(docx, 4.2KB)', errorMsg: null, retryCount: 0, tokens: 3120, durationMs: 14200, createdAt: daysAgo(9, 15), updatedAt: daysAgo(9, 15, 12) },
  { id: 1002, userId: 2, taskType: 'write', status: 2, input: '帮写：以「渡口」为主题的诗歌续写', errorMsg: null, retryCount: 0, tokens: 1890, durationMs: 8600, createdAt: daysAgo(8, 11), updatedAt: daysAgo(8, 11, 8) },
  { id: 1003, userId: 1, taskType: 'assess', status: 2, input: '出题评估：论点提炼 / 句式改写 / 论据选用', errorMsg: null, retryCount: 0, tokens: 2650, durationMs: 11300, createdAt: daysAgo(2, 19), updatedAt: daysAgo(2, 19, 11) },
  { id: 1004, userId: 3, taskType: 'study_plan', status: 2, input: '生成学习计划：目标「议论文写作」', errorMsg: null, retryCount: 1, tokens: 1740, durationMs: 9800, createdAt: daysAgo(14, 10), updatedAt: daysAgo(14, 10, 21) },
  { id: 1005, userId: 4, taskType: 'correct_file', status: 3, input: '批改《秋日随笔》(pdf, 1.8MB)', errorMsg: 'AI 服务调用超时（60s），已自动重试 2 次仍失败', retryCount: 2, tokens: 640, durationMs: null, createdAt: daysAgo(1, 16), updatedAt: daysAgo(1, 16, 9) },
  { id: 1006, userId: 5, taskType: 'assess', status: 3, input: '出题评估：修辞手法专项', errorMsg: '结构化输出解析失败：返回内容缺少必填字段 dimensions（重试后仍失败，已降级为纯文本）', retryCount: 3, tokens: 1120, durationMs: null, createdAt: daysAgo(0, 9, 40), updatedAt: daysAgo(0, 10, 2) },
  { id: 1007, userId: 6, taskType: 'write', status: 1, input: '帮写：润色散文《檐下》第三段', errorMsg: null, retryCount: 0, tokens: 0, durationMs: null, createdAt: daysAgo(0, 10, 30), updatedAt: daysAgo(0, 10, 30) },
  { id: 1008, userId: 7, taskType: 'correct', status: 2, input: '同步纠错：120 字片段', errorMsg: null, retryCount: 0, tokens: 480, durationMs: 2100, createdAt: daysAgo(3, 14), updatedAt: daysAgo(3, 14, 1) },
  { id: 1009, userId: 8, taskType: 'study_plan', status: 0, input: '生成学习计划：目标「现代诗创作」', errorMsg: null, retryCount: 0, tokens: 0, durationMs: null, createdAt: daysAgo(0, 11), updatedAt: daysAgo(0, 11) },
  { id: 1010, userId: 9, taskType: 'assess', status: 2, input: '出题评估：论证逻辑综合卷', errorMsg: null, retryCount: 0, tokens: 2380, durationMs: 10400, createdAt: daysAgo(5, 20), updatedAt: daysAgo(5, 20, 10) },
]

export const tokenTrend = [
  { date: '09-16', tokens: 8200 },
  { date: '09-17', tokens: 11600 },
  { date: '09-18', tokens: 9400 },
  { date: '09-19', tokens: 15200 },
  { date: '09-20', tokens: 12800 },
  { date: '09-21', tokens: 18600 },
  { date: '09-22', tokens: 9230 },
]

export function nextId(seed = 1000): number {
  nextIdCounter += 1
  return nextIdCounter + seed
}
let nextIdCounter = 0
