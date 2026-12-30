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
          <span class="chat-head-tip">说出目标即可生成计划；作业在这里完成，学习中心只存记录</span>
        </div>

        <!-- 教学阶段：后端按 诊断→讲解→练习→批改→重写 自动推进，这里显式告诉用户当前在哪一步 -->
        <div class="stage-bar">
          <template v-for="(s, i) in STAGES" :key="s.key">
            <span class="stage-item" :class="{ active: i === currentStageIndex, done: i < currentStageIndex }">
              <i class="stage-dot" />{{ s.label }}
            </span>
            <i v-if="i < STAGES.length - 1" class="stage-sep" />
          </template>
        </div>
        <p class="stage-hint">{{ stageHint }}</p>

        <!-- 计划作业入口：只有存在学习计划时才出现 -->
        <div v-if="plan" class="plan-card">
          <div class="pc-head">
            <span class="pc-title">
              <template v-if="plan.status === 2">学习计划已全部通过</template>
              <template v-else>第 {{ plan.currentStageIndex }}/{{ plan.totalItems }} 阶段 · {{ currentItem?.name || '—' }}</template>
            </span>
            <router-link to="/study" class="pc-link">学习记录 →</router-link>
          </div>
          <template v-if="plan.status !== 2 && currentItem">
            <p class="pc-content">{{ currentItem.content }}</p>
            <div class="pc-actions">
              <el-button
                v-if="!stageTask" size="small" type="primary"
                :loading="assigning" @click="assignStageTask"
              >布置本阶段作业</el-button>
              <el-button
                v-else-if="!stageTask.userAnswer" size="small" type="primary"
                :loading="assigning" @click="openAnswer(stageTask)"
              >作答本阶段作业</el-button>
              <span v-else class="pc-done">
                本阶段作业已提交<template v-if="stageTask.aiScore"> · {{ stageTask.aiScore }} 分</template>
                <el-button size="small" text type="primary" @click="assignStageTask">再练一次</el-button>
              </span>
            </div>
          </template>
        </div>

        <!-- 每日一练：独立于学习计划，没有计划时也能领题保持手感 -->
        <div class="daily-entry">
          <span class="de-label">每日一练</span>
          <span class="de-text">
            <template v-if="!daily.today">今天还没领题</template>
            <template v-else-if="daily.today.userAnswer">今日已练 · {{ daily.today.aiScore }} 分</template>
            <template v-else>今日题目待作答</template>
          </span>
          <el-button v-if="!daily.today" size="small" text type="primary" :loading="dailyLoading" @click="claimDaily">领取</el-button>
          <el-button v-else-if="!daily.today.userAnswer" size="small" text type="primary" @click="openAnswer(daily.today)">作答</el-button>
          <span class="de-streak">连续 {{ daily.streakDays }} 天</span>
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
            <!-- 练习稿不能只留在对话里：直接送去写作页，改完就能发布进作品流 -->
            <el-button :disabled="!writingContent.trim()" @click="sendToEditor(writingContent, writingTopic)">存到写作页</el-button>
          </div>
        </div>

        <!-- 计划作业作答：题目来自「布置本阶段作业」或今日一练，提交后由 AI 判定阶段是否达标 -->
        <div class="writing-full" v-else-if="answerMode && answerTarget">
          <div class="writing-full-head">
            <span>📝 {{ answerTarget.knowledgePoint || '作业' }}</span>
            <el-button size="small" text @click="answerMode = false">取消</el-button>
          </div>
          <p class="answer-question">{{ answerTarget.question }}</p>
          <textarea
            v-model="answerText"
            class="writing-full-editor"
            placeholder="按题目要求写下你的作答…"
          />
          <div class="writing-full-actions">
            <el-button type="primary" :loading="answerSubmitting" :disabled="!answerText.trim()" @click="submitAnswer">
              提交评估
            </el-button>
            <span class="answer-tip">提交后由教练评分；阶段作业达标即自动完成本阶段</span>
          </div>
        </div>

        <!-- 正常对话模式 -->
        <template v-else>
          <div class="chat-messages" ref="chatBox">
            <div v-for="(m, i) in chat" :key="i" class="msg" :class="{ user: m.role === 'user' }">
              <img v-if="m.role !== 'user'" src="/ai-mascot.png" class="msg-avatar" alt="教练" />
              <div class="msg-col">
                <span class="msg-bubble" v-html="renderMd(m.content)" />
                <div class="msg-meta">
                  <span v-if="m.time">{{ m.time }}</span>
                  <button class="copy-btn" @click="copyMsg(m.content)">复制</button>
                  <!-- AI 写的范文/续写要能直接进作品流，否则 AI 产出和作品库永远是割裂的 -->
                  <button v-if="m.role !== 'user' && m.content.length > 120" class="copy-btn" @click="sendToEditor(m.content)">
                    存到写作页
                  </button>
                </div>
              </div>
            </div>
            <div v-if="!chat.length" class="empty-chat">
              <img src="/ai-mascot.png" class="empty-img" alt="教练" />
              <p class="empty-title">你好！我是辞间教练</p>
              <p>告诉我你想学什么，我来为你制定学习计划</p>
              <p>发一段文字或点输入框左侧图标上传文档，我帮你诊断问题</p>
              <!-- 空态给可点的示例：新用户往往不知道该说什么，而这里是学习闭环的入口 -->
              <div class="quick-starts">
                <button v-for="t in QUICK_STARTS" :key="t" class="quick-chip" @click="quickStart(t)">{{ t }}</button>
              </div>
            </div>
            <div v-if="loading" class="msg">
              <img src="/ai-mascot.png" class="msg-avatar" alt="教练" />
              <div class="msg-col">
                <span v-if="streaming" class="msg-bubble" v-html="renderMd(streaming)" />
                <span v-else class="thinking">思考中…</span>
              </div>
            </div>
          </div>

          <!-- 计划生成结果的可落点：只在对话里回一句 toast 的话，用户没有下一步可点 -->
          <div v-if="planBanner" class="plan-banner">
            <div class="plan-banner-text">
              <b>学习计划已生成</b>
              <span>{{ planBanner.goal }}</span>
            </div>
            <div class="plan-banner-actions">
              <el-button size="small" type="primary" @click="$router.push('/study')">去学习中心开始</el-button>
              <el-button size="small" text @click="planBanner = null">关闭</el-button>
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
import { ref, computed, nextTick, onMounted, onActivated } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { useEditorStore } from '@/stores/editor'
import { Paperclip } from '@element-plus/icons-vue'
import {
  getDiagnosisDetail, getStudyPlan, getAssessments, getAssessment, getDailyPractice,
  type DiagnosisReport, type StudyPlan, type StudyPlanItem, type Assessment, type DailyPractice,
} from '@/api/study'
import {
  chatStream,
  submitAiTask,
  submitCorrectFile,
  createConversation,
  listConversations,
  listConversationMessages,
  updateConversationStage,
  waitTask,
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
const chat = ref<{ role: string; content: string; time?: string }[]>([])
const chatBox = ref<HTMLElement>()

/** 当前时间 HH:mm，用于气泡下方的时间戳 */
function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

async function copyMsg(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制')
  } catch {
    ElMessage.warning('复制失败，请手动选择复制')
  }
}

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
    chat.value = (r.data || []).map(m => ({ role: mapRole(m.role), content: m.content, time: fromNow(m.createdAt) }))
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
  // 计划与作业状态决定顶部卡片的入口，和会话列表并行拉取
  refreshStudy()
  const saved = Number(localStorage.getItem(convKey) || 0)
  const target = conversations.value.find(c => c.id === saved) || conversations.value[0]
  if (target) {
    await selectConversation(target.id)
  } else {
    await newConversation()
  }
})

