import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  login as loginApi,
  logout as logoutApi,
  getUserInfo,
} from '@/api/user'
import type { UserVO, LoginRequest } from '@/types'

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

  /** 登出：先调后端接口拉黑 token，再清本地 */
  async function logout() {
    try {
      await logoutApi()
    } catch {
      // 后端登出失败也继续清本地
    } finally {
      clearAuth()
      window.location.href = '/'
    }
  }

  function clearAuth() {
    token.value = null
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }

  const isLoggedIn = computed(() => !!userInfo.value)
  const isAdmin = computed(() => (userInfo.value?.role || '').toUpperCase() === 'ADMIN')

  return {
    token,
    userInfo,
    login,
    isAdmin,
    fetchUserInfo,
    logout,
    isLoggedIn,
  }
})
