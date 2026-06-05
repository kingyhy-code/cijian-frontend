<template>
  <div class="wenzi-page">
    <!-- ═══ 左：学习中心 ═══ -->
    <aside class="wenzi-left">
      <div class="user-head">
        <el-avatar :size="44" icon="UserFilled" />
        <div class="user-info">
          <div class="user-name">{{ userStore.isLoggedIn ? userStore.userInfo?.nickname : '辞间学员' }}</div>
          <div class="user-stats-row">
            <span class="user-stat">⭐ {{ profile.level || '初级' }}</span>
            <span class="user-stat" v-if="profile.learning_days">📅 {{ profile.learning_days }}天</span>
            <span class="user-stat" v-if="profile.cumulative_words">{{ formatWords(profile.cumulative_words) }}字</span>
          </div>
          <div class="user-badges" v-if="profile.badges?.filter(b => b.earned).length">
            <span v-for="b in profile.badges.filter(b => b.earned)" :key="b.id" :title="b.desc" class="badge-icon">{{ b.icon }}</span>
          </div>
        </div>
      </div>

      <div class="divider" />

      <span class="review-btn" @click="openReview">📄 文档批改</span>

      <div class="divider" />

      <div class="section">
        <div class="section-title">📖 学习地图</div>
        <template v-if="planData.tasks.length">
          <div class="plan-bar"><div class="plan-bar-fill" :style="{ width: planData.percentage + '%' }" /></div>
          <div class="plan-progress-text">{{ planData.completed }}/{{ planData.total }} 已完成</div>
          <div class="plan-steps">
            <div
              v-for="t in planData.tasks"
              :key="t.task_id"
              class="plan-step"
              :class="{ completed: t.status === 'completed', active: t.status === 'in_progress' }"
              @click="clickStep(t)"
            >
              <span class="step-check">☐</span>
              <span class="step-check done">☑</span>
              <span class="step-text">{{ t.step_number }}. {{ t.topic }}</span>
            </div>
          </div>
        </template>
        <div v-else-if="planData.all_done" class="plan-done">
          <div class="plan-done-text">🎉 计划已完成！</div>
          <template v-if="!newGoalShow">
            <span class="plan-new-btn" @click="startNewPlan">开始新阶段</span>
          </template>
          <div v-else class="plan-goal-box">
            <input v-model="newGoalInput" class="plan-goal-input" placeholder="侧重学什么？如：人物对话、古诗词..." @keyup.enter="confirmNewGoal" />
            <span class="plan-goal-btn" @click="confirmNewGoal">确定</span>
          </div>
        </div>
        <div v-else class="empty-hint">在对话框中输入想学的内容<br>自动生成学习计划</div>
      </div>

      <div class="divider" />

      <!-- 作业目录 -->
      <div class="section">
        <div class="section-title">📝 作业目录</div>
        <template v-if="exercises.length">
          <div v-for="ex in exercises" :key="ex.exercise_id" class="ex-item" :class="{ done: ex.status === 'completed' }" @click="openExercise(ex)">
            <span class="ex-check">{{ ex.status === 'completed' ? '✓' : '○' }}</span>
            <span class="ex-text">{{ ex.topic || '写作练习' }}</span>
          </div>
        </template>
        <div v-else class="empty-hint">让教练为你出题吧</div>
      </div>

      <div class="divider" />

      <div class="section">
        <div class="section-title">📊 数据总览</div>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-val">{{ summary.total_writings || 0 }}</div>
            <div class="stat-lbl">评估次数</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ summary.total_exercises || 0 }}</div>
            <div class="stat-lbl">练习次数</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ summary.overall_accuracy || 0 }}%</div>
            <div class="stat-lbl">正确率</div>
          </div>
        </div>
        <div class="skill-mini" v-if="summary.skill_scores">
          <div v-for="(score, name) in summary.skill_scores" :key="name" class="skill-row">
            <span class="skill-name">{{ name }}</span>
            <span class="skill-bar"><span class="skill-fill" :style="{ width: (score || 0) + '%' }" /></span>
            <span class="skill-val">{{ score || 0 }}</span>
          </div>
        </div>
      </div>


    </aside>

    <!-- ═══ 中：对话 + 写作 ═══ -->
    <main class="wenzi-center">
      <div class="chat-area">
        <div class="chat-head">
          <img src="/ai-mascot.png" class="chat-head-avatar" alt="教练" />
          <span>辞间教练</span>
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

        <!-- 文档批改模式 -->
        <div class="review-inline" v-else-if="reviewVisible">
          <div class="review-inline-head">
            <span>📄 文档批改</span>
            <el-button size="small" text @click="reviewVisible = false">关闭</el-button>
          </div>
          <div v-if="!reviewResult" class="review-upload">
            <label class="review-drop">
              <input type="file" accept=".docx" @change="handleFile" hidden />
              <span v-if="!reviewFile">点击选择 .docx 文件</span>
              <span v-else>{{ reviewFile.name }}</span>
            </label>
            <el-button v-if="reviewFile" type="primary" size="small" :loading="reviewLoading" @click="startReview">开始批改</el-button>
          </div>
          <div v-else class="review-split">
            <div class="review-raw">{{ reviewText.slice(0, 1000) }}{{ reviewText.length > 1000 ? '...' : '' }}</div>
            <div class="review-feedback" v-html="renderMd(reviewResult)" />
          </div>
        </div>

        <!-- 练习题答题面板 -->
        <div class="ex-panel" v-else-if="exActive">
          <div class="ex-panel-head">
            <span>📝 {{ exActive.topic || '写作练习' }}</span>
            <el-button size="small" text @click="exActive = null">关闭</el-button>
          </div>
          <div class="ex-panel-body" v-if="!exReview">
            <div class="ex-question">{{ exActive.question }}</div>
            <div v-if="exActive.options?.length" class="ex-options">
              <label v-for="opt in exActive.options" :key="opt" class="ex-opt" :class="{ picked: exAnswer === opt }">
                <input type="radio" :value="opt" v-model="exAnswer" /> {{ opt }}
              </label>
            </div>
            <textarea v-else v-model="exAnswer" class="ex-answer-input" placeholder="在此作答..." />
            <el-button type="primary" :disabled="!exAnswer.trim() || exSubmitting" :loading="exSubmitting" @click="submitExAnswer">提交评估</el-button>
          </div>
          <div class="ex-panel-body" v-else>
            <div :class="['ex-result', exReview.is_correct ? 'correct' : 'wrong']">{{ exReview.is_correct ? '✓ 正确' : '✗ 有误' }}</div>
            <div class="ex-explain" v-html="renderMd(exReview.explanation || '')" />
            <div class="ex-suggest" v-html="renderMd(exReview.suggestion || '')" />
            <el-button @click="exActive = null; exReview = null; exAnswer = ''; fetchExercises()">返回作业目录</el-button>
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
            <p>发一段文字给我，我帮你诊断问题</p>
          </div>
          <div v-if="loading" class="msg"><img src="/ai-mascot.png" class="msg-avatar" alt="教练" /><span class="thinking">思考中...</span></div>
        </div>

        <div class="chat-input">
          <el-input v-model="input" placeholder="输入文字或问题..." size="default" @keydown.enter="send" :disabled="loading" />
          <el-button :loading="loading" @click="send" type="primary">发送</el-button>
        </div>
        </template>
      </div>
    </main>
  </div>

    <!-- ═══ 文档批改面板 ═══ -->
    <div class="review-overlay" v-if="reviewVisible" @click.self="reviewVisible = false">
      <div class="review-panel" @click.stop>
        <div class="review-head">
          <span>📄 文档批改</span>
          <span class="review-close" @click="reviewVisible = false">✕</span>
        </div>

        <!-- 上传区 -->
        <div v-if="!reviewResult" class="review-upload">
          <label class="review-drop">
            <input type="file" accept=".docx" @change="handleFile" hidden />
            <span v-if="!reviewFile">点击选择 .docx 文件</span>
            <span v-else>{{ reviewFile.name }}</span>
          </label>
          <el-button v-if="reviewFile" type="primary" :loading="reviewLoading" @click="startReview">
            开始批改
          </el-button>
        </div>

        <!-- 结果区 -->
        <div v-else class="review-split">
          <div class="review-left">
            <div class="review-left-head">原文</div>
            <div class="review-left-body">{{ reviewText }}</div>
          </div>
          <div class="review-right">
            <div class="review-right-head">批改建议</div>
            <div class="review-right-body">{{ reviewResult }}</div>
          </div>
        </div>
      </div>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, nextTick, onMounted, onActivated } from 'vue'
