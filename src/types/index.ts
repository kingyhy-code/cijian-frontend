// ========== 后端统一响应类型 ==========

/** 后端统一响应结构 R<T> */
export interface R<T = unknown> {
  code: number
  message: string
  data: T
}

// ========== 分页 ==========

export interface PageResult<T> {
  total: number
  records: T[]
  pageNum: number
  pageSize: number
}

export interface PageParam {
  pageNum: number
  pageSize: number
  orderBy?: string
}

// ========== 用户 ==========

export interface UserVO {
  id: number
  username: string
  nickname: string
  bio: string | null
  avatarUrl: string | null
  status: number
  role: string
  createdAt: string
  /** 关注数（该用户关注了多少人） */
  followingCount?: number | null
  /** 粉丝数（多少人关注了该用户） */
  followerCount?: number | null
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  nickname?: string
}

export interface LoginResponse {
  token: string | null
  userInfo: UserVO
}

export interface UserUpdateRequest {
  nickname?: string
  bio?: string
  avatarUrl?: string
}

export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  code: string
  newPassword: string
}

// ========== 作品 ==========

export interface WorkVO {
  id: number
  title: string
  summary: string | null
  content: string
  contentType: number
  coverUrl: string | null
  isInspiration: number
  isMasterpiece: number
  source?: string // USER / AI_GENERATED（AI 帮写生成，前端展示「AI 生成」角标）
  originalAuthor: string | null
  country: string | null
  inspirationFrom: number | null
  topicId: number | null
  topicName: string | null
  viewCount: number
  likeCount: number
  commentCount: number
  collectCount: number
  inspirationRefCount: number
  status: number
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  author: UserVO
  /** 新后端详情接口返回的当前用户状态（联调适配，可选） */
  liked?: boolean
  favorited?: boolean
  followed?: boolean
}

export interface WorkSimpleVO {
  id: number
  title: string
  summary: string | null
  contentPreview: string | null
  coverUrl: string | null
  isInspiration: number
  isMasterpiece: number
  source?: string // USER / AI_GENERATED
  originalAuthor: string | null
  country: string | null
  viewCount: number
  likeCount: number
  commentCount: number
  collectCount: number
  inspirationRefCount: number
  publishedAt: string | null
  updatedAt?: string | null
  author: UserVO
}

export interface WorkPublishRequest {
  title: string
  summary?: string
  content: string
  type?: string
  /** 是否标注「AI 辅助生成」：由用户自曝，后端据此写 post.source */
  aiAssisted?: boolean
  contentType?: number
  coverUrl?: string
  isInspiration?: number
  inspirationFrom?: number | null
  topicId?: number | null
  tagNames?: string[]
}

export interface WorkListQuery {
  feedType?: string
  /** 排序口径：newest=发布时间倒序（默认）/ hot=热度倒序（后端 SQL 计算） */
  orderBy?: 'newest' | 'hot'
  type?: string
  keyword?: string
  pageNum?: number
  pageSize?: number
}

// ========== 标签 ==========

export interface TagStatVO {
  tagName: string
  count: number
}

// ========== 互动 - 评论 ==========

export interface CommentVO {
  id: number
  workId: number
  userId: number
  userInfo: UserVO
  parentId: number
  content: string
  likeCount: number
  replyCount: number
  status: number
  createdAt: string
  children: CommentVO[]
}

export interface CommentCreateRequest {
  workId: number
  parentId?: number
  content: string
}

// ========== 互动 - 点赞 ==========

export interface LikeRequest {
  targetType: number
  targetId: number
  workId?: number
  sentenceIndex?: number
}

// ========== 互动 - 收藏 ==========

export interface CollectVO {
  id: number
  collectionType: number
  targetId: number
  workId: number | null
  sentenceIndex: number | null
  note: string | null
  workTitle: string | null
  workAuthor: string | null
  createdAt: string
}

export interface CollectionRequest {
  collectionType: number
  targetId: number
  workId?: number
  sentenceIndex?: number
  note?: string
}

// ========== 互动 - 批注 ==========

export interface AnnotationVO {
  id: number
  workId: number
  userId: number
  userInfo: UserVO
  sentenceIndex: number
  content: string
  likeCount: number
  createdAt: string
}

export interface AnnotationRequest {
  workId: number
  sentenceIndex: number
  content: string
}

// ========== 互动 - 关注 ==========

export interface FollowVO {
  id: number
  followerId: number
  followedId: number
  status: number
  userInfo: UserVO
}

export interface FollowRequest {
  followedId: number
}

// ========== 个人空间 ==========

export interface UserStatsVO {
  workCount: number
  totalLikeCount: number
  sentencePraiseCount: number
  inspirationRefCount: number
}

export interface LianciReportVO {
  totalReminded: number
  totalAdopted: number
  levelBreakdown: Record<number, number>
  topReplacementWords: WordStatVO[]
  redundancyTrend: RedundancyPointVO[]
}

export interface WordStatVO {
  word: string
  count: number
}

export interface RedundancyPointVO {
  date: string
  redundancyRate: number
}

export interface CollectionExportVO {
  fileName: string
  content: string
}

// ========== AI 写作辅助 ==========

/** 创作教练 - 分析请求 */
export interface CoachAnalyzeRequest {
  text: string
  levels?: string[]
}

/** 创作教练 - 建议项 */
export interface SuggestionItem {
  start: number
  end: number
  level: string
  original: string
  replacement: string
  message: string
}

/** 创作教练 - 分析响应 */
export interface CoachAnalyzeResponse {
  suggestions: SuggestionItem[]
}

/** 创作教练 - 采纳建议请求 */
export interface AdoptSuggestionRequest {
  userId: number
  workId: number
  level: number
  originalText: string
  suggestedText: string
  position: number
}
