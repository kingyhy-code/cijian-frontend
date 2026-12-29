/**
 * 演示 Mock 适配器
 * ============================================================
 * 使用方式：MOCK_ENABLED = true 时，除白名单外的所有 axios 请求
 * 都被本适配器拦截并返回内存数据（data.ts），页面上的增删改在
 * 会话内实时生效，刷新后重置。
 *
 * 白名单（走真实后端，不做 mock）：
 *   /api/auth/**   认证（登录/注册/登出）
 *   /api/user/**   用户模块
 *   /api/agent/**  Agent 模块
 *   /api/ai/**     AI 服务（创作教练/阅读伴侣）
 *
 * 演示结束后把 MOCK_ENABLED 改为 false 即可恢复真实后端。
 */
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'
import {
  users, works, comments, annotations, topics, tags, sensitiveWords,
  masterpieces, notifications, conversations, messages,
  likedWorkIds, followedIds, collectedWorkIds, collections, nextId,
  studyProfile, studyPlan, diagnosisReports, assessments,
  aiTasks, tokenTrend,
  type MockWork,
} from './data'

export const MOCK_ENABLED = false // ← 演示开关：已全量接真实后端，关闭 mock

const REAL_API_PREFIXES = ['/api/auth', '/api/user', '/api/agent', '/api/ai', '/api/post', '/api/book', '/api/study', '/api/draft']

/** 是否放行走真实后端（认证 / 用户 / Agent / AI） */
export function isRealApi(url?: string): boolean {
  if (!url) return false
  return REAL_API_PREFIXES.some((p) => url.startsWith(p))
}

// ================= 工具 =================

interface Ctx {
  params: Record<string, string>
  query: Record<string, string>
  body: any
}

function currentUser(): { id: number; nickname: string; username: string } {
  try {
    const raw = localStorage.getItem('userInfo')
    if (raw) {
      const u = JSON.parse(raw)
      if (u?.id) return u
    }
  } catch { /* ignore */ }
  return users[0]
}

function findUser(id: number) {
  return users.find((u) => u.id === id)
}

function toUserVO(u: ReturnType<typeof currentUser>) {
  return {
    id: u.id, username: u.username, nickname: u.nickname, bio: (u as any).bio ?? '',
    avatarUrl: (u as any).avatarUrl ?? null, status: (u as any).status ?? 1,
    role: (u as any).role ?? 'USER', createdAt: (u as any).createdAt ?? new Date().toISOString(),
  }
}

function nowIso() { return new Date().toISOString() }

function num(v: unknown, dflt: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : dflt
}

function ok<T>(data: T) { return { code: 200, message: 'ok', data } }

function pageOf<T>(list: T[], pageNum: number, pageSize: number) {
  const start = (pageNum - 1) * pageSize
  return { total: list.length, records: list.slice(start, start + pageSize), pageNum, pageSize }
}

function heat(w: MockWork) { return w.viewCount + w.likeCount * 3 + w.collectCount * 5 }

function sortWorks(list: MockWork[], sortBy?: string): MockWork[] {
  const s = (sortBy || 'NEWEST').toUpperCase()
  const arr = [...list]
  if (s === 'HOTTEST') arr.sort((a, b) => heat(b) - heat(a))
  else arr.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
  return arr
}

function published() { return works.filter((w) => w.status === 1) }

function toSimple(w: MockWork) {
  const u = findUser(w.authorId) || users[0]
  return {
    id: w.id, title: w.title, summary: w.summary,
    contentPreview: w.content.length > 120 ? w.content.slice(0, 120) + '…' : w.content,
    coverUrl: w.coverUrl, isInspiration: w.isInspiration, isMasterpiece: w.isMasterpiece,
    source: w.source || 'USER',
    originalAuthor: w.originalAuthor, country: w.country,
    viewCount: w.viewCount, likeCount: w.likeCount, commentCount: w.commentCount,
    collectCount: w.collectCount, inspirationRefCount: w.inspirationRefCount,
    publishedAt: w.publishedAt, updatedAt: w.updatedAt,
    author: toUserVO(u),
  }
}

function toDetail(w: MockWork) {
  return {
    ...toSimple(w),
    content: w.content, contentType: 1,
    inspirationFrom: w.inspirationFrom, topicId: w.topicId, topicName: w.topicName,
    status: w.status, createdAt: w.createdAt,
  }
}

function toOpWork(w: MockWork) {
  return {
    id: w.id, title: w.title, authorId: w.authorId, status: w.status,
    createTime: w.createdAt, content: w.content, summary: w.summary,
    originalAuthor: w.originalAuthor ?? undefined, coverUrl: w.coverUrl ?? undefined,
  }
}

