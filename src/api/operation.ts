import { get, post, put, del } from './request'
import type { PageResult } from '@/types'

export interface SensitiveWord {
  id: number; word: string; replacement: string | null; level: number
  createdAt: string; updatedAt: string
}
export interface OpWork { id: number; title: string; authorId: number; status: number; createTime: string; content?: string; summary?: string; originalAuthor?: string; coverUrl?: string }
export interface MasterpieceVO { id: number; title: string; originalAuthor: string | null; country: string | null; summary: string | null; content: string; coverUrl: string | null; viewCount: number; likeCount: number; commentCount: number; collectCount: number; publishedAt: string; createTime: string }
export interface TagVO { id: number; name: string; useCount: number }
export interface OpUser { id: number; nickname: string; email: string; status: number; createTime: string }
export interface DashboardStats { userCount: number; workCount: number; pendingReview: number; publishedWorks: number; rejectedWorks: number }

// 看板
export function getDashboard() { return get<DashboardStats>('/api/operation/dashboard/stats') }

// 审核
export function getPendingWorks(pageNum = 1, pageSize = 10) {
  return get<PageResult<OpWork>>('/api/operation/review/pending', { pageNum, pageSize })
}
export function getAllWorks(status?: number, pageNum = 1, pageSize = 10) {
  return get<PageResult<OpWork>>('/api/operation/review', { status, pageNum, pageSize })
}
export function approveWork(id: number) { return put(`/api/operation/review/${id}/approve`) }
export function rejectWork(id: number) { return put(`/api/operation/review/${id}/reject`) }
export function deleteWork(id: number) { return del(`/api/operation/review/${id}`) }
export function forceDeleteWork(id: number) { return del(`/api/operation/review/${id}/force`) }
export function getReviewStats() { return get<{ pending: number; published: number; rejected: number; total: number }>('/api/operation/review/stats') }

// 敏感词
export function listSensitiveWords(pageNum = 1, pageSize = 20) {
  return get<PageResult<SensitiveWord>>('/api/operation/sensitive-word', { pageNum, pageSize })
}
export function addSensitiveWord(word: string, replacement?: string, level = 1) {
  return post<SensitiveWord>(`/api/operation/sensitive-word?word=${encodeURIComponent(word)}&replacement=${encodeURIComponent(replacement || '')}&level=${level}`)
}
export function deleteSensitiveWord(id: number) { return del(`/api/operation/sensitive-word/${id}`) }
export function checkSensitive(text: string) { return post<boolean>('/api/operation/sensitive-word/check', text) }

// 用户管理
export function listUsers(pageNum = 1, pageSize = 10) {
  return get<PageResult<OpUser>>('/api/operation/users', { pageNum, pageSize })
}
export function disableUser(id: number) { return put(`/api/operation/users/${id}/disable`) }
export function enableUser(id: number) { return put(`/api/operation/users/${id}/enable`) }
export function deleteUser(id: number) { return del(`/api/operation/users/${id}`) }
export function forceDeleteUser(id: number) { return del(`/api/operation/users/${id}/force`) }

// 名家作品
export function listMasterpieces(pageNum = 1, pageSize = 20, country?: string) {
  return get<PageResult<MasterpieceVO>>('/api/operation/masterpiece', { pageNum, pageSize, country })
}
export function createMasterpiece(data: { title: string; content: string; author?: string; dynasty?: string; country?: string; summary?: string; coverUrl?: string; tagNames?: string[] }) {
  return post<number>('/api/operation/masterpiece', data)
}
export function updateMasterpiece(id: number, data: Record<string, unknown>) {
  return put(`/api/operation/masterpiece/${id}`, data)
}
export function deleteMasterpiece(id: number) { return del(`/api/operation/masterpiece/${id}`) }
export function forceDeleteMasterpiece(id: number) { return del(`/api/operation/masterpiece/${id}/force`) }
export function getMasterpieceCountries() { return get<string[]>('/api/operation/masterpiece/countries') }

// 文件上传
import instance from './request'
export function uploadImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return instance.post('/api/upload/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data) as Promise<{ code: number; message: string; data: { url: string } }>
}

// 标签管理
export function listTags(pageNum = 1, pageSize = 100) {
  return get<PageResult<TagVO>>('/api/operation/tags', { pageNum, pageSize })
}
export function createTag(name: string) { return post<number>('/api/operation/tags', { name }) }
export function updateTag(id: number, name: string) { return put(`/api/operation/tags/${id}`, { name }) }
export function deleteTag(id: number) { return del(`/api/operation/tags/${id}`) }
