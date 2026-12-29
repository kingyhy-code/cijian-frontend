<template>
  <div class="wenzi-page">
    <!-- ═══ 左：历史对话 ═══ -->
    <aside class="wenzi-left">
      <div class="side-head">
        <span class="side-title">历史对话</span>
        <el-button size="small" type="primary" plain :loading="creatingConv" @click="newConversation">＋ 新对话</el-button>
      </div>
      <div class="conv-list" v-loading="convLoading">
        <div
          v-for="c in conversations"
          :key="c.id"
          class="conv-item"
          :class="{ active: c.id === conversationId }"
          @click="switchConversation(c.id)"
        >
          <span class="conv-title">{{ c.title || '新会话' }}</span>
          <span class="conv-time">{{ fromNow(c.updatedAt) }}</span>
        </div>
        <div v-if="!convLoading && !conversations.length" class="empty-hint">
          还没有对话记录<br>点击「新对话」开始
        </div>
      </div>
    </aside>

    <!-- ═══ 中：对话 + 写作 ═══ -->
    <main class="wenzi-center">
      <div class="chat-area">
        <div class="chat-head">
          <img src="/ai-mascot.png" class="chat-head-avatar" alt="教练" />
          <span>辞间教练</span>
          <span class="chat-head-tip">学习计划 · 作业 · 诊断报告已移至「学习中心」</span>
        </div>

        <!-- 写作模式：对话区变成写作区 -->
        <div class="writing-full" v-if="writingMode">
          <div class="writing-full-head">
            <span>✍️ {{ writingTopic || '写作练习' }}</span>
            <el-button size="small" text @click="writingMode = false">取消</el-button>
          </div>
          <textarea
            v-model="writingContent"
            class="writing-full-editor"
            placeholder="在这里写下你的练习..."
            autofocus
          />
          <div class="writing-full-actions">
            <el-button @click="submitWriting" type="primary" :disabled="!writingContent.trim() || writingSubmitting" :loading="writingSubmitting">
              提交给教练评阅
            </el-button>
          </div>
        </div>

        <!-- 正常对话模式 -->
        <template v-else>
          <div class="chat-messages" ref="chatBox">
            <div v-for="(m, i) in chat" :key="i" class="msg" :class="{ user: m.role === 'user' }">
              <img v-if="m.role !== 'user'" src="/ai-mascot.png" class="msg-avatar" alt="教练" />
              <span class="msg-bubble" v-html="renderMd(m.content)" />
            </div>
            <div v-if="!chat.length" class="empty-chat">
              <img src="/ai-mascot.png" class="empty-img" alt="教练" />
              <p class="empty-title">你好！我是辞间教练</p>
              <p>告诉我你想学什么，我来为你制定学习计划</p>
              <p>发一段文字或点输入框左侧图标上传文档，我帮你诊断问题</p>
            </div>
            <div v-if="loading" class="msg">
              <img src="/ai-mascot.png" class="msg-avatar" alt="教练" />
              <span v-if="streaming" class="msg-bubble" v-html="renderMd(streaming)" />
              <span v-else class="thinking">思考中...</span>
            </div>
          </div>

          <div class="chat-input">
            <input ref="fileInput" type="file" accept=".txt,.docx,.pdf" hidden @change="onDocChange" />
            <el-button
              class="upload-btn"
              text
              :disabled="loading"
              title="上传文档批改（txt / docx / pdf，≤5MB）"
              @click="pickDoc"
            >
              <el-icon :size="20"><Paperclip /></el-icon>
            </el-button>
            <el-input
              v-model="input"
              placeholder="输入文字或问题，回车发送..."
              size="default"
              @keydown.enter="send"
              :disabled="loading"
            />
            <el-button :loading="loading" @click="send" type="primary">发送</el-button>
          </div>
        </template>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onActivated } from 'vue'
