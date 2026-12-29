import { get, post } from './request'
import { mapAuthor, mapPage, type BackendAuthor } from './adapt'
import type {
  CommentVO,
  CommentCreateRequest,
  LikeRequest,
  CollectVO,
  FollowVO,
  FollowRequest,
} from '@/types'

// ========== 互动 API（全部对齐后端单体 /api/post /api/user） ==========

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

/** 点赞/取消（切换语义） */
export function toggleLike(data: LikeRequest) {
  return post<boolean>(`/api/post/${data.targetId}/like`)
}

// ========== 评论 ==========

export function createComment(data: CommentCreateRequest) {
  return post<any>(`/api/post/${data.workId}/comment`, {
    content: data.content,
    parentId: data.parentId,
  }).then((res) => ({ ...res, data: mapComment(res.data) }))
}

/** 评论列表（两段式楼中楼）：后端根评论分页，一次拉大页近似全量 */
export function listComments(workId: number, pageNum = 1, pageSize = 200) {
  return get<{ records: any[]; total: number; page: number; size: number }>(
    `/api/post/${workId}/comments`, { page: pageNum, size: pageSize },
  ).then((res) => ({ ...res, data: (res.data?.records || []).map(mapComment) }))
}

// ========== 收藏 ==========

/** 收藏/取消收藏（切换语义）：true=已收藏 / false=已取消 */
export function toggleFavorite(postId: number) {
  return post<boolean>(`/api/post/${postId}/favorite`)
}

/** 我的收藏列表（收藏的作品） */
export function listCollections(collectionType?: number, pageNum = 1, pageSize = 20) {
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

// ========== 关注 ==========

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
