import { get, post } from './request'

/** 草稿版本（不可变行：保存即新版本） */
export interface WritingDraft {
  id: number
  title: string
  content: string
  version: number
  createdAt: string
}

/** 草稿箱概要：每个标题只列最新版本 + 版本总数 */
export interface DraftSummary {
  title: string
  latestId: number
  versionCount: number
  preview: string
  updatedAt: string
}

/** 两版对比结果 */
export interface DraftCompare {
  from: WritingDraft
  to: WritingDraft
  charDelta: number
}

/** 保存草稿（同一标题 version 自动递增，首次为 1） */
export function saveDraftVersion(data: { title: string; content: string }) {
  return post<WritingDraft>('/api/draft/save', data)
}

/** 草稿箱：每个标题只列最新版本 + 版本总数 */
export function listDraftSummaries() {
  return get<DraftSummary[]>('/api/draft/list')
}

/** 某篇草稿的全部版本（最新在前） */
export function listDraftVersions(title: string) {
  return get<WritingDraft[]>('/api/draft/versions', { title })
}

/** 单版本详情 */
export function getDraftVersion(id: number) {
  return get<WritingDraft>(`/api/draft/${id}`)
}

/** 两版对比（后端返回两版全文 + 字数差） */
export function compareDraftVersions(fromId: number, toId: number) {
  return get<DraftCompare>('/api/draft/compare', { fromId, toId })
}
