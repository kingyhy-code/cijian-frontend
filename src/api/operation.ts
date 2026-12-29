import { get, post, put, del } from './request'
import type { PageResult } from '@/types'

// ---- 管理后台数据层（真实后端 /api/admin/*，契约 §12）----
// 开题模块 6 范围 = 书库管理 / 用户管理 / AI 任务运维与统计；审核流、敏感词库、标签管理
// 不在验收范围（发布侧敏感词拦截在后端 SensitiveWordFilter 内置），相关旧函数已删。

export interface OpUser {
  id: number
  username: string
  nickname: string
  email: string
  role: string
  status: number
  createTime: string
}

/** 书库管理项（后端 BookVO + 编辑所需的 content，由详情接口补齐） */
export interface MasterpieceVO {
  id: number
  title: string
  originalAuthor: string | null // 书籍作者（前端旧字段名）
  country: string | null // 分类（前端旧字段名，实为 散文/散文诗 等）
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

// ---- 用户管理 ----

interface BackendUser {
  id: number
  username: string
  nickname: string
  avatarUrl: string | null
  bio: string | null
  role: string
  status: number
  createdAt: string
}

function mapPageVO<T, R>(pageVO: { records: T[]; total: number; page: number; size: number } | null | undefined,
                         mapItem: (item: T) => R): PageResult<R> {
  const p = pageVO ?? { records: [], total: 0, page: 1, size: 10 }
  return { total: p.total, records: (p.records || []).map(mapItem), pageNum: p.page, pageSize: p.size } as PageResult<R>
}

function mapUser(u: BackendUser): OpUser {
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    email: '', // 后端无 email 列（契约 §5），前端展示昵称/用户名
    role: u.role,
    status: u.status,
    createTime: u.createdAt,
  }
}

export function listUsers(pageNum = 1, pageSize = 10) {
  return get<{ records: BackendUser[]; total: number; page: number; size: number }>(
    '/api/admin/user/list', { page: pageNum, size: pageSize },
  ).then((res) => ({ ...res, data: mapPageVO(res.data, mapUser) }))
}

/** 禁用/启用（status 1=正常 2=禁用）；禁用后登录被拦，已签发 token 自然过期 */
export function disableUser(id: number) { return post(`/api/admin/user/${id}/status?status=2`) }
export function enableUser(id: number) { return post(`/api/admin/user/${id}/status?status=1`) }

// ---- 书库管理（书籍变更自动触发向量重建，后端 BookService 内挂钩） ----

function mapBook(b: any): MasterpieceVO {
  return {
    id: b.id,
    title: b.title,
    originalAuthor: b.author ?? null,
    country: b.category ?? null,
    summary: b.summary ?? null,
    content: b.content ?? '',
    coverUrl: null,
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    collectCount: 0,
    publishedAt: b.createdAt ?? '',
    createTime: b.createdAt ?? '',
  }
}

export function listMasterpieces(pageNum = 1, pageSize = 20, country?: string) {
  return get<{ records: any[]; total: number; page: number; size: number }>(
    '/api/admin/book/list', { page: pageNum, size: pageSize, category: country },
  ).then((res) => ({ ...res, data: mapPageVO(res.data, mapBook) }))
}

export function createMasterpiece(data: { title: string; content: string; author?: string; dynasty?: string; country?: string; summary?: string }) {
  return post<number>('/api/admin/book', {
    title: data.title,
    author: data.author,
    summary: data.summary,
    content: data.content,
    category: data.country, // 旧表单"国家"字段承载分类
  })
}

export function updateMasterpiece(id: number, data: Record<string, unknown>) {
  return put(`/api/admin/book/${id}`, {
    title: data.title,
    author: data.author,
    summary: data.summary,
    content: data.content,
    category: data.country,
  })
}

export function deleteMasterpiece(id: number) { return del(`/api/admin/book/${id}`) }

/** 分类下拉（复用书库分类接口） */
export function getMasterpieceCountries() { return get<string[]>('/api/book/categories') }

// 文件上传（后端无存储模块，封面功能暂不支持；明确报错避免静默失败）
import instance from './request'
export function uploadImage(_file: File): Promise<{ code: number; message: string; data: { url: string } }> {
  return new Promise(() => { throw new Error('封面上传暂未开放（后端无文件存储模块）') })
}

// ---- AI 任务运维台（ai_task 状态机：0 待处理 1 处理中 2 成功 3 失败） ----

export interface AiTaskVO {
  id: number
  userId: number
  taskType: string // write / correct_file / study_plan / assess
  status: number
  input: string
  errorMsg: string | null
  result?: string | null
  retryCount: number
  tokens?: number
  durationMs?: number
  createdAt?: string
  updatedAt: string
}

export interface TaskStatsOverview {
  totalTasks: number
  statusCount: { pending: number; processing: number; success: number; failed: number }
  successRate: number | null
  typeCount: Record<string, number>
}

export function listAiTasks(params: { status?: number; type?: string; pageNum?: number; pageSize?: number }) {
  return get<{ records: AiTaskVO[]; total: number; page: number; size: number }>(
    '/api/admin/task/list',
    { page: params.pageNum ?? 1, size: params.pageSize ?? 10, status: params.status, type: params.type },
  ).then((res) => ({ ...res, data: mapPageVO(res.data, (t) => t) }))
}

/** 手动重试失败任务（后端 CAS 3→0 + outbox 置回待发，30 秒内对账任务自动补发） */
export function retryAiTask(id: number) { return post<null>(`/api/admin/task/${id}/retry`) }

/** 运维台概览（状态分布/成功率/类型分布，口径=ai_task 表事实） */
export function getTaskStatsOverview() { return get<TaskStatsOverview>('/api/admin/stats/overview') }
