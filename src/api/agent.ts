import { get, post, put } from './request'
import { handle401 } from './request'

export interface TaskItem {
  task_id: string
  plan_id: string
  step_number: number
  topic: string
  description: string
  status: 'pending' | 'in_progress' | 'completed'
  created_at: string
  completed_at: string | null
}

export interface UserTasksData {
  tasks: TaskItem[]
  total: number
  completed: number
  percentage: number
  all_done?: boolean
}

export interface ProgressSummary {
  user_id: string
  level: string
  total_writings: number
  total_exercises: number
  overall_accuracy: number
  skill_scores: Record<string, number>
  completed_tasks: number
  total_tasks: number
}

export interface Badge {
  id: string; name: string; icon: string; desc: string; earned: boolean
}

export interface AgentProfile {
  user_id: string; level: string; total_writings: number
  skill_scores: Record<string, number>
  cumulative_words: number; learning_days: number; badges: Badge[]
}

// ========== Agent 流式对话（新后端单体，SSE） ==========

/** Agent 流式对话请求体 */
export interface AgentStreamRequest {
  message: string
  /** 同一会话多轮传同一 id 延续上下文；前端自行生成（如时间戳） */
  conversationId?: number | null
}

/**
 * Agent 流式对话（SSE）
 * - POST /api/agent/chat/stream，token 走标准 Authorization: Bearer 头（fetch 可带自定义 header，token 不进 URL）
 * - 每个事件 `data:<增量token>`，直接拼接渲染；`data:[DONE]` 为流结束哨兵
 * - 连接建立前的错误（401/400）返回统一 JSON 结构
 */
export async function chatStream(
  data: AgentStreamRequest,
  onDelta: (delta: string) => void,
): Promise<void> {
  const token = localStorage.getItem('token')
  if (!token) {
    handle401()
    throw new Error('未登录或登录已失效')
  }

  const res = await fetch('/api/agent/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  // 连接建立前的错误：统一 JSON 结构 {code, message}
  if (!res.ok) {
    let msg = `请求失败(${res.status})`
    try {
      const body = await res.json()
      msg = body?.message || msg
    } catch {}
    if (res.status === 401) handle401(msg)
    throw new Error(msg)
  }

  // 非流式响应兜底（如被网关/代理拦截返回 JSON）
  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('text/event-stream')) {
    let msg = '服务端未返回流式响应'
    try {
      const body = await res.json()
      msg = body?.message || msg
    } catch {}
    throw new Error(msg)
  }

  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let done = false
  while (!done) {
    const { done: streamDone, value } = await reader.read()
    if (streamDone) break
    buffer += decoder.decode(value, { stream: true })
    // SSE 事件按行解析，最后一行可能不完整，留在 buffer
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const text = line.replace(/\r$/, '')
      if (!text.startsWith('data:')) continue
      const payload = text.slice(5)
      if (payload === '[DONE]') {
        done = true
        break
      }
      // 兼容 `data: xxx`（标准 SSE 空格）与 `data:xxx`（契约格式）
      if (payload) onDelta(payload.startsWith(' ') ? payload.slice(1) : payload)
    }
  }
}

// ========== 异步 AI 任务（新后端单体，outbox + MQ 链路，契约 §7/§10） ==========

/** 任务记录（GET /api/agent/task/{id}） */
export interface AiTaskVO {
  id: number
  taskType: string
  title: string
  /** 0待处理 1处理中 2成功 3失败 */
  status: number
  retryCount: number
  errorMsg: string | null
  /** 成功后为业务结果 JSON 字符串（如 {"assessmentId":1}） */
  result: string | null
  createdAt: string
  updatedAt: string
}

/** 提交异步 AI 任务（秒回 taskId，结果走轮询/SSE）；后端返回 Result<Long>，data 即 taskId，这里统一包装成 { taskId } */
export function submitAiTask(url: string, body: Record<string, unknown>) {
  return post<number | { taskId: number }>(url, body).then((res) => {
    const raw = res.data as unknown
    const taskId = typeof raw === 'number' ? raw : Number((raw as { taskId?: number } | null)?.taskId ?? 0)
    return { ...res, data: { taskId } }
  })
}