import { ElMessage } from 'element-plus'
import { agentChat, getAgentHistory, reviewDocument as reviewDocApi, getExercises, submitExercise } from '@/api/ai'
import { getUserTasks, getProgressSummary, getAgentProfile, type TaskItem, type ProgressSummary, type AgentProfile, type Badge } from '@/api/agent'
import type { AgentChatResponse } from '@/types'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

// ── 会话持久化 ──
const uid = computed(() => 'u_' + userStore.userInfo?.id)
const sessionKey = computed(() => `cijian_chat_session_${uid.value}`)

const input = ref('')
const loading = ref(false)
const chat = ref<{ role: string; content: string }[]>([])
const chatBox = ref<HTMLElement>()
const sessionId = ref<string | null>(null)

// ── 写作区 ──
const writingMode = ref(false)
const writingTopic = ref('')
const writingContent = ref('')
const writingSubmitting = ref(false)

// ── 文档批改 ──
const reviewVisible = ref(false)
const reviewFile = ref<File | null>(null)
const reviewText = ref('')
const reviewResult = ref('')
const reviewLoading = ref(false)

// ── 练习题 ──
const exercises = ref<any[]>([])
const exActive = ref<any>(null)
const exAnswer = ref('')
const exReview = ref<any>(null)
const exSubmitting = ref(false)
const newGoalShow = ref(false)
const newGoalInput = ref('')

