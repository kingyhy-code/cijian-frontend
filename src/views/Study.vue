<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">学习中心</h2>
        <p class="page-sub">画像 · 学习路径 · 每日一练 · 四维诊断</p>
      </div>
      <div class="head-actions">
        <router-link to="/wenzi" class="head-link">问字教练 →</router-link>
        <span v-if="plan" class="head-stage">
          {{ plan.status === 2 ? '计划已全部通过' : `第 ${plan.currentStageIndex} / ${plan.totalItems} 阶段` }}
        </span>
      </div>
    </div>

    <div v-loading="loading" class="wrap">
      <!-- 学习状态：目标/水平/进度 + 三个关键数字，一屏看清"我现在在哪" -->
      <section class="hero">
        <div class="hero-main">
          <p class="hero-kicker">当前学习目标</p>
          <h3 class="hero-goal" :class="{ muted: !goalText }">{{ goalText || '还没有设定学习目标' }}</h3>
          <div class="hero-meta">
            <el-tag :type="levelType" size="small" effect="light">{{ profile?.level || '水平未评定' }}</el-tag>
            <span v-if="profile?.weakPoints?.length" class="hero-weak">
              薄弱点：{{ profile.weakPoints.slice(0, 3).join('、') }}
            </span>
            <span v-else class="hero-weak muted">完成一次作业后自动更新画像</span>
          </div>
          <div v-if="plan" class="hero-progress">
            <el-progress :percentage="progressPercent" :stroke-width="8" :show-text="false" />
            <span class="hero-progress-text">{{ plan.completedItems }}/{{ plan.totalItems }} 阶段已通过</span>
          </div>
        </div>
        <div class="hero-stats">
          <div class="hstat"><b>{{ daily.streakDays }}</b><span>连续打卡</span></div>
          <div class="hstat"><b>{{ latestScore ?? '—' }}</b><span>最新综合分</span></div>
          <div class="hstat"><b>{{ totalExercises }}</b><span>练习次数</span></div>
        </div>
      </section>

      <div class="dash">
        <!-- 主列：学习路径 → 作业 -->
        <div class="dash-main">
          <section class="card">
            <div class="card-head">
              <h3 class="card-title">学习路径</h3>
              <el-tag v-if="plan" :type="plan.status === 2 ? 'success' : 'primary'" size="small" effect="plain">
                {{ plan.status === 2 ? '已全部通过' : '进行中' }}
              </el-tag>
            </div>

            <template v-if="plan">
              <ol class="timeline">
                <li
                  v-for="(item, idx) in plan.items" :key="item.id" class="tl-item"
                  :class="{ done: item.status === 1, current: item.id === plan.currentItemId }"
                >
                  <span class="tl-dot">{{ item.status === 1 ? '✓' : idx + 1 }}</span>
                  <div class="tl-body">
                    <div class="tl-head">
                      <h4>{{ item.name }}</h4>
                      <span v-if="item.id === plan.currentItemId" class="tl-now">当前阶段</span>
                    </div>
                    <p class="tl-content">{{ item.content }}</p>
                    <div class="tl-foot">
                      <template v-if="item.status === 1">
                        <span v-if="item.evidenceScore != null" class="tl-score">判定 {{ item.evidenceScore }} 分</span>
                        <el-button
                          v-if="item.evidenceDiagnosisId" size="small" text
                          @click="openReport(item.evidenceDiagnosisId)"
                        >查看判定依据</el-button>
                      </template>
                      <el-button
                        v-else-if="item.id === plan.currentItemId" type="primary" size="small"
                        :loading="stageGeneratingId === item.id" @click="practiceStage(item)"
                      >练这一阶段</el-button>
                      <span v-else class="tl-lock">完成上一阶段后解锁</span>
                    </div>
                  </div>
                </li>
              </ol>
              <p class="hint">阶段是否完成由教练判定：提交本阶段作业并通过评估后自动通过，无需手动勾选。</p>
            </template>

            <div v-else class="empty-plan">
              <p>还没有学习计划。去「问字」告诉教练你的目标（如「帮我制定短篇小说写作的学习计划」），即可生成分阶段路线。</p>
              <router-link class="go-wenzi" to="/wenzi">去「问字」生成学习计划 →</router-link>
            </div>
          </section>

          <section class="card">
            <div class="card-head">
              <h3 class="card-title">作业</h3>
              <span v-if="stageAssessments.length" class="card-note">当前阶段 {{ stageAssessments.length }} 份</span>
            </div>

            <div v-if="stageAssessments.length" class="assess-list">
              <div v-for="a in stageAssessments" :key="a.id" class="assess-item">
                <div class="assess-head">
                  <el-tag size="small" effect="dark" class="kp-tag">{{ a.knowledgePoint }}</el-tag>
                  <span v-if="a.userAnswer" class="score-chip">{{ a.aiScore }} 分</span>
                  <el-tag v-else size="small" type="warning" effect="plain">待完成</el-tag>
                  <span class="time">{{ formatDate(a.createdAt) }}</span>
                  <el-button v-if="!a.userAnswer" size="small" type="primary" class="answer-btn" @click="openAnswer(a)">去作答</el-button>
                </div>
                <p class="assess-question"><span class="q-label">题</span>{{ a.question }}</p>
                <template v-if="a.userAnswer">
                  <p class="assess-answer"><span class="q-label">答</span>{{ a.userAnswer }}</p>
                  <p class="assess-feedback"><span class="q-label">评</span>{{ a.aiFeedback }}</p>
                </template>
              </div>
            </div>
            <p v-else class="card-desc empty-inline">
              {{ plan ? '当前阶段还没有作业，点上方阶段的「练这一阶段」布置' : '生成学习计划后，作业会按阶段布置到这里' }}
            </p>

            <div v-if="historyAssessments.length" class="history-block">
              <h4 class="group-title">往期练习</h4>
              <div class="assess-list">
                <div v-for="a in visibleHistory" :key="a.id" class="assess-item">
                  <div class="assess-head">
                    <el-tag size="small" effect="plain" :type="sourceTagType(a.source)">{{ sourceLabel(a.source) }}</el-tag>
                    <el-tag size="small" effect="dark" class="kp-tag">{{ a.knowledgePoint }}</el-tag>
                    <span v-if="a.userAnswer" class="score-chip">{{ a.aiScore }} 分</span>
                    <el-tag v-else size="small" type="warning" effect="plain">待完成</el-tag>
                    <span class="time">{{ formatDate(a.createdAt) }}</span>
                    <el-button v-if="!a.userAnswer" size="small" type="primary" class="answer-btn" @click="openAnswer(a)">去作答</el-button>
                  </div>
                  <p class="assess-question"><span class="q-label">题</span>{{ a.question }}</p>
                  <template v-if="a.userAnswer">
                    <p class="assess-answer"><span class="q-label">答</span>{{ a.userAnswer }}</p>
                    <p class="assess-feedback"><span class="q-label">评</span>{{ a.aiFeedback }}</p>
                  </template>
                </div>
              </div>
              <el-button
                v-if="historyAssessments.length > 4" size="small" text type="primary"
                class="more-btn" @click="showAllHistory = !showAllHistory"
              >{{ showAllHistory ? '收起' : `显示全部 ${historyAssessments.length} 份` }}</el-button>
            </div>
          </section>
        </div>

        <!-- 侧栏：每日一练 → 能力四维 → 最近诊断 -->
        <aside class="dash-side">
          <section class="card daily-card">
            <div class="card-head">
              <h3 class="card-title">每日一练</h3>
              <span class="streak"><b>{{ daily.streakDays }}</b> 天</span>
            </div>
            <template v-if="daily.today">
              <div class="daily-top">
                <span class="kp-text">{{ daily.today.knowledgePoint }}</span>
                <span v-if="daily.today.userAnswer" class="daily-score">{{ daily.today.aiScore }} 分</span>
                <span v-else class="daily-pending">待作答</span>
              </div>
              <p class="daily-q">{{ daily.today.question }}</p>
              <p v-if="daily.today.userAnswer" class="daily-feedback">{{ daily.today.aiFeedback }}</p>
              <el-button v-else type="primary" size="small" class="daily-btn" @click="openAnswer(daily.today)">去作答</el-button>
            </template>
            <template v-else>
              <p class="card-desc">今天还没练习题，按你的薄弱点出 1 道，保持手感</p>
              <el-button type="primary" size="small" :loading="dailyGenerating" @click="claimDaily">领取今日练习</el-button>
            </template>
          </section>

          <section class="card">
            <div class="card-head">
              <h3 class="card-title">能力四维</h3>
              <span v-if="latestDims" class="card-note">最近一次诊断</span>
            </div>
            <div v-if="latestDims" class="skill-list">
              <div v-for="dim in dimList" :key="dim.key" class="skill-row">
                <span class="skill-name">{{ dim.label }}</span>
                <el-progress class="skill-bar" :percentage="latestDims[dim.key]?.score ?? 0" :show-text="false" :stroke-width="6" />
                <span class="skill-val">{{ latestDims[dim.key]?.score ?? '-' }}</span>
              </div>
            </div>
            <p v-else class="card-desc">完成一次作业或文件批改后，这里展示四维能力分布</p>
          </section>

          <section class="card">
            <div class="card-head">
              <h3 class="card-title">最近诊断</h3>
              <span v-if="totalReports" class="card-note">共 {{ totalReports }} 份</span>
            </div>
            <div v-if="recentReports.length" class="report-list">
              <div
                v-for="r in recentReports" :key="r.id" class="report-row"
                role="button" tabindex="0" @click="openReport(r.id)" @keydown.enter="openReport(r.id)"
              >
                <div class="report-score" :class="scoreClass(r.overallScore)">{{ r.overallScore }}</div>
                <div class="report-body">
                  <p class="report-summary">{{ r.summary }}</p>
                  <span class="time">{{ sourceTypeText(r.sourceType) }} · {{ formatDate(r.createdAt) }}</span>
                </div>
              </div>
            </div>
            <p v-else class="card-desc">暂无诊断报告，提交作业后自动生成</p>
          </section>
        </aside>
      </div>
    </div>

    <!-- 作业作答 -->
    <el-dialog v-model="answerVisible" title="完成作业" width="600px" top="8vh">
      <div v-if="answerTarget" class="answer-box">
        <div class="answer-q">
          <div class="answer-tags">
            <el-tag size="small" effect="dark" class="kp-tag">{{ answerTarget.knowledgePoint }}</el-tag>
            <el-tag size="small" effect="plain" :type="sourceTagType(answerTarget.source)">{{ sourceLabel(answerTarget.source) }}</el-tag>
          </div>
          <p>{{ answerTarget.question }}</p>
        </div>
        <el-input v-model="answerText" type="textarea" :rows="6" placeholder="在此写下你的作答…" />
        <p v-if="answerTarget.planItemId" class="answer-tip">提交后由教练评分并判定本阶段是否通过；未达标会指出差距，修改后可重做本阶段作业。</p>
      </div>
      <template #footer>
        <el-button @click="answerVisible = false">取消</el-button>
        <el-button type="primary" :loading="answerSubmitting" :disabled="!answerText.trim()" @click="submitAnswer">提交评估</el-button>
      </template>
    </el-dialog>

    <!-- 诊断报告详情 -->
    <el-dialog v-model="reportVisible" title="四维诊断报告" width="640px" top="6vh">
      <div v-if="reportDetail" v-loading="detailLoading">
        <div class="report-overall">
          <div class="overall-score" :class="scoreClass(reportDetail.overallScore)">{{ reportDetail.overallScore }}</div>
          <div>
            <p class="overall-label">综合评分 · {{ sourceTypeText(reportDetail.sourceType) }} · {{ formatDate(reportDetail.createdAt) }}</p>
            <p class="overall-summary">{{ reportDetail.summary }}</p>
          </div>
        </div>
        <div v-for="dim in dimList" :key="dim.key" class="dim-block">
          <div class="dim-head">
            <span class="dim-name">{{ dim.label }}</span>
            <el-progress class="dim-bar" :percentage="reportDetail.dims[dim.key].score" :stroke-width="8" />
          </div>
          <p class="dim-comment">{{ reportDetail.dims[dim.key].comment }}</p>
          <ul class="dim-suggestions">
            <li v-for="(s, i) in reportDetail.dims[dim.key].suggestions" :key="i">{{ s }}</li>
          </ul>
        </div>
      </div>
      <template #footer>
        <el-button @click="reportVisible = false">关闭</el-button>
        <el-button type="primary" :disabled="!reportDetail" @click="rewriteFromReport">据此重写</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  getStudyProfile, getStudyPlan, getDailyPractice,
  getAssessments, getDiagnosisList, getDiagnosisDetail,
  type StudyProfile, type StudyPlan, type StudyPlanItem, type DailyPractice,
  type DiagnosisReport, type DiagnosisReportSummary, type Assessment,
} from '@/api/study'
import { submitAiTask, waitTask } from '@/api/agent'
import { formatDate } from '@/utils/date'

