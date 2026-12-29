import { post } from './request'
import { chatStreamWithConversation, ensureConversation } from './agent'
import type {
  CoachAnalyzeRequest,
  CoachAnalyzeResponse,
} from '@/types'

// ========== 创作教练（切新后端单体，契约 §4）==========
// 帮写=续写与润色（开题 M3-②，走 /api/agent/write）；纠错=错误定位（M3-③，走 /api/agent/correct）；
// 编辑器内对话走 chatStream 聚合。函数签名与旧版一致，页面组件零改动。

/** 创作教练 - 纠错分析：后端 CorrectVO.items → 旧 SuggestionItem 映射 */
export function analyzeCoach(data: CoachAnalyzeRequest) {
  return post<any>('/api/agent/correct', { text: data.text }).then((res) => {
    const vo = res.data
    const mapped: CoachAnalyzeResponse = {
      suggestions: (vo?.items || []).map((it: any) => ({
        start: it.start ?? 0,
        end: it.end ?? 0,
        level: it.type ?? '语法',
        original: it.original ?? '',
        replacement: it.suggestion ?? '',
        message: it.reason ?? '',
      })),
    }
    return { ...res, data: mapped }
  })
}

/** 创作教练 - 帮写生成（续写/润色/改写共用入口），后端返回 Result<String>；conversationId 必填 */
function writeOnce(prompt: string, conversationId?: number | null) {
  const conv = conversationId ? Promise.resolve(conversationId) : ensureConversation('editor')
  return conv.then((id) => post<string>('/api/agent/write', { message: prompt, conversationId: id }))
}

/** 续写与灵感生成：入参出参保持旧 inspireCoach 形状（results 数组），由真实帮写接口撑起 */
export function inspireCoach(input: string, _context?: string, _mode?: string) {
  return writeOnce(input).then((res) => ({
    ...res,
    data: { mode: _mode ?? 'generate', results: [{ angle: 'AI 生成', content: res.data ?? '' }] },
  }))
}

/** 修正润色：定向帮写，出参保持旧 { polished, changes } 形状 */
export function polishCoach(data: { text: string; style?: string; reference?: string; level?: string }) {
  const style = data.level || data.style || ''
  const prompt = (style ? `按「${style}」风格润色，仅输出润色后的文本：\n` : '润色以下文字，仅输出润色后的文本：\n') + data.text
  return writeOnce(prompt).then((res) => ({ ...res, data: { polished: res.data ?? '', changes: 'AI 帮写生成' } }))
}

/**
 * 编辑器内自由对话：聚合 chatStream（教练具备审题/工具调用能力）。
 * 草稿上下文（截断 800 字）拼进消息头，弥补 chat 接口无独立上下文参数。
 */
export function coachChat(data: {
  workContent: string
  message: string
  history: { role: string; content: string }[]
}) {
  const excerpt = (data.workContent || '').slice(0, 800)
  const message = excerpt
    ? `【当前草稿节选】\n${excerpt}\n\n【我的问题】${data.message}`
    : data.message
  let reply = ''
  return chatStreamWithConversation('editor', message, (delta) => { reply += delta })
    .then(() => ({ data: { reply } }))
}

// ========== 阅读伴侣（切 chatStream，"赏"模块的对话式导读） ==========

function companionReply(prompt: string) {
  let reply = ''
  return chatStreamWithConversation('companion', prompt, (delta) => { reply += delta })
    .then(() => ({ data: { reply } }))
}

/** 选段对话：对选中句子/段落提问 */
export function chatCompanion(data: { text: string; messages: { role: string; content: string }[]; question?: string }) {
  const q = data.question || '请帮我讲解这段文字'
  return companionReply(`【选段】\n${data.text.slice(0, 600)}\n\n【我的问题】${q}`)
}

/** 全程对话式导读：作品全文（截断）作上下文 */
export function guideChatCompanion(data: {
  title: string
  author: string
  isClassic: boolean
  workContent: string
  message: string
  history: { role: string; content: string }[]
}) {
  const excerpt = (data.workContent || '').slice(0, 800)
  const message = data.message
    ? `【作品】《${data.title}》 ${data.author}\n【正文节选】\n${excerpt}\n\n【我的问题】${data.message}`
    : `请作为阅读伴侣，为《${data.title}》（${data.author}）做一段简短的开场导读，包括写作背景与赏析要点。`
  return companionReply(message)
}