function toDoc(w: MockWork) {
  const u = findUser(w.authorId) || users[0]
  return {
    id: w.id, title: w.title, summary: w.summary, content: w.content,
    authorId: w.authorId, authorName: w.originalAuthor || u.nickname,
    status: w.status, isInspiration: w.isInspiration, isMasterpiece: w.isMasterpiece,
    country: w.country, viewCount: w.viewCount, likeCount: w.likeCount,
    commentCount: w.commentCount, publishedAt: w.publishedAt,
  }
}

function tagStatOf(list: MockWork[]) {
  const m = new Map<string, number>()
  for (const w of list) for (const t of w.tagNames) m.set(t, (m.get(t) || 0) + 1)
  return [...m.entries()].map(([tagName, count]) => ({ tagName, count })).sort((a, b) => b.count - a.count)
}

// ================= 路由表 =================

type Handler = (ctx: Ctx) => { code: number; message: string; data: unknown }
const routes: Array<{ method: string; re: RegExp; keys: string[]; handler: Handler }> = []

function route(method: string, path: string, handler: Handler) {
  const keys: string[] = []
  const re = new RegExp(
    '^' + path.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)' }) + '/?$',
  )
  routes.push({ method: method.toLowerCase(), re, keys, handler })
}

// ---------- 内容：作品 ----------