const router = useRouter()
const loading = ref(false)
const profile = ref<StudyProfile | null>(null)
const plan = ref<StudyPlan | null>(null)
const reports = ref<DiagnosisReportSummary[]>([])
const assessments = ref<Assessment[]>([])
const daily = ref<DailyPractice>({ today: null, streakDays: 0 })
/** 最新诊断的四维分数（能力四维用） */
const latestDims = ref<DiagnosisReport['dims'] | null>(null)
/** 往期练习是否展开全部 */
const showAllHistory = ref(false)

const stageGeneratingId = ref<number | null>(null)
const dailyGenerating = ref(false)
const reportVisible = ref(false)
const detailLoading = ref(false)
const reportDetail = ref<DiagnosisReport | null>(null)

// ── 作业：作答 ──
const answerVisible = ref(false)
const answerTarget = ref<Assessment | null>(null)
const answerText = ref('')
const answerSubmitting = ref(false)

const levelType = computed(() => (profile.value?.level === '高级' ? 'success' : profile.value?.level === '初级' ? 'warning' : 'primary'))
/** 目标文案：画像里的目标优先；画像是空的（如从问字直接生成计划）时回落到计划目标，避免"有计划却显示未设定目标" */
const goalText = computed(() => profile.value?.goal || plan.value?.goal || '')
const progressPercent = computed(() => (plan.value && plan.value.totalItems ? Math.round((plan.value.completedItems / plan.value.totalItems) * 100) : 0))
const totalExercises = computed(() => assessments.value.length)
const totalReports = computed(() => reports.value.length)
const latestScore = computed(() => reports.value[0]?.overallScore ?? null)
/** 侧栏只放最近 5 份，完整列表在作业与批改记录里 */
const recentReports = computed(() => reports.value.slice(0, 5))

