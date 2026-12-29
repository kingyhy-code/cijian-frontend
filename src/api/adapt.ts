/**
 * 新后端单体（/api/post 等）→ 旧页面 VO 的字段适配层
 * ============================================================
 * 联调策略（2026-12-24）：页面组件和 types 全部不动，api 层把新后端
 * 返回结构映射成旧 WorkVO / CommentVO 形状；后端暂未实现的模块
 * （话题/标签/批注/私信/通知/审核）继续走 mock 演示。
 */

import type { UserVO } from '@/types'

/** 新后端 AuthorVO：{ id, nickname, avatarUrl } */
export interface BackendAuthor {
  id: number
  nickname: string | null
  avatarUrl: string | null
}

/** AuthorVO → 旧 UserVO（缺失字段填中性默认值，页面只展示 nickname/avatar） */
export function mapAuthor(a: BackendAuthor | null | undefined): UserVO {
  return {
    id: a?.id ?? 0,
    username: '',
    nickname: a?.nickname ?? '佚名',
    bio: null,
    avatarUrl: a?.avatarUrl ?? null,
    status: 1,
    role: 'USER',
    createdAt: '',
  }
}

/** 后端 PageVO { records, total, page, size } → 旧 PageResult { records, total, pageNum, pageSize } */
export function mapPage<T, R>(pageVO: { records: T[]; total: number; page: number; size: number } | null | undefined,
                              mapItem: (item: T) => R): { total: number; records: R[]; pageNum: number; pageSize: number } {
  const p = pageVO ?? { records: [], total: 0, page: 1, size: 10 }
  return { total: p.total, records: (p.records || []).map(mapItem), pageNum: p.page, pageSize: p.size }
}
