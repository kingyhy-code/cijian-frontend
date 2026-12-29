import axios, { type AxiosInstance, type AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'
import type { R } from '@/types'
import { mockAdapter, isRealApi, MOCK_ENABLED } from '@/mock'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** 静默请求：失败时不弹全局错误提示（用于后端暂未就绪、允许失败的接口） */
    silent?: boolean
  }
}

const instance: AxiosInstance = axios.create({
  baseURL: '',
  timeout: 180000,
  headers: { 'Content-Type': 'application/json' },
})

// ---- 演示 Mock 拦截（src/mock/index.ts 中 MOCK_ENABLED 开关）----
// 白名单（/api/auth、/api/user、/api/agent、/api/ai）仍走真实后端，
// 其余模块（书库/广场/后台/搜索/互动等）返回内存静态数据
const defaultAdapter = axios.getAdapter(axios.defaults.adapter)
instance.defaults.adapter = async (config) => {
  if (MOCK_ENABLED && !isRealApi(config.url)) {
    return mockAdapter(config as never)
  }
  return defaultAdapter(config)
}

/** 401 统一处理：清本地凭证并跳登录页（携带 redirect）；SSE 等非 axios 请求也复用 */
export function handle401(message?: string) {
  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')
  // 已在登录页（如登录接口本身返回 401），只提示不跳转
  if (window.location.pathname === '/login') {
    ElMessage.error(message || '未登录或登录已失效')
    return
  }
  const redirect = encodeURIComponent(window.location.pathname + window.location.search)
  // 用 replace 而非 href：不把当前（已失效的）受保护页面压入历史栈，避免后退时又弹回登录页
  window.location.replace(`/login?redirect=${redirect}`)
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

// ---- 响应拦截：HTTP status 与 body.code 双重判断 ----
instance.interceptors.response.use(
  (response: AxiosResponse<R>) => {
    const res = response.data
    if (res == null || typeof res !== 'object') return response
    // Agent 响应 {reply, session_id, ...} 包装为 {code:200, data:{...}} 以匹配R<T>格式
    if ((res as any).reply !== undefined) {
      const body = res as any
      return {
        ...response,
        data: { code: 200, message: 'success', data: { reply: body.reply, session_id: body.session_id, tool_calls_made: body.tool_calls_made || [] } },
      }
    }
    if (res.code === 200 || res.code === 0) return response
    // 非 R<T> 格式的响应（如 Agent 的 tasks/profile/history），直接放行
    if (res.code == null) return response
    // HTTP 200 但业务 code 为 401 的防御处理
    if (res.code === 401) {
      handle401(res.message)
      return Promise.reject(new Error(res.message || '未登录或登录已失效'))
    }
    if (!response.config.silent) ElMessage.error(res.message || '请求失败')
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  (error) => {
    const status = error.response?.status
    const body = error.response?.data as { code?: number; message?: string } | undefined
    // 401：token 过期/被登出拉黑/无效，统一清凭证跳登录
    if (status === 401 || body?.code === 401) {
      handle401(body?.message)
      return Promise.reject(new Error(body?.message || '未登录或登录已失效'))
    }
    const msg = body?.message || error.message || '网络异常'
    if (!error.config?.silent) ElMessage.error(msg)
    return Promise.reject(new Error(msg))
  },
)

export function get<T>(url: string, params?: Record<string, unknown>, silent = false): Promise<R<T>> {
  return instance.get(url, { params, silent }).then((res) => res.data as R<T>)
}

export function post<T>(url: string, data?: unknown, silent = false): Promise<R<T>> {
  return instance.post(url, data, { silent }).then((res) => res.data as R<T>)
}

export function put<T>(url: string, data?: unknown, params?: Record<string, unknown>, silent = false): Promise<R<T>> {
  return instance.put(url, data, { params, silent }).then((res) => res.data as R<T>)
}

export function del<T>(url: string, silent = false): Promise<R<T>> {
  return instance.delete(url, { silent }).then((res) => res.data as R<T>)
}

export default instance
