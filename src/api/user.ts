import { get, post, put } from './request'
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UserUpdateRequest,
  UserVO,
} from '@/types'

// ========== 认证 API（/api/auth，新后端单体） ==========

/** 注册（data 为 null，不读返回值） */
export function register(data: RegisterRequest) {
  return post<void>('/api/auth/register', data)
}

/** 登录（期望 data = { token, userInfo }） */
export function login(data: LoginRequest) {
  return post<LoginResponse>('/api/auth/login', data)
}

/** 登出（白名单接口，后端靠 Authorization 头里的 token 拉黑） */
export function logout() {
  return post<void>('/api/auth/logout')
}

/** 获取当前用户信息 */
export function getUserInfo() {
  return get<UserVO>('/api/user/info')
}

/** 更新用户资料 */
export function updateUserInfo(data: UserUpdateRequest) {
  // 真实后端（契约 §3.1.1）：PUT /api/user/info，只更新传入的非空字段
  return put<UserVO>('/api/user/info', data)
}

// ========== 用户 API ==========

/** 根据 ID 获取用户公开资料（用户主页） */
export function getUserById(id: number) {
  return get<UserVO>(`/api/user/${id}`)
}
