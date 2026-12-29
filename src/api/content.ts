import { get, post, put, del } from './request'
import { mapAuthor, mapPage, type BackendAuthor } from './adapt'
import type {
  WorkVO,
  WorkSimpleVO,
  WorkPublishRequest,
  WorkListQuery,
  PageResult,
  TagStatVO,
} from '@/types'

// ========== 作品 API ==========
// 已对齐新后端单体（/api/post/*，契约 §8）；后端暂无的维度（话题/标签/草稿/关注流/名家流）
// 保留旧路径——由 mock 适配器接管演示，后端模块就绪后逐个切真实接口。

/** 新后端 PostListVO → 旧 WorkSimpleVO（页面类型零改动） */
function mapPostSimple(vo: any): WorkSimpleVO {
  return {
    id: vo.id,
    title: vo.title,
    summary: vo.summary ?? null,
    contentPreview: vo.summary ?? null,
    coverUrl: null,
    isInspiration: 0,
    isMasterpiece: 0,
    source: vo.source,
    originalAuthor: null,
    country: null,
    viewCount: vo.viewCount ?? 0,
    likeCount: vo.likeCount ?? 0,
    commentCount: vo.commentCount ?? 0,
    collectCount: 0,
    inspirationRefCount: 0,
    publishedAt: vo.createdAt ?? null,
    updatedAt: null,
    author: mapAuthor(vo.author as BackendAuthor),
  }
}

/** 发布作品（后端 PublishDTO 只收 title/content/type；summary 由后端截断，话题标签暂无） */
export function publishWork(data: WorkPublishRequest) {
  return post<number>('/api/post/publish', { title: data.title, content: data.content })
}

/** 作品列表：后端暂无 feedType/topic/tag 维度，带筛选的查询走旧路径（mock） */
export function listWorks(params: WorkListQuery) {
  const hasOldFilter = !!(params.topicId || params.tagName || (params.feedType && params.feedType !== 'newest'))
  if (hasOldFilter) {
    return get<PageResult<WorkSimpleVO>>('/work/list', params as Record<string, unknown>)
  }
  return get<{ records: any[]; total: number; page: number; size: number }>('/api/post/list', {
    page: params.pageNum ?? 1,
    size: params.pageSize ?? 10,
  }).then((res) => ({ ...res, data: mapPage(res.data, mapPostSimple) }))
}

/** 获取作品详情（真实接口含全文 + liked/favorited/followed 状态） */
export function getWorkById(id: number) {
  return get<any>(`/api/post/${id}`).then((res) => {
    const vo = res.data
    const mapped: WorkVO = vo ? {
      ...mapPostSimple(vo),
      summary: null,
      content: vo.content ?? '',
      contentType: 1,
      coverUrl: null,
      isInspiration: 0,
      isMasterpiece: 0,
      originalAuthor: null,
      country: null,
      inspirationFrom: null,
      topicId: null,
      topicName: null,
      collectCount: 0,
      inspirationRefCount: 0,
      status: 1,
      publishedAt: vo.createdAt ?? null,
      createdAt: vo.createdAt ?? '',
      updatedAt: vo.createdAt ?? '',
      liked: !!vo.liked,
      favorited: !!vo.favorited,
      followed: !!vo.followed,
    } : null as unknown as WorkVO
    return { ...res, data: mapped }
  })
}

/** 编辑作品 */
export function updateWork(id: number, data: WorkPublishRequest) {
  return put(`/work/${id}`, data)
}

/** 删除作品 */
export function deleteWork(id: number) {
  return del(`/work/${id}`)
}

/** 关注流 */
export function getFollowFeed(params: { pageNum?: number; pageSize?: number; sortBy?: string }) {
  return get<PageResult<WorkSimpleVO>>('/work/follow', params as Record<string, unknown>)
}

/** 名家流 */
export function getMasterpieceFeed(params: { pageNum?: number; pageSize?: number; country?: string; tagName?: string; sortBy?: string }) {
  return get<PageResult<WorkSimpleVO>>('/work/masterpiece', params as Record<string, unknown>)
}

/** 话题聚合 */
export function getWorksByTopic(topicId: number, params: { pageNum?: number; pageSize?: number; sortBy?: string }) {
  return get<PageResult<WorkSimpleVO>>(`/work/topic/${topicId}`, params as Record<string, unknown>)
}
export function listTopics() {
  return get<TopicVO[]>('/work/topics')
}
export function createTopic(name: string, description?: string) {
  return post<TopicVO>('/work/topic', { name, description })
}

export interface TopicVO {
  id: number
  name: string
  description: string | null
  coverUrl: string | null
  workCount: number
}

/** 标签聚合 */
export function getWorksByTag(tagName: string, params: { pageNum?: number; pageSize?: number; sortBy?: string }) {
  return get<PageResult<WorkSimpleVO>>('/work/tag', { tagName, ...params })
}

/** 灵感广场 */
export function getInspirationSquare(params: { pageNum?: number; pageSize?: number; sortBy?: string }) {
  return get<PageResult<WorkSimpleVO>>('/work/inspiration', params as Record<string, unknown>)
}

/** 用户作品数 */
export function countByAuthor(authorId: number, status?: number) {
  return get<number>('/work/count/by-author', { authorId, status })
}

/** 增加阅读量 */
export function incrementViewCount(id: number) {
  return post(`/work/${id}/view`)
}

/** 保存草稿 */
export function saveDraft(data: Record<string, unknown>) {
  return post<number>('/work/draft', data)
}

/** 我的草稿列表 */
export function listDrafts() {
  return get<WorkSimpleVO[]>('/work/drafts')
}

/** 发布草稿 */
export function publishDraft(id: number, data: WorkPublishRequest) {
  return put(`/work/draft/${id}/publish`, data)
}

/** 用户标签统计 */
export function getTagStats(authorId: number) {
  return get<TagStatVO[]>('/work/tags/stat', { authorId })
}

/** 搜索已有标签 */
export function listTags(q = '') {
  return get<string[]>('/work/tags/list', { q })
}