/** 当前阶段作业：按当前计划项布置的题（其它阶段的历史作业归入往期） */
const stageAssessments = computed(() => {
  const currentId = plan.value?.currentItemId
  if (!currentId) return []
  return assessments.value.filter((a) => a.planItemId === currentId)
})

/** 往期练习：排除当前阶段作业与今日每日一练（侧栏卡片已展示，避免同屏重复） */
const historyAssessments = computed(() => {
  const currentIds = stageAssessments.value.map((a) => a.id)
  const todayId = daily.value.today?.id
  return assessments.value.filter((a) => !currentIds.includes(a.id) && a.id !== todayId)
})

const visibleHistory = computed(() => (showAllHistory.value ? historyAssessments.value : historyAssessments.value.slice(0, 4)))

const dimList = [
  { key: 'vocabulary', label: '词汇丰富度' },
  { key: 'sentence', label: '句式多样性' },
  { key: 'structure', label: '谋篇布局' },
  { key: 'style', label: '语言风格' },
] as const

function scoreClass(score: number) {
  if (score >= 85) return 'good'
  if (score >= 60) return 'mid'
  return 'low'
}

function sourceTypeText(t: string) {
  return t === 'correct_file' ? '文件批改' : t === 'assess' ? '出题评估' : t
}

function sourceLabel(source: string) {
  return source === 'plan' ? '阶段作业' : source === 'daily' ? '每日一练' : '自由练习'
}