// keep-alive 切换回来时自动滚到底部，并刷新计划/作业务业状态（可能在学习中心看过记录）
onActivated(() => {
  nextTick(() => scrollBottom())
  refreshStudy()
})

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
      chat.value.push({ role: 'assistant', content: reply, time: nowTime() })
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

// ── 教学阶段（与后端 TeachingStage 一致，自动推进，无需用户手动切换） ──
const STAGES = [
  { key: 'diagnose', label: '诊断' },
  { key: 'explain', label: '讲解' },
  { key: 'practice', label: '练习' },
  { key: 'review', label: '批改' },
  { key: 'rewrite', label: '重写' },
] as const

const currentStage = computed(() => {
  const c = conversations.value.find((x) => x.id === conversationId.value)
  return c?.stage || 'diagnose'
})
const currentStageIndex = computed(() => {
  const i = STAGES.findIndex((s) => s.key === currentStage.value)
  return i < 0 ? 0 : i
})
/** 每个阶段告诉用户"现在可以做什么"，避免只看到标签不知道下一步 */
const stageHint = computed(() => [
  '先说说你想学什么，我来判断你的起点',
  '我在讲这一步的要点，有疑问随时打断我',
  '动手写一小段，我来看你的问题在哪',
  '把练习或文档发我，我会给四维评分和改进建议',
  '按批改意见重写一版，我们收尾',
][currentStageIndex.value])