import { ElMessage } from 'element-plus'
import { Paperclip } from '@element-plus/icons-vue'
import { getDiagnosisDetail, type DiagnosisReport } from '@/api/study'
import {
  chatStream,
  submitAiTask,
  pollTask,
  submitCorrectFile,
  createConversation,
  listConversations,
  listConversationMessages,
  updateConversationStage,
  type ConversationVO,
  type AiTaskVO,
} from '@/api/agent'
import { fromNow } from '@/utils/date'

// ── 历史对话（真实会话列表 + 会话消息，均落库） ──
const convKey = 'cijian_agent_conv_last'
const conversations = ref<ConversationVO[]>([])
const conversationId = ref<number | null>(null)
const convLoading = ref(false)
const creatingConv = ref(false)

const input = ref('')
const loading = ref(false)
/** 流式生成中的回复（SSE 增量拼接）；文档批改等待期也复用此气泡 */
const streaming = ref('')
const chat = ref<{ role: string; content: string }[]>([])
const chatBox = ref<HTMLElement>()

function mapRole(role: string): 'user' | 'assistant' {
  return role === 'USER' ? 'user' : 'assistant'
}

async function loadConversations() {
  convLoading.value = true
  try {
    const r = await listConversations()
    conversations.value = r.data || []
  } catch { /* 列表拉取失败保持现有，不阻断对话 */ }
  finally { convLoading.value = false }
}

/** 选中某个会话：拉取后端历史消息并渲染 */
async function selectConversation(id: number) {
  conversationId.value = id
  localStorage.setItem(convKey, String(id))
  loading.value = false
  streaming.value = ''
  writingMode.value = false
  try {
    const r = await listConversationMessages(id)
    chat.value = (r.data || []).map(m => ({ role: mapRole(m.role), content: m.content }))
  } catch {
    chat.value = []
  }
  await nextTick(() => scrollBottom())
}

async function switchConversation(id: number) {
  if (id === conversationId.value || loading.value) return
  await selectConversation(id)
}

/** 新建会话并切换过去（空会话不自动发消息，由用户开口） */
async function newConversation() {
  if (creatingConv.value) return
  creatingConv.value = true
  try {
    const r = await createConversation()
    const id = Number(r.data)
    await loadConversations()
    await selectConversation(id)
  } catch (e: any) {
    ElMessage.error(e?.message || '新建对话失败')
  } finally {
    creatingConv.value = false
  }
}

onMounted(async () => {
  await loadConversations()
  const saved = Number(localStorage.getItem(convKey) || 0)
  const target = conversations.value.find(c => c.id === saved) || conversations.value[0]
  if (target) {
    await selectConversation(target.id)
  } else {
    await newConversation()
  }
})

// keep-alive 切换回来时自动滚到底部
onActivated(() => { nextTick(() => scrollBottom()) })

// ── 写作区 ──
const writingMode = ref(false)
const writingTopic = ref('')
const writingContent = ref('')
const writingSubmitting = ref(false)

/**
 * 向 Agent 发消息并流式渲染回复（不负责入列用户消息）。
 * 每个 SSE 事件 data:<增量token> 拼接渲染，收到 data:[DONE] 结束；
 * 流中途断开时保留已生成内容并兜底提示。
 */
async function streamReply(message: string): Promise<string | null> {
  loading.value = true
  streaming.value = ''
  let reply: string | null = null
  await nextTick(() => scrollBottom())
  try {
    await chatStream(
      { message, conversationId: await ensureConversationId() },
      (delta) => {
        streaming.value += delta
        scheduleScroll()
      },
    )
  } catch (e: any) {
    // 401 已由 handle401 统一跳登录；此处兜底流中断/请求失败
    if (streaming.value) {
      ElMessage.error('回复中断，请重试')
    } else {
      ElMessage.error(e?.message || '发送失败，请稍后再试')
    }
  } finally {
    loading.value = false
    if (streaming.value) {
      reply = streaming.value
      chat.value.push({ role: 'assistant', content: reply })
    }
    streaming.value = ''
    await nextTick(() => scrollBottom())
  }
  return reply
}