function sourceTagType(source: string): 'primary' | 'warning' | 'info' {
  return source === 'plan' ? 'primary' : source === 'daily' ? 'warning' : 'info'
}

/** 等任务终态（SSE 推送优先 + 轮询兜底），返回 result 里的业务 JSON */
async function waitTaskJson(taskId: number): Promise<Record<string, unknown>> {
  const task = await waitTask(taskId)
  try {
    return task.result ? JSON.parse(task.result) : {}
  } catch {
    return {}
  }
}

async function fetchAll() {
  loading.value = true
  try {
    // 画像/计划/报告/作业/每日一练相互独立，单个失败不阻塞其余区块
    const [p, pl, r, a, d] = await Promise.allSettled([
      getStudyProfile(), getStudyPlan(), getDiagnosisList(), getAssessments(), getDailyPractice(),
    ])
    if (p.status === 'fulfilled') profile.value = p.value.data ?? null
    // 「暂无学习计划」属正常空态（getStudyPlan 已静默），失败即视为无计划
    plan.value = pl.status === 'fulfilled' ? (pl.value.data ?? null) : null
    if (r.status === 'fulfilled') reports.value = r.value.data ?? []
    if (a.status === 'fulfilled') assessments.value = a.value.data ?? []
    if (d.status === 'fulfilled') daily.value = d.value.data ?? { today: null, streakDays: 0 }

    // 最新诊断的四维分数（能力四维用）
    latestDims.value = null
    if (reports.value.length) {
      try {
        const d = await getDiagnosisDetail(reports.value[0].id)
        latestDims.value = d.data?.dims ?? null
      } catch { /* 详情读取失败不影响列表展示 */ }
    }
  } finally {
    loading.value = false
  }
}

