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

/** 通知列表 */
export function listNotifications(pageNum: number, pageSize: number) {
  return get<NotificationVO[]>('/notification/list', { pageNum, pageSize })
}

/** 未读通知数 */
export function countUnreadNotifications() {
  return get<number>('/notification/unread-count')
}

/** 标记已读 */
export function markNotificationRead(id: number) {
  return put(`/notification/${id}/read`)
}

/** 会话列表 */
export function listConversations() {
  return get<ConversationVO[]>('/message/conversations')
}

/** 获取私信 */
export function getMessages(conversationId: number, pageNum: number = 1, pageSize: number = 50) {
  return get<MessageVO[]>(`/message/${conversationId}`, { pageNum, pageSize })
}

/** 发送私信 */
export function sendMessage(receiverId: number, content: string) {
  return post<MessageVO>('/message/send', { receiverId, content })
}

/** 标记会话已读 */
export function markMessagesRead(conversationId: number) {
  return put(`/message/${conversationId}/read`)
}

/** 未读私信数 */
export function countUnreadMessages() {
  return get<number>('/message/unread-count')
}