/** 当前会话 id；没有则新建一个 */
async function ensureConversationId(): Promise<number> {
  if (conversationId.value) return conversationId.value
  const r = await createConversation()
  const id = Number(r.data)
  conversationId.value = id
  localStorage.setItem(convKey, String(id))
  return id
}

/** 对话中提出的「制定学习计划」类需求：同步发起计划生成任务并落库，学习中心「学习地图」即可看到 */
const PLAN_INTENT = /学习计划|学习规划|学习路线|制定.{0,6}计划|规划.{0,8}(学习|写作)|生成.{0,6}计划/

function triggerStudyPlan(goal: string) {
  // 学习目标最长 255 字，超长截断避免校验失败
  const safeGoal = goal.length > 255 ? goal.slice(0, 255) : goal
  submitAiTask('/api/agent/task/study-plan', { goal: safeGoal })
    .then((r) => {
      ElMessage.info('正在为你生成学习计划…')
      pollTask(r.data.taskId, () => {
        ElMessage.success('学习计划已生成，可在「学习中心」查看')
      }, (msg) => ElMessage.error(msg))
    })
    .catch(() => { /* 计划生成提交失败不阻塞对话 */ })
}

async function send() {
  const msg = input.value.trim()
  if (!msg || loading.value) return
  try {
    await ensureConversationId()
  } catch {
    ElMessage.error('创建会话失败，请重试')
    return
  }
  chat.value.push({ role: 'user', content: msg })
  input.value = ''
  await nextTick(() => scrollBottom())

  const reply = (await streamReply(msg)) || ''

  // 提出学习计划需求：对话回复之外，同步生成真实学习计划（落库，学习中心可见）
  if (PLAN_INTENT.test(msg)) {
    triggerStudyPlan(msg)
  }
  // 刷新会话列表：首条消息后标题会更新、当前会话置顶
  loadConversations()

  // 回复内容包含明确出题信号，自动打开写作区
  if (reply && !writingMode.value && /请写|请创作|尝试写|请以.*写|题目[：:]/.test(reply)) {
    writingTopic.value = extractTopic(reply)
    writingMode.value = true
  }
}

function extractTopic(reply: string): string {
  // Markdown 格式：**题目：** xxx 或 **主题：** xxx
  let m = reply.match(/\*\*(?:题目|主题|练习)[：:]\*\*\s*(.+)/)
  if (m) return m[1]
  // 普通格式：题目：xxx 或 主题：xxx
  m = reply.match(/(?:题目|主题|练习)[：:]\s*(.+)/)
  if (m) return m[1]
  // 其他模式
  m = reply.match(/请以[""「](.+?)[""」]为/) || reply.match(/关于[""「](.+?)[""」]/)
  return m ? m[1] : '写作练习'
}

// ── 提交写作 ──
async function submitWriting() {
  const text = writingContent.value.trim()
  if (!text || writingSubmitting.value) return
  writingSubmitting.value = true
  const msg = `我完成了写作练习，请评阅：\n${text}`
  try {
    chat.value.push({ role: 'user', content: msg })
    writingContent.value = ''
    writingMode.value = false
    await nextTick(() => scrollBottom())
    // 提交练习 → 教学阶段直接进入「批改」（状态驱动：教练按批改阶段指令逐条点评）
    try {
      const id = await ensureConversationId()
      await updateConversationStage(id, 'review')
    } catch { /* 阶段切换失败不阻塞评阅 */ }
    await streamReply(msg)
    loadConversations()
  } finally {
    writingSubmitting.value = false
  }
}

// ── 文档批改：对话框左侧上传图标 ──
const fileInput = ref<HTMLInputElement>()

function pickDoc() {
  fileInput.value?.click()
}

