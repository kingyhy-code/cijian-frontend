import { get, post, put } from './request'

export interface NotificationVO {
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

export interface ConversationVO {
  id: number
  otherUserId: number
  otherUserName: string
  otherUserAvatar: string | null
  lastMessage: string
  lastMessageAt: string
  unreadCount: number
}

export interface MessageVO {
  id: number
  conversationId: number
  senderId: number
  content: string
  isRead: number
  createdAt: string
}

// 通知/私信模块暂未迁移到新后端单体（契约第 6 节），全部静默容错：
// 布局页每 30s 轮询未读数，失败不弹全局错误 toast，模块就绪后自动恢复

/** 通知列表 */
export function listNotifications(pageNum: number, pageSize: number) {
  return get<NotificationVO[]>('/notification/list', { pageNum, pageSize }, true)
}

/** 未读通知数 */
export function countUnreadNotifications() {
  return get<number>('/notification/unread-count', undefined, true)
}

/** 标记已读 */
export function markNotificationRead(id: number) {
  return put(`/notification/${id}/read`, undefined, undefined, true)
}

/** 会话列表 */
export function listConversations() {
  return get<ConversationVO[]>('/message/conversations', undefined, true)
}

/** 获取私信 */
export function getMessages(conversationId: number, pageNum: number = 1, pageSize: number = 50) {
  return get<MessageVO[]>(`/message/${conversationId}`, { pageNum, pageSize }, true)
}

/** 发送私信（失败由调用方提示） */
export function sendMessage(receiverId: number, content: string) {
  return post<MessageVO>('/message/send', { receiverId, content }, true)
}

/** 标记会话已读 */
export function markMessagesRead(conversationId: number) {
  return put(`/message/${conversationId}/read`, undefined, undefined, true)
}

/** 未读私信数 */
export function countUnreadMessages() {
  return get<number>('/message/unread-count', undefined, true)
}