/** 文件批改上传（multipart，开题 M3-④） */
export async function submitCorrectFile(file: File) {
  const token = localStorage.getItem('token')
  if (!token) { handle401(); throw new Error('未登录或登录已失效') }
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/agent/task/correct-file', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || body?.code !== 200) {
    if (res.status === 401) handle401(body?.message)
    throw new Error(body?.message || `上传失败(${res.status})`)
  }
  // 后端返回 Result<Long>：body.data 即 taskId，统一包装成 { taskId }
  return { code: body.code as number, message: body.message as string, data: { taskId: Number(body.data) } }
}

/** 会话（含教学阶段 stage：diagnose/explain/practice/review/rewrite） */
export interface ConversationVO {
  id: number
  userId: number
  title: string
  stage: string
  createdAt: string
  updatedAt: string
}

/** 会话历史消息（role: USER / AI） */
export interface ConversationMessageVO {
  id: number
  conversationId: number
  role: string
  content: string
  createdAt: string
}

/** 新建会话（后端返回自增 id；后续对话必须带真实会话 id） */
export function createConversation() {
  return post<number>('/api/agent/conversation')
}

/** 当前用户会话列表（按最近活跃倒序，问字页侧边栏历史对话用） */
export function listConversations() {
  return get<ConversationVO[]>('/api/agent/conversations')
}

/** 某会话历史消息（后端按时间正序返回） */
export function listConversationMessages(id: number) {
  return get<ConversationMessageVO[]>(`/api/agent/conversation/${id}/messages`)
}

/** 会话详情（含当前教学阶段；silent：用于恢复本地缓存时静默校验，失败不弹错） */
export function getConversation(id: number) {
  return get<ConversationVO>(`/api/agent/conversation/${id}`, undefined, true)
}

/** 切换教学阶段（阶段决定教练本轮问什么、给什么） */
export function updateConversationStage(id: number, stage: string) {
  return put<ConversationVO>(`/api/agent/conversation/${id}/stage`, { stage })
}

/** 会话 id 本地缓存键（按用途隔离：agent 主对话 / editor 编辑器教练 / companion 阅读伴侣） */
function convStorageKey(key: string) {
  return `cijian_conv_${key}`
}

/** 取或创建某用途的会话 id（会话记忆按会话隔离，避免不同场景话题互相污染） */
export async function ensureConversation(key: string): Promise<number> {
  const cached = Number(localStorage.getItem(convStorageKey(key)) || 0)
  if (cached) return cached
  const r = await createConversation()
  const id = Number(r.data)
  if (id) localStorage.setItem(convStorageKey(key), String(id))
  return id
}

/**
 * 带会话的流式对话：自动确保会话存在；若缓存的会话已失效（后端 403「无权访问该会话」）
 * 且尚未收到任何增量，则清缓存重建会话重试一次（防换环境/清库后旧 id 失效）。
 */
export async function chatStreamWithConversation(
  key: string,
  message: string,
  onDelta: (delta: string) => void,
): Promise<void> {
  const attempt = async (): Promise<void> => {
    const id = await ensureConversation(key)
    let received = false
    try {
      await chatStream({ message, conversationId: id }, (delta) => { received = true; onDelta(delta) })
    } catch (e) {
      if (!received) localStorage.removeItem(convStorageKey(key))
      throw e
    }
  }
  try {
    await attempt()
  } catch (e: any) {
    if (String(e?.message || '').includes('无权访问')) {
      await attempt()
      return
    }
    throw e
  }
}

/** 轮询任务状态直至终态（SSE 推送的降级通道，契约 §7：轮询兜底） */
export function pollTask(
  taskId: number,
  onDone: (task: AiTaskVO) => void,
  onFail: (msg: string) => void,
  intervalMs = 2000,
  timeoutMs = 180000,
): () => void {
  if (!taskId) {
    onFail('任务提交失败，请重试')
    return () => {}
  }
  const started = Date.now()
  const timer = setInterval(async () => {
    if (Date.now() - started > timeoutMs) {
      clearInterval(timer)
      onFail('任务处理超时，请稍后在诊断记录中查看结果')
      return
    }
    try {
      // 轮询本身静默：网络抖动/临失败不弹全局错误，超时与失败由 onFail 统一提示
      const res = await get<AiTaskVO>(`/api/agent/task/${taskId}`, undefined, true)
      const t = res.data
      if (!t) return
      if (t.status === 2) { clearInterval(timer); onDone(t) }
      else if (t.status === 3) { clearInterval(timer); onFail(t.errorMsg || '任务失败') }
    } catch { /* 网络抖动继续轮询 */ }
  }, intervalMs)
  return () => clearInterval(timer)
}