/** 轮询任务直到终态（Promise 化，便于在批改流程里顺序 await） */
function waitTask(taskId: number): Promise<AiTaskVO> {
  return new Promise((resolve, reject) => {
    pollTask(taskId, resolve, reject)
  })
}

async function onDocChange(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file || loading.value) return
  if (!/\.(txt|docx|pdf)$/i.test(file.name)) {
    ElMessage.error('仅支持 txt / docx / pdf 文档')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('文档不能超过 5MB')
    return
  }
  try {
    await ensureConversationId()
  } catch {
    ElMessage.error('创建会话失败，请重试')
    return
  }

  chat.value.push({ role: 'user', content: `📄 请批改文档：${file.name}` })
  loading.value = true
  streaming.value = '正在批改文档，请稍候…'
  await nextTick(() => scrollBottom())

  try {
    const r = await submitCorrectFile(file)
    const task = await waitTask(r.data.taskId)
    const result = task.result ? JSON.parse(task.result) : null
    let md = ''
    if (result?.diagnosisId) {
      const d = await getDiagnosisDetail(result.diagnosisId)
      const rep: DiagnosisReport | null = d.data
      if (rep) {
        md = [
          `### ${file.name} 批改结果`,
          `**综合评分：${rep.overallScore} 分**`,
          rep.summary,
          '',
          `- 词汇丰富度：${rep.dims.vocabulary?.score ?? '-'} 分`,
          `- 句式多样性：${rep.dims.sentence?.score ?? '-'} 分`,
          `- 谋篇布局：${rep.dims.structure?.score ?? '-'} 分`,
          `- 语言风格：${rep.dims.style?.score ?? '-'} 分`,
          '',
          '详细改进建议见「学习中心」的四维诊断报告。',
        ].join('\n')
      }
    }
    chat.value.push({ role: 'assistant', content: md || '文档批改完成，详细报告可在「学习中心」查看。' })
  } catch (err: any) {
    const msg = typeof err === 'string' ? err : (err?.message || '请稍后重试')
    chat.value.push({ role: 'assistant', content: `文档批改失败：${msg}` })
  } finally {
    loading.value = false
    streaming.value = ''
    await nextTick(() => scrollBottom())
  }
}

import { marked } from 'marked'
marked.setOptions({ breaks: true, gfm: true })
function renderMd(text: string): string {
  return marked.parse(text) as string
}

function scrollBottom() {
  if (chatBox.value) chatBox.value.scrollTop = chatBox.value.scrollHeight
}

/** 流式增量高频触发时按帧节流滚动 */
let scrollRaf = 0
function scheduleScroll() {
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    scrollBottom()
  })
}
</script>

<style scoped>
.wenzi-page {
  display: flex; min-height: calc(100vh - 64px);
  background: var(--bg-page);
}

/* ═══ 左侧：历史对话 ═══ */
.wenzi-left {
  width: 260px; flex-shrink: 0; overflow: hidden;
  background: var(--bg-card); border-right: 1px solid var(--border-color);
  padding: 18px 14px; display: flex; flex-direction: column;
}
.side-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 4px 12px; flex-shrink: 0;
}
.side-title { font-size: 14px; font-weight: 600; color: var(--text-primary); }
.conv-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
.conv-item {
  display: flex; flex-direction: column; gap: 4px;
  padding: 10px 12px; border-radius: 8px; cursor: pointer;
  transition: background 0.15s;
}
.conv-item:hover { background: rgba(0, 0, 0, 0.04); }
.conv-item.active { background: rgba(0, 0, 0, 0.07); }
.conv-title {
  font-size: 13px; color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.conv-time { font-size: 11px; color: var(--text-disabled); }
.empty-hint { font-size: 13px; color: var(--text-disabled); text-align: center; padding: 20px 0; line-height: 1.8; }

/* ═══ 中央区 ═══ */
.wenzi-center {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  max-height: calc(100vh - 64px);
}
.chat-area {
  flex: 1; display: flex; flex-direction: column; overflow: hidden;
  min-height: 0;
}
.chat-head {
  display: flex; align-items: center; gap: 10px;
  padding: 16px 24px; border-bottom: 1px solid var(--border-color);
  background: var(--bg-card); flex-shrink: 0;
  font-weight: 600; font-size: 16px; color: var(--text-primary);
}
.chat-head-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; }
.chat-head-tip { margin-left: auto; font-size: 12px; font-weight: 400; color: var(--text-disabled); }

