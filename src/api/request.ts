import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import type { R } from '@/types'

const instance: AxiosInstance = axios.create({
  baseURL: '',
  timeout: 180000,
  headers: { 'Content-Type': 'application/json' },
})

const SKIP_REFRESH_PATHS = ['/user/login', '/user/register', '/user/token/refresh', '/user/forgot-password', '/user/reset-password']
let isRefreshing = false
let pendingRequests: Array<(token: string) => void> = []

function onTokenRefreshed(newToken: string) {
  pendingRequests.forEach((cb) => cb(newToken))
  pendingRequests = []
}

function addPendingRequest(cb: (token: string) => void) {
  pendingRequests.push(cb)
}

// ---- 请求拦截：添加 token 和 X-User-Id ----
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo)
        if (user.id) {
          config.headers['X-User-Id'] = String(user.id)
        }
      } catch {}
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ---- 响应拦截：统一处理错误 ----
instance.interceptors.response.use(
  (response: AxiosResponse<R>) => {
    const res = response.data
    if (res == null || typeof res !== 'object') return response
    // Agent 响应 {reply, session_id, ...} 包装为 {code:200, data:{...}} 以匹配R<T>格式
    if ((res as any).reply !== undefined) {
      const body = res as any
      return { ...response, data: { code: 200, message: 'success', data: { reply: body.reply, session_id: body.session_id, tool_calls_made: body.tool_calls_made || [] } } }
    }
    if (res.code === 200 || res.code === 0) return response
    // 非 R<T> 格式的响应（如 Agent 的 tasks/profile/history），直接放行
    if (res.code == null) return response
    if (res.code !== 500 || !res.message?.includes('Authorization')) {
      ElMessage.error(res.message || '请求失败')
    }
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  async (error) => {
    const config = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    if (error.response?.status === 401 && !config._retry) {
      const url = config.url || ''
      if (SKIP_REFRESH_PATHS.some((p) => url.includes(p))) {
        localStorage.removeItem('token')
        localStorage.removeItem('userInfo')
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (!isRefreshing) {
        isRefreshing = true
        const oldToken = localStorage.getItem('token')
        try {
          const res = await axios.post('/user/token/refresh', null, {
            headers: oldToken ? { Authorization: `Bearer ${oldToken}` } : {},
          })
          const newToken = res.data?.data?.token
          if (newToken) {
            localStorage.setItem('token', newToken)
            onTokenRefreshed(newToken)
          }
        } catch {
          localStorage.removeItem('token')
          localStorage.removeItem('userInfo')
          window.location.href = '/login'
          return Promise.reject(error)
        } finally {
          isRefreshing = false
        }
      }

      return new Promise((resolve) => {
        addPendingRequest((token: string) => {
          config.headers.Authorization = `Bearer ${token}`
          config._retry = true
          resolve(instance(config))
        })
      })
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      window.location.href = '/login'
      return Promise.reject(error)
    }
    ElMessage.error(error.message || '网络异常')
    return Promise.reject(error)
  },
)

export function get<T>(url: string, params?: Record<string, unknown>): Promise<R<T>> {
  return instance.get(url, { params }).then((res) => res.data as R<T>)
}

export function post<T>(url: string, data?: unknown): Promise<R<T>> {
  return instance.post(url, data).then((res) => res.data as R<T>)
}

export function put<T>(url: string, data?: unknown, params?: Record<string, unknown>): Promise<R<T>> {
  return instance.put(url, data, { params }).then((res) => res.data as R<T>)
}

export function del<T>(url: string): Promise<R<T>> {
  return instance.delete(url).then((res) => res.data as R<T>)
}

export default instance
