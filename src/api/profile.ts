import { get } from './request'
import type {
  UserStatsVO,
  TagStatVO,
  LianciReportVO,
  CollectionExportVO,
} from '@/types'

// ========== 个人空间 API ==========

/** 用户统计数据 */
export function getUserStats(userId: number) {
  return get<UserStatsVO>(`/profile/stats/${userId}`)
}

/** 用户标签统计 */
export function getUserTagStats(userId: number) {
  return get<TagStatVO[]>(`/profile/tags/${userId}`)
}

/** 炼词窗成长报告 */
export function getLianciReport(userId: number) {
  return get<LianciReportVO>(`/profile/lianci/${userId}`)
}

/** 收藏夹导出 */
export function exportCollections(userId: number) {
  return get<CollectionExportVO>(`/profile/collections/export/${userId}`)
}
