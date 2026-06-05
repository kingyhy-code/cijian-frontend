import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

/** 格式化日期：2025-01-15 */
type DateInput = string | number | Date | null | undefined

export function formatDate(date?: DateInput): string {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD')
}

/** 格式化日期时间：2025-01-15 14:30 */
export function formatDateTime(date?: DateInput): string {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

/** 相对时间：3分钟前、2小时前、3天前 */
export function fromNow(date?: DateInput): string {
  if (!date) return ''
  const d = dayjs(date)
  const diffMinutes = dayjs().diff(d, 'minute')
  if (diffMinutes < 1) return '刚刚'
  if (diffMinutes < 60) return `${diffMinutes}分钟前`
  const diffHours = dayjs().diff(d, 'hour')
  if (diffHours < 24) return `${diffHours}小时前`
  const diffDays = dayjs().diff(d, 'day')
  if (diffDays < 30) return `${diffDays}天前`
  return formatDate(date)
}