// ── 空态示例：点一下直接发出，降低"不知道说什么"的门槛 ──
const QUICK_STARTS = [
  '帮我制定短篇小说写作的学习计划',
  '我想学写散文，从哪开始',
  '帮我看看这段描写有什么问题',
  '给我出一个写作练习',
]
function quickStart(text: string) {
  if (loading.value) return
  input.value = text
  send()
}

/** 计划生成成功后的落点卡片 */
const planBanner = ref<{ goal: string } | null>(null)

/** 对话中提出的「制定学习计划」类需求：同步发起计划生成任务并落库，学习中心「学习地图」即可看到 */
const PLAN_INTENT = /学习计划|学习规划|学习路线|制定.{0,6}计划|规划.{0,8}(学习|写作)|生成.{0,6}计划|(想|要)学.{0,12}(写作|表达|文笔)/

function triggerStudyPlan(goal: string) {
  // 学习目标最长 255 字，超长截断避免校验失败
  const safeGoal = goal.length > 255 ? goal.slice(0, 255) : goal
  submitAiTask('/api/agent/task/study-plan', { goal: safeGoal })
    .then((r) => {
      ElMessage.info('正在为你生成学习计划…')
      // SSE 推送优先，通道不可用时自动降级轮询
      waitTask(r.data.taskId)
        .then(() => {
          // 除了 toast，再给一张可点击的落点卡片，否则用户不知道下一步去哪
          planBanner.value = { goal: safeGoal }
          ElMessage.success('学习计划已生成')
        })
        .catch((e: Error) => ElMessage.error(e.message || '学习计划生成失败'))
    })
    .catch(() => { /* 计划生成提交失败不阻塞对话 */ })
}

// ── 学习计划作业：入口在对话窗口，学习中心只做记录 ──
const plan = ref<StudyPlan | null>(null)
const assigning = ref(false)
/** 当前阶段最新一份作业（未作答优先，便于接着做） */
const stageTask = ref<Assessment | null>(null)
const answerMode = ref(false)
const answerTarget = ref<Assessment | null>(null)
const answerText = ref('')
const answerSubmitting = ref(false)
const daily = ref<DailyPractice>({ today: null, streakDays: 0 })
const dailyLoading = ref(false)

const currentItem = computed<StudyPlanItem | null>(() => {
  const p = plan.value
  if (!p?.currentItemId) return null
  return p.items.find((i) => i.id === p.currentItemId) ?? null
})

async function refreshStudy() {
  try {
    const r = await getStudyPlan()
    plan.value = r.data ?? null
  } catch { plan.value = null }
  await Promise.all([refreshStageTask(), refreshDaily()])
}

