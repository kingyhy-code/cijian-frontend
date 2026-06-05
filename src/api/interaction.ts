import { get, post, put, del } from './request'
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

// ========== 点赞 ==========

export function toggleLike(data: LikeRequest) {
  return post<boolean>('/like/toggle', data)
}

export function checkLike(targetType: number, targetId: number) {
  return get<boolean>('/like/check', { targetType, targetId })
}

// ========== 评论 ==========

export function createComment(data: CommentCreateRequest) {
  return post<CommentVO>('/comment', data)
}

export function updateComment(commentId: number, content: string) {
  return put<CommentVO>('/comment', { commentId, content })
}

export function deleteComment(id: number) {
  return del(`/comment/${id}`)
}

export function listComments(workId: number, pageNum = 1, pageSize = 20) {
  return get<CommentVO[]>(`/comment/work/${workId}`, { pageNum, pageSize })
}

// ========== 收藏 ==========

export function addCollection(data: CollectionRequest) {
  return post<CollectVO>('/collection', data)
}

export function removeCollection(id: number) {
  return del(`/collection/${id}`)
}

export function listCollections(collectionType?: number, pageNum = 1, pageSize = 20) {
  return get<CollectVO[]>('/collection/list', { collectionType, pageNum, pageSize })
}

export function checkCollection(collectionType: number, targetId: number) {
  return get<boolean>('/collection/check', { collectionType, targetId })
}

// ========== 批注 ==========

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

// ========== 关注 ==========

export function toggleFollow(data: FollowRequest) {
  return post<boolean>('/follow/toggle', data)
}

export function checkFollow(followedId: number) {
  return get<boolean>('/follow/check', { followedId })
}

export function listFollowing(userId: number, pageNum = 1, pageSize = 20) {
  return get<FollowVO[]>(`/follow/following/${userId}`, { pageNum, pageSize })
}

export function listFollowers(userId: number, pageNum = 1, pageSize = 20) {
  return get<FollowVO[]>(`/follow/followers/${userId}`, { pageNum, pageSize })
}

export function countFollowers(userId: number) {
  return get<number>(`/follow/count/followers/${userId}`)
}

export function countFollowing(userId: number) {
  return get<number>(`/follow/count/following/${userId}`)
}
