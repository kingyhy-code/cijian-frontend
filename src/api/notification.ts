import { get, post } from './request'
import { mapAuthor, type BackendAuthor } from './adapt'

/** 站内通知（后端 /api/notification/*）：谁 + 做了什么 + 时间 */

export interface AppNotification {
  id: number
  /** like 点赞 / comment 评论 / reply 回复 / follow 关注 */
  type: 'like' | 'comment' | 'reply' | 'follow'
  postId: number | null
  postTitle: string | null
  content: string | null
  read: boolean
  createdAt: string
  actor: { id: number; nickname: string; avatarUrl: string | null }
}

function mapNotification(n: any): AppNotification {
  return {
    id: n.id,
    type: n.type,
    postId: n.postId ?? null,
    postTitle: n.postTitle ?? null,
    content: n.content ?? null,
    read: !!n.read,
    createdAt: n.createdAt,
    actor: mapAuthor(n.actor as BackendAuthor),
  }
}

export function listNotifications(page = 1, size = 10) {
  return get<{ records: any[]; total: number }>('/api/notification/list', { page, size })
    .then((res) => ({ ...res, data: (res.data?.records ?? []).map(mapNotification) }))
}

/** 未读数（顶栏红点）；静默失败，拿不到就当作 0 */
export function getUnreadCount() {
  return get<number>('/api/notification/unread-count', undefined, true)
}

export function markAllRead() {
  return post<boolean>('/api/notification/read-all')
}