/** 按当前阶段布置作业（知识点与达标要求都取该阶段） */
async function practiceStage(item: StudyPlanItem) {
  if (stageGeneratingId.value) return
  stageGeneratingId.value = item.id
  try {
    ElMessage.info('正在按本阶段目标出题…')
    const r = await submitAiTask('/api/agent/task/assess', { planItemId: item.id })
    await waitTaskJson(r.data.taskId)
    ElMessage.success('已布置本阶段作业，请在下方「作业」完成')
    await fetchAll()
  } catch (e: any) {
    ElMessage.error(e?.message || '出题失败，请稍后重试')
  } finally {
    stageGeneratingId.value = null
  }
}

/** 领取今日每日一练（后端一天一题幂等，重复领取返回当天原题） */
async function claimDaily() {
  if (dailyGenerating.value) return
  dailyGenerating.value = true
  try {
    ElMessage.info('正在出今日练习…')
    const r = await submitAiTask('/api/agent/task/assess/daily', {})
    await waitTaskJson(r.data.taskId)
    ElMessage.success('今日练习已就绪')
    await fetchAll()
  } catch (e: any) {
    ElMessage.error(e?.message || '出题失败，请稍后重试')
  } finally {
    dailyGenerating.value = false
  }
}

function openAnswer(a: Assessment) {
  answerTarget.value = a
  answerText.value = ''
  answerVisible.value = true
}

