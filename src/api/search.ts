import { get } from './request'
import type { PageResult } from '@/types'

export interface WorkDocument {
  id: number
  title: string
  summary: string | null
  content: string
  authorId: number
  authorName: string
  status: number
  isInspiration: number
  isMasterpiece: number
  country: string | null
  viewCount: number
  likeCount: number
  commentCount: number
  publishedAt: string | null
}

export interface SearchParams {
  keyword?: string
  authorId?: number
  tag?: string
  country?: string
  pageNum?: number
  pageSize?: number
  sortBy?: string
}

export function searchWorks(params: SearchParams) {
  return get<PageResult<WorkDocument>>('/api/search/works', params as Record<string, unknown>)
}

export function searchSuggest(prefix: string) {
  return get<{ suggestions: unknown[] }>('/api/search/suggest', { prefix })
}

export function searchHealth() {
  return get<boolean>('/api/search/health')
}