.chat-messages {
  flex: 1; overflow-y: auto; padding: 24px;
  display: flex; flex-direction: column; gap: 14px;
}

.empty-chat {
  text-align: center; padding: 80px 24px 40px;
}
.empty-img { width: 96px; height: 96px; object-fit: contain; margin-bottom: 16px; }
.empty-title { font-size: 18px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px; }
.empty-chat p { color: var(--text-secondary); font-size: 14px; line-height: 2; margin: 0; }

.msg { display: flex; align-items: flex-start; }
.msg.user { justify-content: flex-end; }
.msg-avatar { width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0; object-fit: cover; margin-right: 8px; margin-top: 2px; }
.msg-bubble {
  max-width: 72%; padding: 10px 16px; border-radius: 12px; font-size: 15px; line-height: 1.65;
  background: #f0f0f0; color: #1a1a1a; white-space: pre-wrap; word-break: break-word;
}
.msg.user .msg-bubble {
  background: #e8e8e8; color: #1a1a1a;
  border-bottom-right-radius: 4px;
}
.msg:not(.user) .msg-bubble { border-bottom-left-radius: 4px; }
.thinking { color: var(--text-disabled); font-style: italic; padding: 8px 0; }

.chat-input {
  display: flex; align-items: center; gap: 8px; padding: 14px 24px;
  border-top: 1px solid var(--border-color); background: var(--bg-card); flex-shrink: 0;
}
.chat-input :deep(.el-input__wrapper) { border-radius: 20px; }
.upload-btn { flex-shrink: 0; padding: 8px; color: var(--text-secondary); }
.upload-btn:hover { color: var(--text-primary); }

/* 写作模式：对话区变为全屏编辑器 */
.writing-full {
  display: flex; flex-direction: column; flex: 1; min-height: 0;
}
.writing-full-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 24px; font-weight: 600; font-size: 15px;
  border-bottom: 1px solid var(--border-color); flex-shrink: 0;
}
.writing-full-editor {
  flex: 1; padding: 24px; border: none; resize: none;
  font-size: 16px; line-height: 2; color: var(--text-primary);
  background: transparent; outline: none; font-family: inherit;
}
.writing-full-editor::placeholder { color: var(--text-disabled); }
.writing-full-actions {
  display: flex; justify-content: flex-end; padding: 12px 24px;
  border-top: 1px solid var(--border-color); flex-shrink: 0;
}

.msg-bubble :deep(p) { margin: 0; line-height: inherit; }
.msg-bubble :deep(h1), .msg-bubble :deep(h2), .msg-bubble :deep(h3), .msg-bubble :deep(h4) { margin: 2px 0; font-size: 1em; font-weight: 600; }
.msg-bubble :deep(ul), .msg-bubble :deep(ol) { padding-left: 16px; margin: 2px 0; }
.msg-bubble :deep(li) { margin: 0; line-height: 1.65; }
.msg-bubble :deep(strong) { font-weight: 600; }
.msg-bubble :deep(code) { font-size: 0.9em; background: rgba(0,0,0,0.04); padding: 1px 4px; border-radius: 3px; }

@media (max-width: 1024px) {
  .wenzi-left { width: 210px; padding: 14px 10px; }
}
@media (max-width: 768px) {
  .wenzi-left { display: none; }
}
</style>