// ── 恢复历史 ──
onMounted(async () => {
  const saved = localStorage.getItem(sessionKey.value)
  if (saved) {
    sessionId.value = saved
    try {
      const r = await getAgentHistory(saved)
      const messages = (r as any).messages || r.data?.messages
      if (messages?.length) {
        chat.value = messages.map((m: any) => ({ role: m.role, content: m.content }))
      }
    } catch {}
  } else {
    // 新会话，让 Agent 主动打招呼
    try {
      const r = await agentChat({ user_id: uid.value, message: '你好', session_id: null })
      const data = (r as any).data as AgentChatResponse
      if (data?.reply) {
        sessionId.value = data.session_id
        localStorage.setItem(sessionKey.value, data.session_id)
        chat.value.push({ role: 'assistant', content: data.reply })
      }
    } catch {}
  }
  fetchExercises()
  await nextTick(() => scrollBottom())
  refreshAll()
})

// keep-alive 切换回来时自动滚到底部
onActivated(() => { nextTick(() => scrollBottom()) })

// ── 点击目录开始学习某个步骤 ──
function startNewPlan() {
  newGoalShow.value = true
  newGoalInput.value = ''
}
function confirmNewGoal() {
  const goal = newGoalInput.value.trim()
  input.value = goal
    ? "我想制定新的学习计划，侧重学：" + goal + "。帮我重新评估一下现在的水平，根据我的弱项和这个目标来安排"
    : "我想制定新的学习计划，帮我重新评估一下现在的水平"
  newGoalShow.value = false
  send()
}

function clickStep(t: TaskItem) {
  input.value = `请开始教我：${t.topic}`
  send()
}

// ── 学习数据 ──
const planData = reactive<{ tasks: TaskItem[]; total: number; completed: number; percentage: number; all_done: boolean }>({
  tasks: [], total: 0, completed: 0, percentage: 0, all_done: false,
})
const summary = reactive<ProgressSummary>({
  user_id: '', level: '', total_writings: 0, total_exercises: 0,
  overall_accuracy: 0, skill_scores: {}, completed_tasks: 0, total_tasks: 0,
})
const profile = reactive<AgentProfile>({
  user_id: '', level: '初级', total_writings: 0,
  skill_scores: {}, cumulative_words: 0, learning_days: 0, badges: [],
})

function formatWords(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  return String(n)
}

async function refreshAll() {
  try {
    const r = await getUserTasks(uid.value)
    if (r.data) {
      planData.tasks = r.data.tasks || []
      planData.total = r.data.total
      planData.completed = r.data.completed
      planData.percentage = r.data.percentage
      planData.all_done = r.data.all_done || false
    }
  } catch {}
  try {
    const r = await getProgressSummary(uid.value)
    if (r.data) Object.assign(summary, r.data)
  } catch {}
  try {
    const r = await getAgentProfile(uid.value)
    if (r.data) {
      const p = r.data as AgentProfile
      profile.level = p.level
      profile.total_writings = p.total_writings
      profile.skill_scores = p.skill_scores
      profile.cumulative_words = p.cumulative_words
      profile.learning_days = p.learning_days
      profile.badges = p.badges
    }
  } catch {}
}