async function refreshStageTask() {
  const itemId = plan.value?.currentItemId
  if (!itemId) { stageTask.value = null; return }
  try {
    const r = await getAssessments()
    const list = (r.data || []).filter((a) => a.planItemId === itemId)
    stageTask.value = list.find((a) => !a.userAnswer) || list[0] || null
  } catch { stageTask.value = null }
}

async function refreshDaily() {
  try {
    const r = await getDailyPractice()
    daily.value = r.data ?? { today: null, streakDays: 0 }
  } catch { /* 无计划/无数据时保持空态 */ }
}

/** 按当前阶段布置作业：出题结果直接进作答区，不在页面之间跳转 */
async function assignStageTask() {
  const itemId = plan.value?.currentItemId
  if (!itemId || assigning.value) return
  assigning.value = true
  try {
    ElMessage.info('正在按本阶段目标出题…')
    const r = await submitAiTask('/api/agent/task/assess', { planItemId: itemId })
    const task = await waitTask(r.data.taskId)
    const result: any = task.result ? JSON.parse(task.result) : {}
    const id = Number(result.assessmentId || 0)
    if (id) {
      const d = await getAssessment(id)
      if (d.data) {
        answerTarget.value = d.data
        answerText.value = ''
        answerMode.value = true
      }
    }
    await refreshStageTask()
  } catch (e: any) {
    ElMessage.error(e?.message || '出题失败，请稍后重试')
  } finally {
    assigning.value = false
  }
}

async function claimDaily() {
  if (dailyLoading.value) return
  dailyLoading.value = true
  try {
    const r = await submitAiTask('/api/agent/task/assess/daily', {})
    await waitTask(r.data.taskId)
    await refreshDaily()
    if (daily.value.today && !daily.value.today.userAnswer) openAnswer(daily.value.today)
  } catch (e: any) {
    ElMessage.error(e?.message || '领取失败，请稍后重试')
  } finally {
    dailyLoading.value = false
  }
}

function openAnswer(a: Assessment) {
  answerTarget.value = a
  answerText.value = ''
  answerMode.value = true
}