route('GET', '/work/list', ({ query }) => {
  let list = published()
  if (query.isInspiration === '1') list = list.filter((w) => w.isInspiration === 1)
  return ok(pageOf(sortWorks(list, query.sortBy || query.feedType).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/follow', ({ query }) => {
  const list = published().filter((w) => followedIds.has(w.authorId))
  return ok(pageOf(sortWorks(list, query.sortBy).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/masterpiece', ({ query }) => {
  let list = published().filter((w) => w.isMasterpiece === 1)
  if (query.country) list = list.filter((w) => w.country === query.country)
  if (query.tagName) list = list.filter((w) => w.tagNames.includes(query.tagName))
  return ok(pageOf(sortWorks(list, query.sortBy).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/topics', () => ok(topics))

route('POST', '/work/topic', ({ body }) => {
  const t = {
    id: nextId(300), name: String(body.name || '未命名话题'),
    description: body.description || null, coverUrl: null, workCount: 0,
  }
  topics.push(t)
  return ok(t)
})

route('GET', '/work/topic/:id', ({ params, query }) => {
  const list = published().filter((w) => w.topicId === num(params.id, -1))
  return ok(pageOf(sortWorks(list, query.sortBy).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/tag', ({ query }) => {
  const list = published().filter((w) => w.tagNames.includes(query.tagName || ''))
  return ok(pageOf(sortWorks(list, query.sortBy).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/inspiration', ({ query }) => {
  const list = published().filter((w) => w.isInspiration === 1)
  return ok(pageOf(sortWorks(list, query.sortBy).map(toSimple), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/work/count/by-author', ({ query }) => {
  const authorId = num(query.authorId, 0)
  return ok(works.filter((w) => w.authorId === authorId && (w.status === 1 || w.status === 3)).length)
})

route('GET', '/work/tags/stat', ({ query }) => {
  const authorId = num(query.authorId, 0)
  return ok(tagStatOf(works.filter((w) => w.authorId === authorId)))
})

route('GET', '/work/tags/list', ({ query }) => {
  const set = new Set<string>(tags.map((t) => t.name))
  for (const w of works) for (const t of w.tagNames) set.add(t)
  const q = (query.q || '').trim()
  const all = [...set].filter((t) => !q || t.includes(q))
  return ok(all)
})

route('POST', '/work/draft', ({ body }) => {
  const me = currentUser()
  const existing = body?.id ? works.find((w) => w.id === num(body.id, -1)) : undefined
  if (existing) {
    Object.assign(existing, {
      title: body.title ?? existing.title, summary: body.summary ?? existing.summary,
      content: body.content ?? existing.content, coverUrl: body.coverUrl ?? existing.coverUrl,
      topicId: body.topicId ?? existing.topicId, tagNames: body.tagNames ?? existing.tagNames,
      updatedAt: nowIso(),
    })
    return ok(existing.id)
  }
  const id = nextId(500)
  works.push({
    id, title: body?.title || '无题', summary: body?.summary || null, content: body?.content || '',
    coverUrl: body?.coverUrl || null, isInspiration: body?.isInspiration ?? 0, isMasterpiece: 0,
    originalAuthor: null, country: null, inspirationFrom: body?.inspirationFrom ?? null,
    topicId: body?.topicId ?? null, topicName: topics.find((t) => t.id === body?.topicId)?.name || null,
    tagNames: body?.tagNames || [], viewCount: 0, likeCount: 0, commentCount: 0,
    collectCount: 0, inspirationRefCount: 0, status: 3, publishedAt: null,
    createdAt: nowIso(), updatedAt: nowIso(), authorId: me.id,
  })
  return ok(id)
})

route('GET', '/work/drafts', () => {
  const me = currentUser()
  return ok(works.filter((w) => w.status === 3 && w.authorId === me.id).map(toSimple))
})

route('PUT', '/work/draft/:id/publish', ({ params, body }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (!w) throw new Error('草稿不存在')
  Object.assign(w, {
    title: body?.title ?? w.title, summary: body?.summary ?? w.summary,
    content: body?.content ?? w.content, coverUrl: body?.coverUrl ?? w.coverUrl,
    topicId: body?.topicId ?? w.topicId, tagNames: body?.tagNames ?? w.tagNames,
    status: 0, updatedAt: nowIso(),
  })
  return ok(null)
})

route('POST', '/work', ({ body }) => {
  const me = currentUser()
  const id = nextId(500)
  const topicId = body?.topicId ?? null
  works.push({
    id, title: body?.title || '无题', summary: body?.summary || null,
    content: body?.content || '', coverUrl: body?.coverUrl || null,
    isInspiration: body?.isInspiration ?? 0, isMasterpiece: 0,
    originalAuthor: null, country: null, inspirationFrom: body?.inspirationFrom ?? null,
    topicId, topicName: topics.find((t) => t.id === topicId)?.name || null,
    tagNames: body?.tagNames || [], viewCount: 0, likeCount: 0, commentCount: 0,
    collectCount: 0, inspirationRefCount: 0, status: 0, publishedAt: null,
    createdAt: nowIso(), updatedAt: nowIso(), authorId: me.id,
  })
  return ok(id)
})

route('PUT', '/work/:id', ({ params, body }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (!w) throw new Error('作品不存在')
  Object.assign(w, {
    title: body?.title ?? w.title, summary: body?.summary ?? w.summary,
    content: body?.content ?? w.content, coverUrl: body?.coverUrl ?? w.coverUrl,
    topicId: body?.topicId ?? w.topicId,
    topicName: topics.find((t) => t.id === (body?.topicId ?? w.topicId))?.name ?? w.topicName,
    tagNames: body?.tagNames ?? w.tagNames, updatedAt: nowIso(),
  })
  return ok(null)
})

route('DELETE', '/work/:id', ({ params }) => {
  const idx = works.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) works.splice(idx, 1)
  return ok(null)
})

route('POST', '/work/:id/view', ({ params }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (w) w.viewCount += 1
  return ok(null)
})

route('GET', '/work/:id', ({ params }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (!w) throw new Error('作品不存在或已删除')
  return ok(toDetail(w))
})

// ---------- 互动：点赞 / 评论 / 收藏 / 批注 / 关注 ----------

route('POST', '/like/toggle', ({ body }) => {
  const targetId = num(body?.targetId, -1)
  const w = works.find((x) => x.id === targetId)
  if (likedWorkIds.has(targetId)) {
    likedWorkIds.delete(targetId)
    if (w) w.likeCount = Math.max(0, w.likeCount - 1)
    return ok(false)
  }
  likedWorkIds.add(targetId)
  if (w) w.likeCount += 1
  return ok(true)
})

route('GET', '/like/check', ({ query }) => ok(likedWorkIds.has(num(query.targetId, -1))))

route('POST', '/comment', ({ body }) => {
  const me = currentUser()
  const c = {
    id: nextId(600), workId: num(body?.workId, -1), userId: me.id,
    parentId: num(body?.parentId, 0), content: String(body?.content || ''),
    likeCount: 0, status: 1, createdAt: nowIso(),
  }
  comments.push(c)
  const w = works.find((x) => x.id === c.workId)
  if (w) w.commentCount += 1
  return ok(commentVO(c))
})

route('PUT', '/comment', ({ body }) => {
  const c = comments.find((x) => x.id === num(body?.commentId, -1))
  if (c) c.content = String(body?.content || c.content)
  return ok(c ? commentVO(c) : null)
})

route('DELETE', '/comment/:id', ({ params }) => {
  const id = num(params.id, -1)
  const c = comments.find((x) => x.id === id)
  const idx = comments.findIndex((x) => x.id === id)
  if (idx >= 0) comments.splice(idx, 1)
  for (let i = comments.length - 1; i >= 0; i--) if (comments[i].parentId === id) comments.splice(i, 1)
  if (c) {
    const w = works.find((x) => x.id === c.workId)
    if (w) w.commentCount = Math.max(0, w.commentCount - 1)
  }
  return ok(null)
})

function commentVO(c: (typeof comments)[number]): Record<string, unknown> {
  const u = findUser(c.userId) || users[0]
  const children: Record<string, unknown>[] = comments
    .filter((x) => x.parentId === c.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(commentVO)
  return {
    id: c.id, workId: c.workId, userId: c.userId, userInfo: toUserVO(u),
    parentId: c.parentId, content: c.content, likeCount: c.likeCount,
    replyCount: children.length, status: c.status, createdAt: c.createdAt, children,
  }
}

route('GET', '/comment/work/:workId', ({ params }) => {
  const workId = num(params.workId, -1)
  const roots = comments
    .filter((c) => c.workId === workId && c.parentId === 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(commentVO)
  return ok(roots)
})

route('POST', '/collection', ({ body }) => {
  const type = num(body?.collectionType, 1)
  const targetId = num(body?.targetId, -1)
  if (collections.some((c) => c.collectionType === type && c.targetId === targetId)) {
    throw new Error('已收藏过该内容')
  }
  const rec = {
    id: nextId(700), collectionType: type, targetId,
    workId: body?.workId ?? targetId, sentenceIndex: body?.sentenceIndex ?? null,
    note: body?.note || null, createdAt: nowIso(),
  }
  collections.push(rec)
  if (type === 1) {
    collectedWorkIds.add(targetId)
    const w = works.find((x) => x.id === targetId)
    if (w) w.collectCount += 1
  }
  return ok(collectVO(rec))
})

route('DELETE', '/collection/:id', ({ params }) => {
  const idx = collections.findIndex((c) => c.id === num(params.id, -1))
  if (idx >= 0) {
    const rec = collections[idx]
    collections.splice(idx, 1)
    if (rec.collectionType === 1) {
      collectedWorkIds.delete(rec.targetId)
      const w = works.find((x) => x.id === rec.targetId)
      if (w) w.collectCount = Math.max(0, w.collectCount - 1)
    }
  }
  return ok(null)
})

function collectVO(rec: (typeof collections)[number]) {
  const w = works.find((x) => x.id === rec.targetId)
  const author = w ? findUser(w.authorId) : undefined
  return {
    id: rec.id, collectionType: rec.collectionType, targetId: rec.targetId,
    workId: rec.workId, sentenceIndex: rec.sentenceIndex, note: rec.note,
    workTitle: w?.title ?? null,
    workAuthor: w ? (w.originalAuthor || (author ? author.nickname : '')) : null,
    createdAt: rec.createdAt,
  }
}

route('GET', '/collection/list', ({ query }) => {
  let list = collections
  if (query.collectionType) list = list.filter((c) => c.collectionType === num(query.collectionType, 1))
  return ok(list.map(collectVO))
})

route('GET', '/collection/check', ({ query }) =>
  ok(collections.some((c) => c.collectionType === num(query.collectionType, 1) && c.targetId === num(query.targetId, -1))),
)

route('POST', '/annotation', ({ body }) => {
  const me = currentUser()
  const a = {
    id: nextId(800), workId: num(body?.workId, -1), userId: me.id,
    sentenceIndex: num(body?.sentenceIndex, 0), content: String(body?.content || ''),
    likeCount: 0, createdAt: nowIso(),
  }
  annotations.push(a)
  const u = findUser(a.userId) || users[0]
  return ok({ ...a, userInfo: toUserVO(u) })
})

route('PUT', '/annotation/:id', ({ params, query }) => {
  const a = annotations.find((x) => x.id === num(params.id, -1))
  if (a && query.content) a.content = query.content
  return ok(a)
})

route('DELETE', '/annotation/:id', ({ params }) => {
  const idx = annotations.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) annotations.splice(idx, 1)
  return ok(null)
})

route('GET', '/annotation/work/:workId', ({ params }) => {
  const workId = num(params.workId, -1)
  return ok(annotations
    .filter((a) => a.workId === workId)
    .map((a) => ({ ...a, userInfo: toUserVO(findUser(a.userId) || users[0]) })))
})

route('POST', '/follow/toggle', ({ body }) => {
  const followedId = num(body?.followedId, -1)
  if (followedIds.has(followedId)) {
    followedIds.delete(followedId)
    return ok(false)
  }
  followedIds.add(followedId)
  return ok(true)
})

route('GET', '/follow/check', ({ query }) => ok(followedIds.has(num(query.followedId, -1))))

route('GET', '/follow/following/:userId', () =>
  ok([...followedIds].map((id) => {
    const u = findUser(id) || users[0]
    return { id, followerId: currentUser().id, followedId: id, status: 1, userInfo: toUserVO(u) }
  })))

route('GET', '/follow/followers/:userId', ({ params }) =>
  ok([5, 6, 9].map((id) => {
    const u = findUser(id) || users[0]
    return { id, followerId: id, followedId: num(params.userId, 0), status: 1, userInfo: toUserVO(u) }
  })))

route('GET', '/follow/count/followers/:userId', () => ok(3))
route('GET', '/follow/count/following/:userId', () => ok(followedIds.size))

// ---------- 个人空间 ----------

route('GET', '/profile/stats/:userId', ({ params }) => {
  const uid = num(params.userId, currentUser().id)
  const mine = works.filter((w) => w.authorId === uid && (w.status === 1 || w.status === 3))
  return ok({
    workCount: mine.length,
    totalLikeCount: mine.reduce((s, w) => s + w.likeCount, 0),
    sentencePraiseCount: 26,
    inspirationRefCount: mine.reduce((s, w) => s + w.inspirationRefCount, 0),
  })
})

route('GET', '/profile/tags/:userId', ({ params }) => {
  const uid = num(params.userId, currentUser().id)
  return ok(tagStatOf(works.filter((w) => w.authorId === uid && w.status === 1)))
})

route('GET', '/profile/lianci/:userId', () =>
  ok({
    totalReminded: 128, totalAdopted: 87,
    levelBreakdown: { 1: 64, 2: 41, 3: 23 },
    topReplacementWords: [
      { word: '非常', count: 23 }, { word: '然后', count: 17 }, { word: '就是', count: 12 },
      { word: '真的', count: 9 }, { word: '其实', count: 7 },
    ],
    redundancyTrend: [
      { date: '09-15', redundancyRate: 0.21 }, { date: '09-16', redundancyRate: 0.19 },
      { date: '09-17', redundancyRate: 0.22 }, { date: '09-18', redundancyRate: 0.17 },
      { date: '09-19', redundancyRate: 0.14 }, { date: '09-20', redundancyRate: 0.11 },
    ],
  }))

route('GET', '/profile/collections/export/:userId', () => {
  const lines = collections.map((c) => {
    const w = works.find((x) => x.id === c.targetId)
    return `- 《${w?.title ?? '未知作品'}》 —— ${w ? (w.originalAuthor || findUser(w.authorId)?.nickname) : ''}${c.note ? `（备注：${c.note}）` : ''}`
  })
  return ok({ fileName: '我的收藏夹.md', content: `# 我的收藏夹\n\n${lines.join('\n')}\n` })
})

// ---------- 搜索 ----------

route('GET', '/api/search/works', ({ query }) => {
  let list = published()
  const kw = (query.keyword || '').trim()
  if (kw) {
    list = list.filter((w) => {
      const author = w.originalAuthor || findUser(w.authorId)?.nickname || ''
      return (w.title + w.content + (w.summary || '') + author).includes(kw)
    })
  }
  if (query.tag) list = list.filter((w) => w.tagNames.includes(query.tag))
  if (query.country) list = list.filter((w) => w.country === query.country)
  if (query.authorId) list = list.filter((w) => w.authorId === num(query.authorId, -1))
  const sorted = sortWorks(list, query.sortBy)
  const pn = num(query.pageNum, 1)
  const ps = num(query.pageSize, 10)
  return ok({
    total: sorted.length,
    records: sorted.slice((pn - 1) * ps, pn * ps).map(toDoc),
    pageNum: pn, pageSize: ps,
  })
})

route('GET', '/api/search/suggest', ({ query }) => {
  const p = (query.prefix || '').trim()
  const titles = published().filter((w) => !p || w.title.includes(p)).map((w) => w.title)
  return ok({ suggestions: titles.slice(0, 8) })
})

route('GET', '/api/search/health', () => ok(true))

// ---------- 后台管理 ----------

route('GET', '/api/operation/dashboard/stats', () => {
  const pub = works.filter((w) => w.status === 1).length
  return ok({
    userCount: users.length, workCount: works.filter((w) => w.status !== 3).length,
    pendingReview: works.filter((w) => w.status === 0).length,
    publishedWorks: pub, rejectedWorks: works.filter((w) => w.status === 2).length,
  })
})

route('GET', '/api/operation/review/pending', ({ query }) => {
  const list = works.filter((w) => w.status === 0).map(toOpWork)
  return ok(pageOf(list, num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/api/operation/review/stats', () =>
  ok({
    pending: works.filter((w) => w.status === 0).length,
    published: works.filter((w) => w.status === 1).length,
    rejected: works.filter((w) => w.status === 2).length,
    total: works.filter((w) => w.status !== 3).length,
  }))

route('PUT', '/api/operation/review/:id/approve', ({ params }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (w) { w.status = 1; w.publishedAt = nowIso() }
  return ok(null)
})

route('PUT', '/api/operation/review/:id/reject', ({ params }) => {
  const w = works.find((x) => x.id === num(params.id, -1))
  if (w) { w.status = 2; w.rejectReason = '内容不符合社区规范' }
  return ok(null)
})

route('DELETE', '/api/operation/review/:id/force', ({ params }) => {
  const idx = works.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) works.splice(idx, 1)
  return ok(null)
})

route('DELETE', '/api/operation/review/:id', ({ params }) => {
  const idx = works.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) works.splice(idx, 1)
  return ok(null)
})

route('GET', '/api/operation/review', ({ query }) => {
  let list = works.filter((w) => w.status !== 3)
  if (query.status !== undefined && query.status !== '') list = list.filter((w) => w.status === num(query.status, -1))
  return ok(pageOf(list.map(toOpWork), num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('GET', '/api/operation/sensitive-word', ({ query }) =>
  ok(pageOf([...sensitiveWords], num(query.pageNum, 1), num(query.pageSize, 20))))

route('POST', '/api/operation/sensitive-word', ({ query }) => {
  if (!query.word) throw new Error('敏感词不能为空')
  const sw = {
    id: nextId(900), word: query.word, replacement: query.replacement || null,
    level: num(query.level, 1), createdAt: nowIso(), updatedAt: nowIso(),
  }
  sensitiveWords.push(sw)
  return ok(sw)
})

route('DELETE', '/api/operation/sensitive-word/:id', ({ params }) => {
  const idx = sensitiveWords.findIndex((s) => s.id === num(params.id, -1))
  if (idx >= 0) sensitiveWords.splice(idx, 1)
  return ok(null)
})

route('POST', '/api/operation/sensitive-word/check', ({ body }) => {
  const text = typeof body === 'string' ? body : String(body ?? '')
  return ok(sensitiveWords.some((s) => text.includes(s.word)))
})

route('GET', '/api/operation/users', ({ query }) => {
  const list = users.map((u) => ({
    id: u.id, nickname: u.nickname, email: u.email, status: u.status, createTime: u.createdAt,
  }))
  return ok(pageOf(list, num(query.pageNum, 1), num(query.pageSize, 10)))
})

route('PUT', '/api/operation/users/:id/enable', ({ params }) => {
  const u = findUser(num(params.id, -1)); if (u) u.status = 1
  return ok(null)
})

route('PUT', '/api/operation/users/:id/disable', ({ params }) => {
  const u = findUser(num(params.id, -1)); if (u) u.status = 2 // 1 正常 2 禁用
  return ok(null)
})

route('DELETE', '/api/operation/users/:id/force', ({ params }) => {
  const idx = users.findIndex((u) => u.id === num(params.id, -1))
  if (idx >= 0) users.splice(idx, 1)
  return ok(null)
})

route('DELETE', '/api/operation/users/:id', ({ params }) => {
  const idx = users.findIndex((u) => u.id === num(params.id, -1))
  if (idx >= 0) users.splice(idx, 1)
  return ok(null)
})

route('GET', '/api/operation/masterpiece/countries', () =>
  ok([...new Set(masterpieces.map((m) => m.country).filter(Boolean))] as string[]))

route('GET', '/api/operation/masterpiece', ({ query }) => {
  let list = [...masterpieces]
  if (query.country) list = list.filter((m) => m.country === query.country)
  return ok(pageOf(list, num(query.pageNum, 1), num(query.pageSize, 20)))
})

route('POST', '/api/operation/masterpiece', ({ body }) => {
  const id = nextId(10)
  masterpieces.push({
    id, title: body?.title || '无题', originalAuthor: body?.author || null,
    country: body?.country || null, summary: body?.summary || null,
    content: body?.content || '', coverUrl: body?.coverUrl || null,
    viewCount: 0, likeCount: 0, commentCount: 0, collectCount: 0,
    publishedAt: nowIso(), createTime: nowIso(),
  })
  return ok(id)
})

route('PUT', '/api/operation/masterpiece/:id', ({ params, body }) => {
  const m = masterpieces.find((x) => x.id === num(params.id, -1))
  if (m) {
    m.title = body?.title ?? m.title
    m.originalAuthor = body?.author ?? body?.originalAuthor ?? m.originalAuthor
    m.country = body?.country ?? m.country
    m.summary = body?.summary ?? m.summary
    m.content = body?.content ?? m.content
    m.coverUrl = body?.coverUrl ?? m.coverUrl
  }
  return ok(null)
})

route('DELETE', '/api/operation/masterpiece/:id/force', ({ params }) => {
  const idx = masterpieces.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) masterpieces.splice(idx, 1)
  return ok(null)
})

route('DELETE', '/api/operation/masterpiece/:id', ({ params }) => {
  const idx = masterpieces.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) masterpieces.splice(idx, 1)
  return ok(null)
})

route('GET', '/api/operation/tags', ({ query }) =>
  ok(pageOf([...tags], num(query.pageNum, 1), num(query.pageSize, 100))))

route('POST', '/api/operation/tags', ({ body }) => {
  const name = String(body?.name || '').trim()
  if (!name) throw new Error('标签名不能为空')
  const t = { id: nextId(20), name, useCount: 0 }
  tags.push(t)
  return ok(t.id)
})

route('PUT', '/api/operation/tags/:id', ({ params, body }) => {
  const t = tags.find((x) => x.id === num(params.id, -1))
  if (t && body?.name) t.name = String(body.name)
  return ok(null)
})

route('DELETE', '/api/operation/tags/:id', ({ params }) => {
  const idx = tags.findIndex((x) => x.id === num(params.id, -1))
  if (idx >= 0) tags.splice(idx, 1)
  return ok(null)
})

// ---------- 用户（旧路径，未迁移部分） ----------

route('GET', '/user/:id', ({ params }) => {
  const u = findUser(num(params.id, -1))
  if (!u) throw new Error('用户不存在')
  return ok(toUserVO(u))
})

route('POST', '/user/forgot-password', () => ok(null))
route('POST', '/user/reset-password', () => ok(null))

// ---------- 通知 / 私信 ----------

route('GET', '/notification/list', () => ok([...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
route('GET', '/notification/unread-count', () => ok(notifications.filter((n) => n.isRead === 0).length))
route('PUT', '/notification/:id/read', ({ params }) => {
  const n = notifications.find((x) => x.id === num(params.id, -1))
  if (n) n.isRead = 1
  return ok(null)
})

route('GET', '/message/conversations', () =>
  ok(conversations.map((c) => {
    const u = findUser(c.otherUserId) || users[0]
    return { ...c, otherUserName: u.nickname, otherUserAvatar: u.avatarUrl }
  })))

route('GET', '/message/unread-count', () => ok(conversations.reduce((s, c) => s + c.unreadCount, 0)))

route('GET', '/message/:cid', ({ params }) =>
  ok(messages.filter((m) => m.conversationId === num(params.cid, -1))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))))

route('POST', '/message/send', ({ body }) => {
  const me = currentUser()
  const receiverId = num(body?.receiverId, -1)
  let conv = conversations.find((c) => c.otherUserId === receiverId)
  if (!conv) {
    conv = { id: nextId(1), otherUserId: receiverId, lastMessage: '', lastMessageAt: nowIso(), unreadCount: 0 }
    conversations.push(conv)
  }
  const msg = {
    id: nextId(60), conversationId: conv.id, senderId: me.id,
    content: String(body?.content || ''), isRead: 1, createdAt: nowIso(),
  }
  messages.push(msg)
  conv.lastMessage = msg.content
  conv.lastMessageAt = msg.createdAt
  return ok(msg)
})

route('PUT', '/message/:cid/read', ({ params }) => {
  const cid = num(params.cid, -1)
  const conv = conversations.find((c) => c.id === cid)
  if (conv) conv.unreadCount = 0
  for (const m of messages) if (m.conversationId === cid) m.isRead = 1
  return ok(null)
})

// ---------- 学模块：学习与画像（方案 §6.5） ----------

function planVO() {
  return {
    id: studyPlan.id, goal: studyPlan.goal, status: studyPlan.status,
    totalItems: studyPlan.totalItems, completedItems: studyPlan.completedItems,
    createdAt: studyPlan.createdAt, updatedAt: studyPlan.updatedAt,
    items: [...studyPlan.items].sort((a, b) => a.sortOrder - b.sortOrder),
  }
}

route('GET', '/api/study/profile', () => ok(studyProfile))

route('GET', '/api/study/plan', () => ok(planVO()))

// 标记计划项完成：CAS 幂等（已勾过不重复计数），全部完成后计划自动置已完成
route('POST', '/api/study/plan/:id/item/:itemId/complete', ({ params }) => {
  const planId = num(params.id, -1)
  const item = studyPlan.items.find((i) => i.id === num(params.itemId, -1))
  if (!item || item.planId !== planId) throw new Error('计划项不存在')
  if (item.status === 0) {
    item.status = 1
    item.completedAt = nowIso()
    studyPlan.completedItems = studyPlan.items.filter((i) => i.status === 1).length
    if (studyPlan.completedItems === studyPlan.totalItems) studyPlan.status = 2
    studyPlan.updatedAt = nowIso()
  }
  return ok(planVO())
})

route('GET', '/api/study/assessments', () =>
  ok([...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))))

route('GET', '/api/study/diagnosis/list', () =>
  ok([...diagnosisReports].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ id: r.id, sourceType: r.sourceType, overallScore: r.overallScore, summary: r.summary, createdAt: r.createdAt }))))

route('GET', '/api/study/diagnosis/:id', ({ params }) => {
  const r = diagnosisReports.find((x) => x.id === num(params.id, -1))
  if (!r) throw new Error('诊断报告不存在')
  return ok(r)
})

// ---------- 任务运维台（方案 §6.6） ----------

route('GET', '/api/admin/task/list', ({ query }) => {
  let list = [...aiTasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (query.status !== undefined && query.status !== '') list = list.filter((t) => t.status === num(query.status, -1))
  if (query.type) list = list.filter((t) => t.taskType === query.type)
  return ok(pageOf(list, num(query.pageNum, 1), num(query.pageSize, 10)))
})

// 手动重试失败任务：status=3 重置为 0 并重新投递，随后模拟异步管线 0→1→2
route('POST', '/api/admin/task/:id/retry', ({ params }) => {
  const t = aiTasks.find((x) => x.id === num(params.id, -1))
  if (!t) throw new Error('任务不存在')
  if (t.status !== 3) throw new Error('仅失败任务可重试')
  t.status = 0
  t.errorMsg = null
  t.retryCount += 1
  t.updatedAt = nowIso()
  setTimeout(() => { t.status = 1; t.updatedAt = nowIso() }, 1500)
  setTimeout(() => {
    t.status = 2
    t.tokens = 2000 + Math.floor(Math.random() * 2000)
    t.durationMs = 9000 + Math.floor(Math.random() * 8000)
    t.updatedAt = nowIso()
  }, 3600)
  return ok(null)
})

route('GET', '/api/admin/stats/overview', () => {
  const total = aiTasks.length
  const by = (s: number) => aiTasks.filter((t) => t.status === s).length
  const success = by(2)
  const withDuration = aiTasks.filter((t) => t.durationMs)
  return ok({
    totalTasks: total,
    statusCount: { pending: by(0), processing: by(1), success, failed: by(3) },
    successRate: Math.round((success / total) * 1000) / 10,
    totalTokens: aiTasks.reduce((s, t) => s + t.tokens, 0),
    avgDurationMs: withDuration.length
      ? Math.round(withDuration.reduce((s, t) => s + (t.durationMs || 0), 0) / withDuration.length)
      : 0,
    tokenTrend,
  })
})

// ---------- 文件上传 ----------

route('POST', '/api/upload/image', () =>
  ok({
    url: 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#e8e4d8"/><text x="200" y="155" font-size="20" fill="#8a8578" text-anchor="middle" font-family="sans-serif">演示图片</text></svg>',
    ),
  }))

// ================= 适配器入口 =================

/** mock 适配器：命中路由返回 R<T>；未命中返回 code 200 + null（控制台告警，避免演示中断） */
export async function mockAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = (config.method || 'get').toLowerCase()
  const rawUrl = config.url || ''
  const [path, urlQuery = ''] = rawUrl.split('?')
  const query: Record<string, string> = {}
  new URLSearchParams(urlQuery).forEach((v, k) => { query[k] = v })
  if (config.params && typeof config.params === 'object') {
    for (const [k, v] of Object.entries(config.params)) if (v !== undefined && v !== null) query[k] = String(v)
  }

  let body: any = config.data
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { /* 保留原始字符串 */ }
  }

  const matched = routes.find((r) => r.method === method && r.re.test(path))
  let payload: { code: number; message: string; data: unknown }
  if (!matched) {
    console.warn(`[mock] 未实现的路由: ${method.toUpperCase()} ${path}，返回空数据`)
    payload = ok(null)
  } else {
    const m = path.match(matched.re)!
    const params: Record<string, string> = {}
    matched.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]) })
    try {
      // 处理器已返回 R<T> 结构（ok(data)），这里不再二次包裹
      payload = await matched.handler({ params, query, body })
    } catch (e) {
      payload = { code: 500, message: e instanceof Error ? e.message : '演示数据操作失败', data: null }
    }
  }

  // 模拟少量网络延迟，让 loading 状态可感知（演示更真实）
  await new Promise((r) => setTimeout(r, 120))
  const response: AxiosResponse = {
    data: payload, status: payload.code, statusText: payload.code === 200 ? 'OK' : 'Error',
    headers: {}, config, request: { mock: true },
  }
  // 契约 §1：HTTP 状态码与 code 对齐 —— 非 2xx 以 AxiosError 抛出，
  // 走 axios 错误拦截器（401 跳登录、其余弹 message），与真实后端行为一致
  if (payload.code >= 400) {
    throw new AxiosError(payload.message || '请求失败', String(payload.code), config, { mock: true }, response)
  }
  return response
}
