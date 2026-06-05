import { post, get } from './request'
import type {
  CoachAnalyzeRequest,
  CoachAnalyzeResponse,
  AgentChatRequest,
  AgentChatResponse,
} from '@/types'

/** 创作教练 - L1-L4 文本分析（旧版，保留） */
export function analyzeCoach(data: CoachAnalyzeRequest) {
  return post<CoachAnalyzeResponse>('/api/ai/agent/coach/analyze', data)
}

/** 创作教练 - 采纳纠错建议 */
export function adoptSuggestion(data: { userId: number; workId: number; level: number; originalText: string; suggestedText: string; position: number }) {
  return post('/api/ai/agent/coach/adopt', data)
}

/** 创作教练 - 帮写（灵感激发 / 定向生成） */
export function inspireCoach(input: string, context?: string, mode?: string) {
  return post<{ mode: string; results: { angle: string; content: string }[] }>('/api/ai/agent/coach/inspire', { input, context, mode })
}

/** 创作教练 - 修正润色 */
export function polishCoach(data: { text: string; style?: string; reference?: string; level?: string }) {
  return post<{ polished: string; changes: string }>('/api/ai/agent/coach/polish', data)
}

/** 创作教练 - 自由对话 */
export function coachChat(data: {
  workContent: string
  message: string
  history: { role: string; content: string }[]
}) {
  return post<{ reply: string }>('/api/ai/agent/coach/chat', data)
}

/** 创作教练 - 评估打分 */
export function evaluateCoach(text: string) {
  return post<{ dimensions: { name: string; score: number; comment: string }[]; highlight: string; improvement: string }>('/api/ai/agent/coach/evaluate', { text })
}

/** 阅读伴侣 - 选段对话 */
export function chatCompanion(data: { text: string; messages: { role: string; content: string }[]; question?: string }) {
  return post<{ reply: string }>('/api/ai/agent/companion/chat', data)
}

/** 阅读伴侣 - 全程对话式导读 */
export function guideChatCompanion(data: {
  title: string
  author: string
  isClassic: boolean
  workContent: string
  message: string
  history: { role: string; content: string }[]
}) {
  return post<{ reply: string }>('/api/ai/agent/companion/guide/chat', data)
}

/** Agent 智能体 - 统一对话（Python LangGraph，通过 Gateway 代理） */
export function agentChat(data: AgentChatRequest) {
  return post<AgentChatResponse>('/api/ai/agent/chat', data)
}

/** Agent - 获取会话历史 */
export function getAgentHistory(sessionId: string) {
  return get<{ session_id: string; messages: { role: string; content: string }[] }>(`/api/ai/agent/history/${sessionId}`)
}

/** 健康检查 */
export function healthCheck() {
  return get<{ status: string; aiService: string }>('/api/ai/agent/health')
}

/** 文档批改 —— 上传文档内容，获取逐段修改建议 */
export function reviewDocument(data: { title: string; content: string; user_id?: string }) {
  return post<{ review: string; title: string }>('/api/ai/agent/review', data)
}

/** 获取用户练习题列表 */
export function getExercises(userId: string, status = '') {
  return get<{ exercise_id: string; type: string; topic: string; question: string; options?: string[]; difficulty: string; status: string; user_answer?: string; review?: { is_correct: boolean; explanation: string; suggestion: string } }[]>(`/api/agent/exercises/${userId}${status ? '?status=' + status : ''}`)
}

/** 提交练习题答案 */
export function submitExercise(data: { exercise_id: string; user_answer: string; user_id: string }) {
  return post<{ is_correct: boolean; explanation: string; suggestion: string }>('/api/agent/exercise/review', data)
}