// ── 发送消息 ──
async function send() {
  const msg = input.value.trim()
  if (!msg || loading.value) return
  chat.value.push({ role: 'user', content: msg })
  input.value = ''
  loading.value = true
  await nextTick(() => scrollBottom())

  try {
    const r = await agentChat({ user_id: uid.value, message: msg, session_id: sessionId.value })
    const data = r.data as AgentChatResponse
    sessionId.value = data.session_id
    localStorage.setItem(sessionKey.value, data.session_id)
    let reply = data.reply || '请稍后再试'

    if (data.tool_calls_made?.length) {
      const planOps = ['create_learning_plan', 'update_task_status', 'get_my_tasks', 'get_task_progress']
      if (data.tool_calls_made.some((tc: string) => planOps.includes(tc))) {
        refreshAll()
      }
      // 检测到出题/练习类的 tool call，自动打开写作区
      const exerciseOps = ['create_exercise', 'generate_exercise', 'start_exercise', 'give_assignment']
      if (data.tool_calls_made.some((tc: string) => exerciseOps.includes(tc))) {
        writingTopic.value = extractTopic(reply)
        writingMode.value = true
      }
    }

    // 兜底：回复内容包含明确出题信号
    if (!writingMode.value && /请写|请创作|尝试写|请以.*写|题目[：:]/.test(reply)) {
      writingTopic.value = extractTopic(reply)
      writingMode.value = true
    }

    chat.value.push({ role: 'assistant', content: reply })
  } catch {
    ElMessage.error('发送失败，请确认 Agent 服务已启动')
  } finally {
    loading.value = false
    await nextTick(() => scrollBottom())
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

// ── 练习题 ──
async function fetchExercises() {
  try {
    const r = await getExercises(uid.value)
    exercises.value = (r as any).data || []
  } catch {}
}

async function openExercise(ex: any) {
  exActive.value = ex
  exAnswer.value = ex.user_answer || ''
  exReview.value = ex.review || null
}

async function submitExAnswer() {
  if (!exActive.value || exSubmitting.value) return
  exSubmitting.value = true
  try {
    const r = await submitExercise({
      exercise_id: exActive.value.exercise_id,
      user_answer: exAnswer.value.trim(),
      user_id: uid.value,
    })
    exReview.value = (r as any).data || r
    refreshAll()
  } catch {
    exReview.value = { is_correct: false, explanation: '提交失败，请重试', suggestion: '' }
  } finally {
    exSubmitting.value = false
  }
}

// ── 文档批改 ──
function openReview() {
  reviewVisible.value = true
  reviewFile.value = null
  reviewText.value = ''
  reviewResult.value = ''
}

async function handleFile(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    reviewFile.value = input.files[0]
  }
}

async function startReview() {
  if (!reviewFile.value) return
  reviewLoading.value = true
  try {
    const mammoth = await import('mammoth')
    const buffer = await reviewFile.value.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer: buffer })
    reviewText.value = result.value || ''
    const r = await reviewDocApi({
      title: reviewFile.value.name.replace(/\.docx$/, ''),
      content: reviewText.value.slice(0, 15000),
      user_id: uid.value,
    })
    const data = (r as any).data?.review || (r as any).review || ''
    reviewResult.value = data
  } catch {
    reviewResult.value = '批改失败，请重试'
  } finally {
    reviewLoading.value = false
  }
}

