import { get, post, put } from './request'
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UserUpdateRequest,
  UserVO,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from '@/types'

// ========== 用户 API ==========

/** 注册 */
export function register(data: RegisterRequest) {
  return post<LoginResponse>('/user/register', data)
}

/** 登录 */
export function login(data: LoginRequest) {
  return post<LoginResponse>('/user/login', data)
}

/** 获取当前用户信息 */
export function getUserInfo() {
  return get<UserVO>('/user/info')
}

/** 更新用户资料 */
export function updateUserInfo(data: UserUpdateRequest) {
  return put<UserVO>('/user/info', data)
}

/** 修改密码 */
export function changePassword(data: ChangePasswordRequest) {
  return post('/user/password', data)
}

/** 登出 */
export function logout() {
  return post('/user/logout')
}

/** 根据 ID 获取用户 */
export function getUserById(id: number) {
  return get<UserVO>(`/user/${id}`)
}

/** 刷新 Token */
export function refreshToken() {
  return post<LoginResponse>('/user/token/refresh')
}

/** 忘记密码 */
export function forgotPassword(data: ForgotPasswordRequest) {
  return post('/user/forgot-password', data)
}

/** 重置密码 */
export function resetPassword(data: ResetPasswordRequest) {
  return post('/user/reset-password', data)
}

/** 验证邮箱 */
export function verifyEmail(code: string) {
  return post(`/user/verify-email?code=${encodeURIComponent(code)}`)
}