async function submitAnswer() {
  const answer = answerText.value.trim()
  if (!answerTarget.value || !answer || answerSubmitting.value) return
  answerSubmitting.value = true
  try {
    const r = await submitAiTask('/api/agent/task/assess/answer', {
      assessmentId: answerTarget.value.id,
      answer,
    })
    const result = await waitTaskJson(r.data.taskId)
    answerVisible.value = false
    if (result.planFinished === true) {
      ElMessage.success('太棒了，这个学习计划的全部阶段都已通过')
    } else if (result.passed === true) {
      ElMessage.success('教练判定本阶段已通过，阶段自动完成')
    } else if (answerTarget.value.planItemId) {
      ElMessage.warning('本阶段尚未达标，反馈里已写明差距，修改后可再练一次')
    } else {
      ElMessage.success('评估完成，已生成诊断报告')
    }
    await fetchAll()
  } catch (e: any) {
    ElMessage.error(e?.message || '评估失败，请稍后重试')
  } finally {
    answerSubmitting.value = false
  }
}

async function openReport(id: number) {
  reportVisible.value = true
  detailLoading.value = true
  reportDetail.value = null
  try {
    const res = await getDiagnosisDetail(id)
    reportDetail.value = res.data ?? null
  } finally {
    detailLoading.value = false
  }
}

/** 带着这份诊断的建议去写作页改写（写作页右侧常驻建议清单） */
function rewriteFromReport() {
  if (!reportDetail.value) return
  reportVisible.value = false
  router.push({ path: '/write', query: { fromDiagnosis: String(reportDetail.value.id) } })
}

onMounted(fetchAll)
</script>