/** 提交作业作答：异步评估 → 结果进对话流 → 刷新阶段/每日一练状态 */
async function submitAnswer() {
  const ans = answerText.value.trim()
  const target = answerTarget.value
  if (!ans || !target || answerSubmitting.value) return
  answerSubmitting.value = true
  try {
    const r = await submitAiTask('/api/agent/task/assess/answer', { assessmentId: target.id, answer: ans })
    const task = await waitTask(r.data.taskId)
    const result: any = task.result ? JSON.parse(task.result) : {}
    answerMode.value = false
    answerText.value = ''

    const lines = ['### 作业评估完成']
    if (result.diagnosisId) {
      try {
        const d = await getDiagnosisDetail(Number(result.diagnosisId))
        const rep: DiagnosisReport | null = d.data
        if (rep) {
          lines.push(
            `**综合评分：${rep.overallScore} 分**`,
            rep.summary,
            `- 词汇丰富度：${rep.dims.vocabulary?.score ?? '-'}`,
            `- 句式多样性：${rep.dims.sentence?.score ?? '-'}`,
            `- 谋篇布局：${rep.dims.structure?.score ?? '-'}`,
            `- 语言风格：${rep.dims.style?.score ?? '-'}`,
          )
        }
      } catch { /* 报告详情读取失败不影响结论 */ }
    }
    if (result.planFinished === true) lines.push('\n**这个学习计划的全部阶段都已通过。**')
    else if (result.passed === true) lines.push('\n**教练判定本阶段已通过，阶段自动完成。**')
    else if (target.planItemId) lines.push('\n**本阶段尚未达标**，按上面的建议修改后可以再练一次。')
    chat.value.push({ role: 'assistant', content: lines.join('\n'), time: nowTime() })

    // 提交作业即进入批改阶段（与后端「练习阶段不自动推进」的规则配合）
    try {
      const id = await ensureConversationId()
      await updateConversationStage(id, 'review')
      loadConversations()
    } catch { /* 阶段切换失败不影响评估结果 */ }

    await nextTick(() => scrollBottom())
    await refreshStudy()
  } catch (e: any) {
    ElMessage.error(e?.message || '评估失败，请稍后重试')
  } finally {
    answerSubmitting.value = false
  }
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
  chat.value.push({ role: 'user', content: msg, time: nowTime() })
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

const router = useRouter()
const editorStore = useEditorStore()

/**
 * 把 AI 产出的文字送进作品流：写作区练习稿、AI 写的范文都通过这里落到写作页，
 * 用户在写作页改完即可发布（不再只能复制粘贴）。
 */
function sendToEditor(content: string, title = '') {
  const text = content.trim()
  if (!text) return
  editorStore.clearDraft()
  // 标成 AI 参与：发布页会默认勾上「AI 辅助生成」，作品流里也能看出这篇是 AI 一起写的
  editorStore.setDraft({ title: (title || '').trim(), content: text, aiAssisted: true })
  router.push('/write')
}

// ── 提交写作 ──
async function submitWriting() {
  const text = writingContent.value.trim()
  if (!text || writingSubmitting.value) return
  writingSubmitting.value = true
  const msg = `我完成了写作练习，请评阅：\n${text}`
  try {
    chat.value.push({ role: 'user', content: msg, time: nowTime() })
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

async function onDocChange(e: Event) {  const target = e.target as HTMLInputElement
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

  chat.value.push({ role: 'user', content: `📄 请批改文档：${file.name}`, time: nowTime() })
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
    chat.value.push({ role: 'assistant', content: md || '文档批改完成，详细报告可在「学习中心」查看。', time: nowTime() })
  } catch (err: any) {
    const msg = typeof err === 'string' ? err : (err?.message || '请稍后重试')
    chat.value.push({ role: 'assistant', content: `文档批改失败：${msg}`, time: nowTime() })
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
  display: flex; min-height: calc(100vh - var(--topbar-h));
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
.side-title { font-family: var(--font-serif); font-size: var(--fs-base); font-weight: 600; color: var(--text-primary); }
.conv-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
.conv-item {
  display: flex; flex-direction: column; gap: 4px;
  padding: 10px 12px; border-radius: var(--radius-sm); cursor: pointer;
  transition: background 0.15s;
}
.conv-item:hover { background: var(--bg-hover); }
.conv-item.active { background: var(--accent-soft); }
.conv-title {
  font-size: var(--fs-sm); color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.conv-item.active .conv-title { color: var(--accent); font-weight: 500; }
.conv-time { font-size: 11px; color: var(--text-disabled); }

/* ═══ 中央区 ═══ */
.wenzi-center {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  max-height: calc(100vh - var(--topbar-h));
}
.chat-area {
  flex: 1; display: flex; flex-direction: column; overflow: hidden;
  min-height: 0;
}
.chat-head {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 24px; border-bottom: 1px solid var(--border-color);
  background: var(--bg-card); flex-shrink: 0;
  font-weight: 600; font-size: var(--fs-base); color: var(--text-primary);
}
.chat-head-avatar { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
.chat-head-tip { margin-left: auto; font-size: var(--fs-xs); font-weight: 400; color: var(--text-disabled); }

/* 教学阶段条 */
.stage-bar {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding: 10px 24px 0;
}
.stage-item {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: var(--fs-xs); color: var(--text-disabled);
}
.stage-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--border-strong); display: inline-block;
}
.stage-item.done { color: var(--text-secondary); }
.stage-item.done .stage-dot { background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.stage-item.active { color: var(--accent); font-weight: 600; }
.stage-item.active .stage-dot { background: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.stage-sep { width: 14px; height: 1px; background: var(--border-color); display: inline-block; }
.stage-hint {
  margin: 6px 24px 0; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.7;
}

/* 空态快捷示例 */
.quick-starts { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 22px; }
.quick-chip {
  padding: 7px 14px; border-radius: 999px; cursor: pointer;
  background: var(--bg-card); border: 1px solid var(--border-color);
  font-size: var(--fs-xs); color: var(--text-secondary);
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.quick-chip:hover { color: var(--accent); border-color: var(--accent); background: var(--accent-soft); }
.quick-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* 计划生成结果卡片 */
/* 计划作业卡：作业入口在对话里，学习中心只做记录 */
.plan-card {
  margin: 10px 24px 0; padding: 12px 14px; flex-shrink: 0;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}
.pc-head { display: flex; align-items: center; gap: 8px; }
.pc-title { font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.pc-link { margin-left: auto; font-size: var(--fs-xs); color: var(--accent); white-space: nowrap; }
.pc-content {
  margin: 6px 0 0; font-size: var(--fs-xs); line-height: 1.7; color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.pc-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.pc-done { display: flex; align-items: center; gap: 4px; font-size: var(--fs-xs); color: var(--text-secondary); }
/* 每日一练独立入口：轻量一行，与计划卡区分开 */
.daily-entry {
  display: flex; align-items: center; gap: 8px; flex-shrink: 0;
  margin: 8px 24px 0; padding: 6px 14px;
  font-size: var(--fs-xs);
  border-left: 2px solid var(--accent-amber);
}
.de-label { color: var(--text-primary); font-weight: 500; }
.de-text { color: var(--text-secondary); }
.de-streak { margin-left: auto; color: var(--text-disabled); }
.answer-question {
  margin: 0 0 12px; padding: 12px 14px; font-size: var(--fs-sm); line-height: 1.8;
  color: var(--text-primary); background: var(--bg-subtle); border-radius: var(--radius-sm);
}
.answer-tip { font-size: var(--fs-xs); color: var(--text-disabled); }

.plan-banner {
  display: flex; align-items: center; gap: 14px; margin: 0 24px 10px;
  padding: 12px 16px; border-radius: var(--radius-sm);
  background: var(--accent-soft); border: 1px solid var(--accent);
}
.plan-banner-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.plan-banner-text b { font-size: var(--fs-sm); color: var(--accent); }
.plan-banner-text span {
  font-size: var(--fs-xs); color: var(--text-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.plan-banner-actions { margin-left: auto; display: flex; align-items: center; gap: 4px; flex-shrink: 0; }

.chat-messages {
  flex: 1; overflow-y: auto; padding: 24px;
  display: flex; flex-direction: column; gap: 18px;
}

.empty-chat { text-align: center; padding: 72px 24px 40px; }
.empty-img { width: 88px; height: 88px; object-fit: contain; margin: 0 auto 16px; }
.empty-title {
  font-family: var(--font-serif);
  font-size: var(--fs-lg); font-weight: 600; color: var(--text-primary); margin-bottom: 12px;
}
.empty-chat p { color: var(--text-secondary); font-size: var(--fs-sm); line-height: 2; margin: 0; }

.msg { display: flex; align-items: flex-start; gap: 10px; }
.msg.user { justify-content: flex-end; }
.msg-avatar { width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0; object-fit: cover; margin-top: 2px; }
.msg-col { display: flex; flex-direction: column; gap: 4px; max-width: 74%; min-width: 0; }
.msg.user .msg-col { align-items: flex-end; }
.msg-bubble {
  padding: 12px 16px; border-radius: var(--radius-md);
  font-size: var(--fs-base); line-height: 1.75;
  background: var(--bg-card); border: 1px solid var(--border-color);
  color: var(--text-primary); word-break: break-word;
  box-shadow: var(--shadow-sm);
}
.msg.user .msg-bubble {
  background: var(--accent); border-color: var(--accent); color: var(--text-inverse);
  border-bottom-right-radius: var(--radius-xs);
}
.msg:not(.user) .msg-bubble { border-bottom-left-radius: var(--radius-xs); }
.msg-meta { display: flex; align-items: center; gap: 10px; padding: 0 2px; font-size: 11px; color: var(--text-disabled); }
.copy-btn { background: none; border: none; padding: 0; font-size: 11px; color: var(--text-disabled); cursor: pointer; }
.copy-btn:hover { color: var(--accent); }
.thinking { color: var(--text-disabled); font-size: var(--fs-sm); padding: 8px 0; }

/* ── Markdown 渲染 ── */
.msg-bubble :deep(p) { margin: 0 0 8px; }
.msg-bubble :deep(p:last-child) { margin-bottom: 0; }
.msg-bubble :deep(h1),
.msg-bubble :deep(h2),
.msg-bubble :deep(h3),
.msg-bubble :deep(h4) { margin: 10px 0 6px; font-size: 1em; font-weight: 600; font-family: var(--font-sans); }
.msg-bubble :deep(ul),
.msg-bubble :deep(ol) { padding-left: 20px; margin: 6px 0; }
.msg-bubble :deep(li) { margin: 2px 0; }
.msg-bubble :deep(strong) { font-weight: 600; }
.msg-bubble :deep(a) { color: var(--accent); text-decoration: underline; }
.msg-bubble :deep(code) {
  font-family: var(--font-mono); font-size: 0.88em;
  background: var(--bg-subtle); padding: 1px 5px; border-radius: var(--radius-xs);
}
.msg-bubble :deep(pre) {
  margin: 8px 0; padding: 12px 14px; overflow-x: auto;
  background: var(--bg-subtle); border-radius: var(--radius-sm);
}
.msg-bubble :deep(pre code) { background: none; padding: 0; font-size: 0.86em; line-height: 1.6; }
.msg-bubble :deep(blockquote) {
  margin: 8px 0; padding: 4px 12px;
  border-left: 3px solid var(--border-strong); color: var(--text-secondary);
}
.msg-bubble :deep(hr) { border: none; border-top: 1px solid var(--border-color); margin: 10px 0; }
.msg-bubble :deep(table) { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 0.92em; }
.msg-bubble :deep(th),
.msg-bubble :deep(td) { border: 1px solid var(--border-color); padding: 4px 8px; }
.msg.user .msg-bubble :deep(code),
.msg.user .msg-bubble :deep(pre) { background: rgba(255, 253, 249, 0.2); }
.msg.user .msg-bubble :deep(a) { color: var(--text-inverse); }

.chat-input {
  display: flex; align-items: center; gap: 8px; padding: 14px 24px;
  border-top: 1px solid var(--border-color); background: var(--bg-card); flex-shrink: 0;
}
.chat-input :deep(.el-input__wrapper) { border-radius: var(--radius-full); }
.upload-btn { flex-shrink: 0; padding: 8px; color: var(--text-secondary); }
.upload-btn:hover { color: var(--accent); }

/* 写作模式：对话区变为全屏编辑器 */
.writing-full { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.writing-full-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 24px; font-weight: 600; font-size: var(--fs-base);
  border-bottom: 1px solid var(--border-color); flex-shrink: 0;
  background: var(--bg-card);
}
.writing-full-editor {
  flex: 1; padding: 24px; border: none; resize: none;
  font-size: var(--fs-md); line-height: 2; color: var(--text-primary);
  background: transparent; outline: none; font-family: inherit;
}
.writing-full-editor::placeholder { color: var(--text-disabled); }
.writing-full-actions {
  display: flex; justify-content: flex-end; padding: 12px 24px;
  border-top: 1px solid var(--border-color); flex-shrink: 0; background: var(--bg-card);
}

@media (max-width: 1024px) {
  .wenzi-left { width: 210px; padding: 14px 10px; }
  .msg-col { max-width: 82%; }
}
@media (max-width: 768px) {
  .wenzi-left { display: none; }
  .chat-messages { padding: 16px; }
  .chat-head { padding: 12px 16px; }
  .chat-head-tip { display: none; }
  .chat-input { padding: 12px 16px; }
  .msg-col { max-width: 88%; }
}
</style>
