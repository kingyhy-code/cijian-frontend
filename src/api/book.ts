import { get } from './request'

// ---- 名家短篇书库（开题模块 2"赏"：分类浏览 / 正文阅读 / 关键词检索）----

export interface BookItem {
  id: number
  title: string
  author: string
  summary: string | null
  category: string
  createdAt: string
}

export interface BookDetail extends BookItem {
  /** 正文全文，段落以 \n\n 分隔 */
  content: string
}

/** 书籍列表（分页；category 分类筛选、keyword 检索书名/作者/简介/正文，均可选） */
export function getBookList(params: { page?: number; size?: number; category?: string; keyword?: string }) {
  return get<{ records: BookItem[]; total: number; page: number; size: number }>('/api/book/list', params)
    .then((res) => ({
      ...res,
      data: { total: res.data?.total ?? 0, records: res.data?.records ?? [] },
    }))
}

/** 分类列表（去重字符串数组，供筛选下拉） */
export function getBookCategories() {
  return get<string[]>('/api/book/categories')
}

/** 书籍详情（阅读页，含全文） */
export function getBookDetail(id: number) {
  return get<BookDetail>(`/api/book/${id}`)
}