<style scoped>
.page { max-width: 1180px; }
.head-actions { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
.head-link { font-size: var(--fs-sm); color: var(--accent); white-space: nowrap; }
.head-link:hover { color: var(--accent-hover); }
.head-stage {
  font-size: var(--fs-sm); color: var(--accent);
  background: var(--accent-soft); border-radius: 999px; padding: 4px 12px;
}

.wrap { display: flex; flex-direction: column; gap: 18px; }

/* ── 学习状态条 ── */
.hero {
  display: flex; align-items: center; justify-content: space-between; gap: 28px;
  padding: 24px 28px;
  background: linear-gradient(135deg, var(--accent-soft) 0%, var(--bg-card) 62%);
  border: 1px solid var(--border-color); border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
.hero-main { min-width: 0; flex: 1; }
.hero-kicker { margin: 0 0 6px; font-size: var(--fs-xs); color: var(--text-secondary); letter-spacing: 0.08em; }
.hero-goal {
  margin: 0 0 10px; font-family: var(--font-serif); font-size: var(--fs-xl);
  color: var(--text-primary); line-height: 1.35;
}
.hero-goal.muted { color: var(--text-disabled); }
.hero-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.hero-weak { font-size: var(--fs-xs); color: var(--text-secondary); }
.hero-weak.muted { color: var(--text-disabled); }
.hero-progress { display: flex; align-items: center; gap: 12px; margin-top: 16px; max-width: 460px; }
.hero-progress :deep(.el-progress) { flex: 1; }
.hero-progress-text { font-size: var(--fs-xs); color: var(--text-secondary); white-space: nowrap; }

.hero-stats { display: flex; gap: 10px; flex-shrink: 0; }
.hstat {
  min-width: 84px; padding: 12px 14px; text-align: center;
  background: rgba(255, 253, 249, 0.72); border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}
.hstat b { display: block; font-size: 22px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; line-height: 1.2; }
.hstat span { font-size: var(--fs-xs); color: var(--text-secondary); }

/* ── 两栏 ── */
.dash {
  display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 18px; align-items: start;
}
.dash-main, .dash-side { display: flex; flex-direction: column; gap: 18px; min-width: 0; }

.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 20px 22px;
}
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.card-title { margin: 0; font-family: var(--font-serif); font-size: var(--fs-md); color: var(--text-primary); }
.card-desc { margin: 0; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.7; }
.card-note { font-size: var(--fs-xs); color: var(--text-disabled); }
.hint { margin: 14px 0 0; font-size: var(--fs-xs); color: var(--text-disabled); line-height: 1.7; }
.empty-inline { margin: 4px 0 0; }

/* ── 学习路径时间线 ── */
.timeline { list-style: none; margin: 0; padding: 4px 0 0; }
.tl-item { position: relative; padding: 0 0 18px 40px; }
.tl-item::before {
  content: ''; position: absolute; left: 13px; top: 30px; bottom: 0; width: 2px;
  background: var(--border-color);
}
.tl-item:last-child { padding-bottom: 0; }
.tl-item:last-child::before { display: none; }
.tl-item.done::before { background: var(--accent-soft); }
.tl-dot {
  position: absolute; left: 0; top: 0; width: 28px; height: 28px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg-subtle); color: var(--text-secondary);
  font-size: var(--fs-xs); font-weight: 600;
}
.tl-item.done .tl-dot { background: var(--accent-soft); color: var(--accent); }
.tl-item.current .tl-dot { background: var(--accent); color: var(--text-inverse); box-shadow: 0 0 0 4px var(--accent-soft); }
.tl-body {
  padding: 14px 16px; border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  background: var(--bg-card); transition: border-color 0.2s;
}
.tl-item.done .tl-body { background: var(--bg-subtle); }
.tl-item.current .tl-body { border-color: var(--accent); background: var(--accent-soft); }
.tl-head { display: flex; align-items: center; gap: 8px; }
.tl-head h4 { margin: 0; font-family: var(--font-sans); font-size: var(--fs-base); color: var(--text-primary); }
.tl-now {
  font-size: 11px; color: var(--text-inverse); background: var(--accent);
  border-radius: 999px; padding: 1px 8px;
}
.tl-content { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.8; }
.tl-foot { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.tl-score { font-size: var(--fs-xs); color: var(--accent); font-variant-numeric: tabular-nums; }
.tl-lock { font-size: var(--fs-xs); color: var(--text-disabled); }

/* ── 空计划 ── */
.empty-plan p { margin: 0 0 10px; font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.8; }
.go-wenzi { font-size: var(--fs-sm); color: var(--accent); text-decoration: none; }
.go-wenzi:hover { color: var(--accent-hover); text-decoration: underline; }

/* ── 作业 ── */
.assess-list { display: flex; flex-direction: column; gap: 12px; }
.assess-item { padding: 14px 16px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); }
.assess-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.kp-tag { background: var(--accent); border-color: var(--accent); color: var(--text-inverse); }
.score-chip { font-size: var(--fs-sm); font-weight: 700; color: var(--accent-amber); }
.answer-btn { margin-left: auto; }
.time { font-size: var(--fs-xs); color: var(--text-disabled); }
.q-label {
  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin-right: 8px; border-radius: var(--radius-xs);
  background: var(--bg-subtle); color: var(--text-secondary); font-size: 11px;
}
.assess-question, .assess-answer, .assess-feedback {
  margin: 0 0 8px; font-size: var(--fs-sm); line-height: 1.8; color: var(--text-primary); display: flex;
}
.assess-answer { color: var(--text-secondary); }
.assess-feedback { margin-bottom: 0; color: var(--accent); }
.history-block { margin-top: 20px; padding-top: 16px; border-top: 1px dashed var(--border-color); }
.group-title {
  margin: 0 0 12px; font-size: var(--fs-sm); font-weight: 600;
  color: var(--text-primary); font-family: var(--font-sans);
}
.more-btn { margin-top: 10px; }