// ========== 旧 Python 学习数据接口已由 /api/study 模块替代（见 study.ts） ==========

/**
 * 订阅任务终态（SSE 主通道）：后端消费者完成即推一条 `event: result`，data 为 AiTask JSON。
 *
 * 用 fetch 而非 EventSource：EventSource 不能带 Authorization 头，token 只能进 URL（不安全）。
 * 返回取消函数；连接失败/被网关拦截时回调 onUnavailable，由调用方降级轮询。
 */
export function subscribeTask(
  taskId: number,
  handlers: {
    /** 任务成功（status=2） */
    onDone: (task: AiTaskVO) => void
    /** 任务失败（status=3） */
    onFail: (msg: string) => void
    /** 通道不可用（网络/非流式响应），调用方应降级为轮询 */
    onUnavailable: () => void
  },
): () => void {
  const token = localStorage.getItem('token')
  if (!taskId || !token) {
    handlers.onUnavailable()
    return () => {}
  }

  const ctrl = new AbortController()
  ;(async () => {
    try {
      const res = await fetch(`/api/agent/task/${taskId}/subscribe`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
        signal: ctrl.signal,
      })
      if (!res.ok || !(res.headers.get('content-type') || '').includes('text/event-stream')) {
        handlers.onUnavailable()
        return
      }
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let dataLines: string[] = []
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const raw of lines) {
          const line = raw.replace(/\r$/, '')
          if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).replace(/^ /, ''))
          } else if (line === '' && dataLines.length) {
            // 空行 = 一个事件结束，解析后按终态分发
            const payload = dataLines.join('\n')
            dataLines = []
            try {
              const task = JSON.parse(payload) as AiTaskVO
              if (task?.status === 2) {
                handlers.onDone(task)
                ctrl.abort()
                return
              }
              if (task?.status === 3) {
                handlers.onFail(task.errorMsg || '任务失败')
                ctrl.abort()
                return
              }
            } catch {
              // 非 JSON / 非终态事件忽略，继续等下一个
            }
          }
        }
      }
      // 流结束仍无终态：当作通道不可用，交给轮询兜底确认
      handlers.onUnavailable()
    } catch (e: any) {
      if (e?.name !== 'AbortError') handlers.onUnavailable()
    }
  })()

  return () => ctrl.abort()
}

/**
 * 等待任务终态：SSE 推送优先（结果秒级到达），通道不可用时自动降级为轮询。
 * 所有 AI 异步任务（出题/评估/批改/计划/帮写）统一走这里，避免各自实现一套。
 */
export function waitTask(taskId: number): Promise<AiTaskVO> {
  return new Promise((resolve, reject) => {
    if (!taskId) {
      reject(new Error('任务提交失败，请重试'))
      return
    }
    let settled = false
    let cancelPoll: (() => void) | null = null

    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      cancelPoll?.()
      fn()
    }

    /** 降级轮询：SSE 不可用或长时间无终态时启用 */
    const startPolling = () => {
      if (settled || cancelPoll) return
      cancelPoll = pollTask(
        taskId,
        (task) => finish(() => resolve(task)),
        (msg) => finish(() => reject(new Error(msg))),
      )
    }

    const cancelSub = subscribeTask(taskId, {
      onDone: (task) => finish(() => resolve(task)),
      onFail: (msg) => finish(() => reject(new Error(msg))),
      onUnavailable: startPolling,
    })

    // 兜底：SSE 挂着但一直没终态（如代理吞掉事件）时切轮询，避免 Promise 永远不 settle
    setTimeout(() => {
      if (settled || cancelPoll) return
      cancelSub()
      startPolling()
    }, 15000)
  })
}
