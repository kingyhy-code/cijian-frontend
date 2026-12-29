import { get, post, put, del } from './request'
import { mapAuthor, mapPage, type BackendAuthor } from './adapt'
import type {
  CommentVO,
  CommentCreateRequest,
  LikeRequest,
  CollectVO,
  CollectionRequest,
  AnnotationVO,
  AnnotationRequest,
  FollowVO,
  FollowRequest,
} from '@/types'

// ========== 互动 API ==========
// 已对齐新后端单体（契约 §8 / §3.2）：点赞/评论/收藏/关注走 /api/post /api/user；
// 批注后端暂无，保留旧路径（mock 演示）。
// mapComment 把后端楼中楼结构（根评论带 replies）映射成旧页面用的 children 树。

function mapComment(c: any): CommentVO {
  return {
    id: c.id,
    workId: c.postId,
    userId: c.author?.id ?? 0,
    userInfo: mapAuthor(c.author as BackendAuthor),
    parentId: c.replyToUserId ?? 0,
    content: c.content,
    likeCount: 0,
    replyCount: (c.replies || []).length,
    status: 1,
    createdAt: c.createdAt ?? '',
    children: (c.replies || []).map((r: any) => ({
      ...mapComment(r),
      children: [],
    })),
  }
}

// ========== 点赞 ==========

/** 点赞/取消（切换语义）。targetType=1 作品 → 真实接口；其他类型（句子赞）走旧路径 mock */
export function toggleLike(data: LikeRequest) {
  if (data.targetType === 1) {
    return post<boolean>(`/api/post/${data.targetId}/like`)
  }
  return post<boolean>('/like/toggle', data)
}

export function checkLike(targetType: number, targetId: number) {
  return get<boolean>('/like/check', { targetType, targetId })
}

// ========== 评论 ==========

export function createComment(data: CommentCreateRequest) {
  return post<any>(`/api/post/${data.workId}/comment`, {
    content: data.content,
    parentId: data.parentId,
  }).then((res) => ({ ...res, data: mapComment(res.data) }))
}

export function updateComment(commentId: number, content: string) {
  return put<CommentVO>('/comment', { commentId, content })
}

export function deleteComment(id: number) {
  return del(`/comment/${id}`)
}

/** 评论列表（两段式楼中楼）：后端根评论分页，一次拉大页近似全量 */
export function listComments(workId: number, pageNum = 1, pageSize = 200) {
  return get<{ records: any[]; total: number; page: number; size: number }>(
    `/api/post/${workId}/comments`, { page: pageNum, size: pageSize },
  ).then((res) => ({ ...res, data: (res.data?.records || []).map(mapComment) }))
}

// ========== 收藏 ==========

/**
 * 收藏/取消收藏（切换语义）：true=已收藏 / false=已取消。
 * 供详情页实心态切换（旧 add/removeCollection 是记录 id 语义，后端 toggle 需要 postId）。
 */
export function toggleFavorite(postId: number) {
  return post<boolean>(`/api/post/${postId}/favorite`)
}

export function addCollection(data: CollectionRequest) {
  return post<CollectVO>('/collection', data)
}

export function removeCollection(id: number) {
  return del(`/collection/${id}`)
}

/** 我的收藏列表（真实接口，返回收藏的作品列表项） */
export function listCollections(collectionType?: number, pageNum = 1, pageSize = 20) {
  if (collectionType === undefined || collectionType === 1) {
    return get<{ records: any[]; total: number; page: number; size: number }>(
      '/api/post/favorites', { page: pageNum, size: pageSize },
    ).then((res) => ({
      ...res,
      data: mapPage(res.data, (vo: any): CollectVO => ({
        id: vo.id,
        collectionType: 1,
        targetId: vo.id,
        workId: vo.id,
        sentenceIndex: null,
        note: null,
        workTitle: vo.title,
        workAuthor: vo.author?.nickname ?? null,
        createdAt: vo.createdAt ?? '',
      })),
    }))
  }
  return get<CollectVO[]>('/collection/list', { collectionType, pageNum, pageSize })
}

export function checkCollection(collectionType: number, targetId: number) {
  return get<boolean>('/collection/check', { collectionType, targetId })
}

// ========== 批注（后端暂无，mock） ==========

export function createAnnotation(data: AnnotationRequest) {
  return post<AnnotationVO>('/annotation', data)
}

export function updateAnnotation(id: number, content: string) {
  return put<AnnotationVO>(`/annotation/${id}`, null, { params: { content } })
}

export function deleteAnnotation(id: number) {
  return del(`/annotation/${id}`)
}

export function listAnnotations(workId: number, sentenceIndex?: number) {
  return get<AnnotationVO[]>(`/annotation/work/${workId}`, { sentenceIndex })
}

// ========== 关注（真实接口，契约 §3.2） ==========

function mapFollow(vo: any, fallbackId: number): FollowVO {
  return {
    id: vo.id,
    followerId: fallbackId,
    followedId: vo.id,
    status: 1,
    userInfo: mapAuthor(vo as BackendAuthor),
  }
}

/** 关注/取关（切换语义）：true=已关注 */
export function toggleFollow(data: FollowRequest) {
  return post<boolean>(`/api/user/${data.followedId}/follow`)
}

/** 当前用户是否已关注目标用户 */
export function checkFollow(followedId: number) {
  return get<boolean>(`/api/user/${followedId}/follow/check`)
}

export function listFollowing(userId: number, pageNum = 1, pageSize = 20) {
  return get<{ records: any[]; total: number; page: number; size: number }>(
    '/api/user/following', { page: pageNum, size: pageSize },
  ).then((res) => ({ ...res, data: mapPage(res.data, (vo) => mapFollow(vo, userId)) }))
}

export function listFollowers(userId: number, pageNum = 1, pageSize = 20) {
  return get<{ records: any[]; total: number; page: number; size: number }>(
    '/api/user/followers', { page: pageNum, size: pageSize },
  ).then((res) => ({ ...res, data: mapPage(res.data, (vo) => mapFollow(vo, vo.id)) }))
}

/** 粉丝/关注计数：拉 1 条取 total（后端暂无 count 专接口） */
export function countFollowers(userId: number) {
  return get<{ total: number }>('/api/user/followers', { page: 1, size: 1 })
    .then((res) => ({ ...res, data: res.data?.total ?? 0 }))
}

export function countFollowing(userId: number) {
  return get<{ total: number }>('/api/user/following', { page: 1, size: 1 })
    .then((res) => ({ ...res, data: res.data?.total ?? 0 }))
}
