import { get, post } from './request'
import { mapAuthor, mapPage, type BackendAuthor } from './adapt'
import type {
  WorkVO,
  WorkSimpleVO,
  WorkPublishRequest,
  WorkListQuery,
  PageResult,
} from '@/types'

// ========== 作品 API（对齐后端单体 /api/post/*，契约 §8） ==========

/** 新后端 PostListVO → 旧 WorkSimpleVO（页面类型零改动） */
function mapPostSimple(vo: any): WorkSimpleVO {
  return {
    id: vo.id,
    title: vo.title,
    summary: vo.summary ?? null,
    contentPreview: vo.summary ?? null,
    coverUrl: null,
    isInspiration: 0,
    isMasterpiece: 0,
    source: vo.source,
    originalAuthor: null,
    country: null,
    viewCount: vo.viewCount ?? 0,
    likeCount: vo.likeCount ?? 0,
    commentCount: vo.commentCount ?? 0,
    collectCount: 0,
    inspirationRefCount: 0,
    publishedAt: vo.createdAt ?? null,
    updatedAt: null,
    author: mapAuthor(vo.author as BackendAuthor),
  }
}

/** 发布作品（后端 PublishDTO：title/content 必填，type 可选：原创/随笔/习作） */
export function publishWork(data: WorkPublishRequest) {
  return post<number>('/api/post/publish', {
    title: data.title,
    content: data.content,
    type: data.type,
    aiAssisted: !!data.aiAssisted,
  })
}

/** 作品列表（分页；orderBy=hot 走热度排序，默认按创建时间倒序） */
export function listWorks(params: WorkListQuery) {
  const query: Record<string, unknown> = {
    page: params.pageNum ?? 1,
    size: params.pageSize ?? 10,
  }
  if (params.type) query.type = params.type
  if (params.keyword) query.keyword = params.keyword
  if (params.orderBy) query.orderBy = params.orderBy
  return get<{ records: any[]; total: number; page: number; size: number }>('/api/post/list', query)
    .then((res) => ({ ...res, data: mapPage(res.data, mapPostSimple) }) as { code: number; message: string; data: PageResult<WorkSimpleVO> })
}

/** 获取作品详情（真实接口含全文 + liked/favorited/followed 状态） */
export function getWorkById(id: number) {
  return get<any>(`/api/post/${id}`).then((res) => {
    const vo = res.data
    const mapped: WorkVO = vo ? {
      ...mapPostSimple(vo),
      summary: null,
      content: vo.content ?? '',
      contentType: 1,
      coverUrl: null,
      isInspiration: 0,
      isMasterpiece: 0,
      originalAuthor: null,
      country: null,
      inspirationFrom: null,
      topicId: null,
      topicName: null,
      collectCount: 0,
      inspirationRefCount: 0,
      status: 1,
      publishedAt: vo.createdAt ?? null,
      createdAt: vo.createdAt ?? '',
      updatedAt: vo.createdAt ?? '',
      liked: !!vo.liked,
      favorited: !!vo.favorited,
      followed: !!vo.followed,
    } : null as unknown as WorkVO
    return { ...res, data: mapped }
  })
}