// ── 提交写作 ──
async function submitWriting() {
  const text = writingContent.value.trim()
  if (!text || writingSubmitting.value) return
  writingSubmitting.value = true
  try {
    chat.value.push({ role: 'user', content: `「${writingTopic.value || '写作练习'}」\n${text}` })
    const r = await agentChat({ user_id: uid.value, message: `我完成了写作练习，请评阅：\n${text}`, session_id: sessionId.value })
    const data = r.data as AgentChatResponse
    sessionId.value = data.session_id
    localStorage.setItem(sessionKey.value, data.session_id)
    chat.value.push({ role: 'assistant', content: data.reply || '请稍后再试' })
    writingContent.value = ''
    writingMode.value = false
    await nextTick(() => scrollBottom())
  } catch {
    ElMessage.error('提交失败，请重试')
  } finally {
    writingSubmitting.value = false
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
</script>

<style scoped>
.wenzi-page {
  display: flex; min-height: calc(100vh - 64px);
  background: var(--bg-page);
}

/* ═══ 左侧学习中心 ═══ */
.wenzi-left {
  width: 280px; flex-shrink: 0; overflow-y: auto;
  background: var(--bg-card); border-right: 1px solid var(--border-color);
  padding: 24px 20px; display: flex; flex-direction: column;
}
.user-head { display: flex; align-items: flex-start; gap: 12px; padding: 4px 0; }
.user-name { font-size: 15px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.user-stats-row { display: flex; gap: 10px; flex-wrap: wrap; }
.user-stat { font-size: 11px; color: var(--text-disabled); }
.user-badges { display: flex; gap: 2px; margin-top: 4px; }
.badge-icon { font-size: 16px; cursor: default; }

.divider { height: 1px; background: var(--border-color); margin: 16px 0; }

.section { }
.section-title { font-size: 13px; font-weight: 600; color: var(--text-secondary); margin-bottom: 10px; }
.section-links { display: flex; flex-direction: column; gap: 8px; }
.section-links a {
  font-size: 14px; color: var(--text-secondary); text-decoration: none;
  padding: 8px 12px; border-radius: 6px; transition: all 0.15s;
}
.section-links a:hover { color: var(--text-primary); background: rgba(0,0,0,0.03); }
.empty-hint { font-size: 13px; color: var(--text-disabled); text-align: center; padding: 20px 0; line-height: 1.8; }

.plan-done { text-align: center; padding: 16px 8px; }
.plan-done-text { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 10px; }
.plan-new-btn { display: inline-block; padding: 6px 14px; border-radius: 16px; font-size: 12px; color: #fff; background: var(--text-primary); cursor: pointer; transition: opacity 0.15s; }
.plan-new-btn:hover { opacity: 0.8; }
.plan-goal-box { display: flex; gap: 6px; margin-top: 8px; }
.plan-goal-input { flex: 1; padding: 6px 10px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 12px; outline: none; color: var(--text-primary); background: var(--bg-card); }
.plan-goal-input:focus { border-color: var(--text-primary); }
.plan-goal-btn { flex-shrink: 0; padding: 6px 12px; border-radius: 6px; font-size: 12px; color: #fff; background: var(--text-primary); cursor: pointer; }

.plan-bar { height: 4px; border-radius: 2px; background: #e8e8e8; margin-bottom: 4px; overflow: hidden; }
.plan-bar-fill { height: 100%; border-radius: 2px; background: var(--text-primary); transition: width 0.4s; }
.plan-progress-text { font-size: 11px; color: var(--text-disabled); margin-bottom: 8px; }

.plan-steps { display: flex; flex-direction: column; gap: 1px; }
.plan-step {
  display: flex; align-items: flex-start; gap: 8px; padding: 6px 8px;
  border-radius: 6px; font-size: 13px; cursor: pointer; transition: background 0.15s;
  line-height: 1.5;
}
.plan-step:hover { background: rgba(0,0,0,0.04); }
.plan-step.active { background: rgba(0,0,0,0.06); font-weight: 600; }
.plan-step.completed { color: var(--text-disabled); }
.step-check { flex-shrink: 0; width: 18px; font-size: 16px; color: var(--text-disabled); }
.step-check.done { display: none; color: #4caf50; }
.plan-step.completed .step-check { display: none; }
.plan-step.completed .step-check.done { display: inline; }
.plan-step.active .step-check { color: var(--text-primary); }
.step-text { flex: 1; min-width: 0; }
.plan-step.completed .step-text { text-decoration: line-through; }
.step-icon { width: 16px; text-align: center; font-size: 11px; flex-shrink: 0; }
.step-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
.stat-item { text-align: center; }
.stat-val { font-size: 18px; font-weight: 600; color: var(--text-primary); }
.stat-lbl { font-size: 10px; color: var(--text-disabled); }
.skill-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.skill-name { width: 56px; font-size: 11px; color: var(--text-disabled); text-align: right; flex-shrink: 0; }
.skill-bar { flex: 1; height: 3px; border-radius: 2px; background: #e8e8e8; overflow: hidden; }
.skill-fill { display: block; height: 100%; border-radius: 2px; background: var(--text-primary); transition: width 0.4s; }
.skill-val { width: 24px; font-size: 10px; color: var(--text-disabled); text-align: right; }

/* ═══ 中央区 ═══ */
.wenzi-center {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  max-height: calc(100vh - 64px);
}

/* 对话区 */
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
  display: flex; gap: 10px; padding: 14px 24px;
  border-top: 1px solid var(--border-color); background: var(--bg-card); flex-shrink: 0;
}
.chat-input :deep(.el-input__wrapper) { border-radius: 20px; }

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


/* ═══ 文档批改（页面内嵌） ═══ */
.review-btn {
  display: block; padding: 6px 10px; border-radius: 4px;
  font-size: 13px; color: var(--text-secondary); cursor: pointer;
  transition: all 0.15s;
}
.review-btn:hover { color: var(--text-primary); background: rgba(0,0,0,0.04); }

.review-inline {
  flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;
}
.review-inline-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 24px; border-bottom: 1px solid var(--border-color); flex-shrink: 0;
  font-size: 15px; font-weight: 600; color: var(--text-primary);
}
.review-upload {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 16px; padding: 30px; overflow: hidden;
}
.review-drop {
  display: flex; align-items: center; justify-content: center;
  width: min(280px, 80%); height: 110px; border: 2px dashed var(--border-color);
  border-radius: 10px; cursor: pointer; color: var(--text-disabled);
  font-size: 14px; transition: all 0.15s;
}
.review-drop:hover { border-color: var(--text-primary); color: var(--text-primary); }
.review-split {
  flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;
}
.review-raw {
  flex-shrink: 0; max-height: 28%; overflow: hidden auto;
  padding: 12px 20px; font-size: 13px; line-height: 1.7; color: var(--text-disabled);
  background: var(--bg-page); border-bottom: 1px solid var(--border-color);
  white-space: pre-wrap; word-break: break-word;
}
.review-feedback {
  flex: 1; overflow: hidden auto; padding: 14px 20px;
  font-size: 14px; line-height: 1.8; color: var(--text-primary);
  white-space: pre-wrap; word-break: break-word;
}

.msg-bubble :deep(p) { margin: 0; line-height: inherit; }
.msg-bubble :deep(h1), .msg-bubble :deep(h2), .msg-bubble :deep(h3), .msg-bubble :deep(h4) { margin: 2px 0; font-size: 1em; font-weight: 600; }
.msg-bubble :deep(ul), .msg-bubble :deep(ol) { padding-left: 16px; margin: 2px 0; }
.msg-bubble :deep(li) { margin: 0; line-height: 1.65; }
.msg-bubble :deep(strong) { font-weight: 600; }
.msg-bubble :deep(code) { font-size: 0.9em; background: rgba(0,0,0,0.04); padding: 1px 4px; border-radius: 3px; }
.review-feedback :deep(h3), .review-feedback :deep(h4) { margin: 8px 0 4px; font-size: 1em; font-weight: 600; }
.review-feedback :deep(p) { margin: 0 0 6px; }

/* ═══ 作业目录 ═══ */
.ex-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; font-size: 13px; cursor: pointer; transition: background 0.15s; }
.ex-item:hover { background: rgba(0,0,0,0.04); }
.ex-item.done { color: var(--text-disabled); }
.ex-check { flex-shrink: 0; width: 16px; font-size: 14px; }
.ex-item.done .ex-check { color: #4caf50; }
.ex-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ═══ 练习题答题面板 ═══ */
.ex-panel { flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.ex-panel-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 24px; border-bottom: 1px solid var(--border-color); flex-shrink: 0; font-size: 15px; font-weight: 600; color: var(--text-primary); }
.ex-panel-body { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
.ex-question { font-size: 16px; line-height: 1.8; color: var(--text-primary); }
.ex-options { display: flex; flex-direction: column; gap: 8px; }
.ex-opt { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 8px; border: 1px solid var(--border-color); cursor: pointer; font-size: 14px; color: var(--text-primary); transition: all 0.15s; }
.ex-opt:hover { background: rgba(0,0,0,0.02); }
.ex-opt.picked { border-color: var(--text-primary); background: rgba(0,0,0,0.03); }
.ex-answer-input { flex: 1; min-height: 120px; padding: 14px; border: 1px solid var(--border-color); border-radius: 8px; font-size: 15px; line-height: 1.8; color: var(--text-primary); background: var(--bg-card); outline: none; resize: vertical; font-family: inherit; }
.ex-answer-input:focus { border-color: var(--text-primary); }
.ex-result { padding: 10px 16px; border-radius: 8px; font-size: 15px; font-weight: 600; }
.ex-result.correct { background: rgba(76,175,80,0.08); color: #4caf50; }
.ex-result.wrong { background: rgba(244,67,54,0.06); color: #e53935; }
.ex-explain, .ex-suggest { font-size: 14px; line-height: 1.8; color: var(--text-primary); }
.ex-suggest { color: var(--text-secondary); border-top: 1px solid var(--border-color); padding-top: 10px; }

@media (max-width: 1024px) {
  .wenzi-left { width: 220px; padding: 16px 14px; }
}
@media (max-width: 768px) {
  .wenzi-left { display: none; }
}
</style>

