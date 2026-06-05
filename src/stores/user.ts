import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  login as loginApi,
  register as registerApi,
  getUserInfo,
} from '@/api/user'
import type { UserVO, LoginRequest, RegisterRequest } from '@/types'

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const userInfo = ref<UserVO | null>(
    JSON.parse(localStorage.getItem('userInfo') || 'null'),
  )

  /** 登录 */
  async function login(data: LoginRequest) {
    const res = await loginApi(data)
    const { token: t, userInfo: u } = res.data
    token.value = t
    userInfo.value = u
    if (t) localStorage.setItem('token', t)
    localStorage.setItem('userInfo', JSON.stringify(u))
    return u
  }

  /** 注册 */
  async function register(data: RegisterRequest) {
    const res = await registerApi(data)
    const { token: t, userInfo: u } = res.data
    token.value = t
    userInfo.value = u
    if (t) localStorage.setItem('token', t)
    localStorage.setItem('userInfo', JSON.stringify(u))
    return u
  }

  /** 获取用户信息（刷新页面时恢复） */
  async function fetchUserInfo() {
    try {
      const res = await getUserInfo()
      userInfo.value = res.data
      localStorage.setItem('userInfo', JSON.stringify(res.data))
    } catch {
      // token 失效
      clearAuth()
    }
  }

  /** 登出 */
  function logout() {
    clearAuth()
    window.location.href = '/'
  }

  function clearAuth() {
    token.value = null
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }

  const isLoggedIn = computed(() => !!userInfo.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')

  return {
    token,
    userInfo,
    login,
    register,
    isAdmin,
    fetchUserInfo,
    logout,
    isLoggedIn,
  }
})
