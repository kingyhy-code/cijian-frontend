import { get, post, put, del } from './request'
import type {
  WorkVO,
  WorkSimpleVO,
  WorkPublishRequest,
  WorkListQuery,
  PageResult,
  TagStatVO,
} from '@/types'

// ========== 作品 API ==========

/** 发布作品 */
export function publishWork(data: WorkPublishRequest) {
  return post<number>('/work', data)
}

/** 编辑作品 */
export function updateWork(id: number, data: WorkPublishRequest) {
  return put(`/work/${id}`, data)
}

/** 删除作品 */
export function deleteWork(id: number) {
  return del(`/work/${id}`)
}

/** 获取作品详情 */
export function getWorkById(id: number) {
  return get<WorkVO>(`/work/${id}`)
}

/** 作品列表 */
export function listWorks(params: WorkListQuery) {
  return get<PageResult<WorkSimpleVO>>('/work/list', params as Record<string, unknown>)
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