/* ── 每日一练 ── */
.daily-card { border-color: var(--accent-amber); background: var(--accent-amber-soft); }
.daily-card .card-title { color: var(--accent-amber); }
.streak { font-size: var(--fs-xs); color: var(--text-secondary); }
.streak b { font-size: var(--fs-lg); color: var(--accent-amber); font-variant-numeric: tabular-nums; }
.daily-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.kp-text { font-size: var(--fs-xs); color: var(--text-inverse); background: var(--accent-amber); border-radius: 999px; padding: 2px 10px; }
.daily-score { font-size: var(--fs-sm); font-weight: 700; color: var(--accent-amber); }
.daily-pending { font-size: var(--fs-xs); color: var(--text-secondary); }
.daily-q {
  margin: 0 0 10px; font-size: var(--fs-sm); color: var(--text-primary); line-height: 1.8;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.daily-feedback { margin: 0; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.7; }
.daily-btn { margin-top: 2px; }

/* ── 能力四维 ── */
.skill-list { display: flex; flex-direction: column; gap: 10px; }
.skill-row { display: flex; align-items: center; gap: 10px; }
.skill-name { width: 76px; flex-shrink: 0; font-size: var(--fs-xs); color: var(--text-secondary); text-align: right; }
.skill-bar { flex: 1; }
.skill-val { width: 26px; flex-shrink: 0; font-size: var(--fs-xs); color: var(--text-secondary); text-align: right; font-variant-numeric: tabular-nums; }

/* ── 最近诊断 ── */
.report-list { display: flex; flex-direction: column; gap: 8px; max-height: 340px; overflow-y: auto; }
.report-row {
  display: flex; align-items: center; gap: 12px; padding: 10px 12px;
  border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  cursor: pointer; transition: border-color 0.2s;
}
.report-row:hover { border-color: var(--accent); }
.report-row:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.report-score {
  flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: var(--fs-sm); font-weight: 700; font-variant-numeric: tabular-nums;
}
.report-score.good { background: var(--accent-soft); color: var(--accent); }
.report-score.mid { background: var(--accent-amber-soft); color: var(--accent-amber); }
.report-score.low { background: var(--accent-rouge-soft); color: var(--accent-rouge); }
.report-body { min-width: 0; flex: 1; }
.report-summary {
  margin: 0 0 2px; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.6;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

/* ── 作答弹窗 ── */
.answer-box { display: flex; flex-direction: column; gap: 14px; }
.answer-tags { display: flex; gap: 8px; }
.answer-q p { margin: 10px 0 0; font-size: var(--fs-base); line-height: 1.9; color: var(--text-primary); }
.answer-tip { margin: 0; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.7; }

/* ── 诊断详情弹窗 ── */
.report-overall {
  display: flex; gap: 16px; align-items: center; padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color); margin-bottom: 16px;
}
.overall-score {
  flex-shrink: 0; width: 64px; height: 64px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums;
}
.overall-score.good { background: var(--accent-soft); color: var(--accent); }
.overall-score.mid { background: var(--accent-amber-soft); color: var(--accent-amber); }
.overall-score.low { background: var(--accent-rouge-soft); color: var(--accent-rouge); }
.overall-label { margin: 0 0 6px; font-size: var(--fs-xs); color: var(--text-disabled); }
.overall-summary { margin: 0; font-size: var(--fs-sm); color: var(--text-primary); line-height: 1.8; }
.dim-block { margin-bottom: 18px; }
.dim-head { display: flex; align-items: center; gap: 12px; }
.dim-name { flex-shrink: 0; width: 80px; font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.dim-bar { flex: 1; }
.dim-comment { margin: 8px 0 4px; font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.8; }
.dim-suggestions { margin: 0; padding-left: 20px; }
.dim-suggestions li { font-size: var(--fs-sm); color: var(--accent); line-height: 1.9; }

/* 断点 900px：笔记本常见的 1000~1280 宽仍保留两栏，只有平板竖屏/手机才降为单列 */
@media (max-width: 900px) {
  .dash { grid-template-columns: 1fr; }
  .hero { flex-direction: column; align-items: stretch; gap: 18px; }
  .hero-stats { justify-content: space-between; }
}
@media (max-width: 768px) {
  .hero-goal { font-size: var(--fs-lg); }
  .hero-stats { flex-wrap: wrap; }
  .hstat { flex: 1; min-width: 0; }
  .card-head { flex-wrap: wrap; }
  .tl-item { padding-left: 34px; }
}
</style>
