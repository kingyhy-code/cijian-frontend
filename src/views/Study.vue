<template>
  <div class="page">
    <div class="head"><h2>学习中心</h2><span class="sub">画像 · 学习计划 · 每日一练 · 四维诊断</span></div>
    <div v-loading="loading" class="content">

      <!-- 用户画像 -->
      <section class="card" v-if="profile">
        <h3 class="card-title">我的画像</h3>
        <div class="profile-grid">
          <div class="profile-item">
            <span class="label">学习目标</span>
            <span class="value goal">{{ profile.goal || '未设定' }}</span>
          </div>
          <div class="profile-item">
            <span class="label">当前水平</span>
            <el-tag :type="levelType" size="small">{{ profile.level || '未评定' }}</el-tag>
          </div>
          <div class="profile-item span2">
            <span class="label">薄弱点</span>
            <div class="point-tags">
              <el-tag v-for="p in profile.weakPoints" :key="p" type="danger" effect="plain" size="small">{{ p }}</el-tag>
              <span v-if="!profile.weakPoints.length" class="empty-tip">暂无</span>
            </div>
          </div>
          <div class="profile-item span2">
            <span class="label">已掌握</span>
            <div class="point-tags">
              <el-tag v-for="p in profile.masteredPoints" :key="p" type="success" effect="plain" size="small">{{ p }}</el-tag>
              <span v-if="!profile.masteredPoints.length" class="empty-tip">暂无</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 学习计划：阶段完成由教练判定，学习中心只负责「练」与「看依据」 -->
      <section class="card">
        <div class="card-head">
          <h3 class="card-title">学习计划<span v-if="plan"> · {{ plan.goal }}</span></h3>
          <el-tag v-if="plan" :type="plan.status === 2 ? 'success' : 'primary'" size="small">
            {{ plan.status === 2 ? '已全部完成' : `第 ${plan.currentStageIndex}/${plan.totalItems} 阶段` }}
          </el-tag>
        </div>

        <template v-if="plan">
          <div class="plan-progress">
            <el-progress :percentage="progressPercent" :stroke-width="10" />
            <span class="progress-text">{{ plan.completedItems }}/{{ plan.totalItems }} 阶段已通过</span>
          </div>
          <div class="plan-items">
            <div
              v-for="(item, idx) in plan.items" :key="item.id" class="plan-item"
              :class="{ done: item.status === 1, current: item.id === plan.currentItemId }"
            >
              <span class="stage-no">{{ item.status === 1 ? '✓' : idx + 1 }}</span>
              <div class="plan-body">
                <h4>
                  {{ item.name }}
                  <el-tag v-if="item.status === 1" type="success" size="small" effect="plain">已通过</el-tag>
                  <el-tag v-else-if="item.id === plan.currentItemId" size="small" effect="dark" class="cur-tag">当前阶段</el-tag>
                </h4>
                <p>{{ item.content }}</p>
              </div>
              <div class="plan-action">
                <template v-if="item.status === 1">
                  <span v-if="item.evidenceScore != null" class="evidence-score">{{ item.evidenceScore }} 分</span>
                  <el-button
                    v-if="item.evidenceDiagnosisId" size="small" text
                    @click="openReport(item.evidenceDiagnosisId)"
                  >判定依据</el-button>
                </template>
                <el-button
                  v-else-if="item.id === plan.currentItemId" type="primary" size="small"
                  :loading="stageGeneratingId === item.id" @click="practiceStage(item)"
                >练这一阶段</el-button>
                <span v-else class="locked-tip">完成上一阶段后解锁</span>
              </div>
            </div>
          </div>
          <p class="card-desc judgement-hint">阶段是否完成由教练判定：提交本阶段作业并通过评估后自动完成，无需手动勾选。</p>
        </template>

        <div v-else class="plan-empty">
          <p class="card-desc">还没有学习计划。去「问字」告诉教练你的目标（如「帮我制定短篇小说写作的学习计划」），即可生成分阶段路线。</p>
          <router-link class="go-wenzi" to="/wenzi">去「问字」生成学习计划 →</router-link>
        </div>
      </section>

      <!-- 每日一练：没有学习计划的时段也有题可练 -->
      <section class="card">
        <div class="card-head">
          <h3 class="card-title">每日一练</h3>
          <div class="card-head-actions">
            <span class="streak">连续打卡 <b>{{ daily.streakDays }}</b> 天</span>
            <el-button
              v-if="!daily.today" size="small" type="primary" plain
              :loading="dailyGenerating" @click="claimDaily"
            >领取今日练习</el-button>
            <el-button
              v-else-if="!daily.today.userAnswer" size="small" type="primary"
              @click="openAnswer(daily.today)"
            >去作答</el-button>
          </div>
        </div>
        <p class="card-desc">按薄弱点每天出一道写作练习，保持手感</p>
        <div v-if="daily.today" class="daily-box">
          <div class="assess-head">
            <el-tag size="small" effect="dark" class="kp-tag">{{ daily.today.knowledgePoint }}</el-tag>
            <span v-if="daily.today.userAnswer" class="score-chip">{{ daily.today.aiScore }} 分</span>
            <el-tag v-else size="small" type="warning" effect="plain">待作答</el-tag>
            <span class="time">{{ formatDate(daily.today.createdAt) }}</span>
          </div>
          <p class="assess-question"><span class="q-label">题</span>{{ daily.today.question }}</p>
          <template v-if="daily.today.userAnswer">
            <p class="assess-answer"><span class="q-label">答</span>{{ daily.today.userAnswer }}</p>
            <p class="assess-feedback"><span class="q-label">评</span>{{ daily.today.aiFeedback }}</p>
          </template>
        </div>
        <el-empty v-else description="今日练习还没领取" :image-size="70" />
      </section>

      <!-- 作业与练习 -->
      <section class="card">
        <h3 class="card-title">作业</h3>
        <p class="card-desc">作业按学习计划阶段布置；提交后由教练评分，并判定该阶段是否通过</p>
        <template v-if="workGroups.length">
          <template v-for="group in workGroups" :key="group.title">
            <h4 class="group-title">{{ group.title }}</h4>
            <div class="assess-list">
              <div v-for="a in group.items" :key="a.id" class="assess-item">
                <div class="assess-head">
                  <el-tag size="small" effect="dark" class="kp-tag">{{ a.knowledgePoint }}</el-tag>
                  <el-tag size="small" effect="plain" :type="sourceTagType(a.source)">{{ sourceLabel(a.source) }}</el-tag>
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
          </template>
        </template>
        <el-empty v-else description="还没有练习记录：先领「每日一练」，或在当前阶段点「练这一阶段」" :image-size="80" />
      </section>

      <!-- 数据总览 -->
      <section class="card">
        <h3 class="card-title">数据总览</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-val">{{ totalExercises }}</div>
            <div class="stat-lbl">练习次数</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ totalReports }}</div>
            <div class="stat-lbl">诊断报告</div>
          </div>
          <div class="stat-item">
            <div class="stat-val">{{ latestScore ?? '—' }}</div>
            <div class="stat-lbl">最新综合分</div>
          </div>
        </div>
        <div v-if="latestDims" class="skill-list">
          <div v-for="dim in dimList" :key="dim.key" class="skill-row">
            <span class="skill-name">{{ dim.label }}</span>
            <el-progress class="skill-bar" :percentage="latestDims[dim.key]?.score ?? 0" :show-text="false" :stroke-width="6" />
            <span class="skill-val">{{ latestDims[dim.key]?.score ?? '-' }}</span>
          </div>
        </div>
        <p v-else class="card-desc skill-empty">提交文档批改或完成作业后，这里展示四维能力分布</p>
      </section>

      <!-- 四维诊断报告 -->
      <section class="card">
        <h3 class="card-title">四维诊断报告</h3>
        <p class="card-desc">词汇丰富度 · 句式多样性 · 谋篇布局 · 语言风格（每次批改/评估后由 AI 生成）</p>
        <div class="diagnosis-list" v-if="reports.length">
          <div
            v-for="r in reports" :key="r.id" class="diagnosis-row"
            role="button" tabindex="0"
            @click="openReport(r.id)" @keydown.enter="openReport(r.id)"
          >
            <div class="diagnosis-score" :class="scoreClass(r.overallScore)">{{ r.overallScore }}</div>
            <div class="diagnosis-body">
              <div class="diagnosis-meta">
                <el-tag size="small" effect="plain">{{ sourceTypeText(r.sourceType) }}</el-tag>
                <span class="time">{{ formatDate(r.createdAt) }}</span>
              </div>
              <p class="diagnosis-summary">{{ r.summary }}</p>
            </div>
            <span class="diagnosis-arrow">查看详情 →</span>
          </div>
        </div>
        <el-empty v-else description="暂无诊断报告，提交文档批改或完成作业后自动生成" :image-size="80" />
      </section>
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
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getStudyProfile, getStudyPlan, getDailyPractice,
  getAssessments, getDiagnosisList, getDiagnosisDetail,
  type StudyProfile, type StudyPlan, type StudyPlanItem, type DailyPractice,
  type DiagnosisReport, type DiagnosisReportSummary, type Assessment,
} from '@/api/study'
import { submitAiTask, waitTask } from '@/api/agent'
import { formatDate } from '@/utils/date'

const loading = ref(false)
const profile = ref<StudyProfile | null>(null)
const plan = ref<StudyPlan | null>(null)
const reports = ref<DiagnosisReportSummary[]>([])
const assessments = ref<Assessment[]>([])
const daily = ref<DailyPractice>({ today: null, streakDays: 0 })
/** 最新诊断的四维分数（数据总览用） */
const latestDims = ref<DiagnosisReport['dims'] | null>(null)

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
const progressPercent = computed(() => (plan.value && plan.value.totalItems ? Math.round((plan.value.completedItems / plan.value.totalItems) * 100) : 0))
const totalExercises = computed(() => assessments.value.length)
const totalReports = computed(() => reports.value.length)
const latestScore = computed(() => reports.value[0]?.overallScore ?? null)

/** 当前阶段作业：按当前计划项布置的题（其它阶段的历史作业归入往期） */
const stageAssessments = computed(() => {
  const currentId = plan.value?.currentItemId
  if (!currentId) return []
  return assessments.value.filter((a) => a.planItemId === currentId)
})

const workGroups = computed(() => {
  const currentIds = stageAssessments.value.map((a) => a.id)
  // 今日每日一练在上方卡片已展示，这里去掉避免同屏重复
  const todayId = daily.value.today?.id
  const history = assessments.value.filter((a) => !currentIds.includes(a.id) && a.id !== todayId)
  return [
    { title: '当前阶段作业', items: stageAssessments.value },
    { title: '往期练习', items: history },
  ].filter((g) => g.items.length)
})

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

    // 最新诊断的四维分数（数据总览用）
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
    ElMessage.success('已布置本阶段作业，请在下方「当前阶段作业」完成')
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

onMounted(fetchAll)
</script>

<style scoped>
.page { max-width: var(--content-max); }
.head { display: flex; align-items: baseline; gap: 12px; margin-bottom: 24px; }
.head h2 { margin: 0; font-family: var(--font-serif); font-size: var(--fs-xl); color: var(--text-primary); }
.sub { font-size: var(--fs-sm); color: var(--text-secondary); }

.content { display: flex; flex-direction: column; gap: 18px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 22px 24px;
}
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.card-head-actions { display: flex; align-items: center; gap: 10px; }
.card-title { margin: 0 0 6px; font-family: var(--font-serif); font-size: var(--fs-md); color: var(--text-primary); }
.card-desc { margin: 0 0 14px; font-size: var(--fs-xs); color: var(--text-secondary); }

.profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; margin-top: 14px; }
.profile-item { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.profile-item.span2 { grid-column: span 2; }
.label { font-size: var(--fs-xs); color: var(--text-secondary); }
.value.goal { font-size: var(--fs-base); font-weight: 600; color: var(--accent); }
.point-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.empty-tip { font-size: var(--fs-xs); color: var(--text-disabled); }

/* 数据总览 */
.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 14px 0 18px; }
.stat-item {
  text-align: center; padding: 14px 8px;
  background: var(--bg-subtle); border-radius: var(--radius-sm);
}
.stat-val { font-size: 24px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.stat-lbl { font-size: var(--fs-xs); color: var(--text-secondary); margin-top: 4px; }
.skill-list { display: flex; flex-direction: column; gap: 10px; }
.skill-row { display: flex; align-items: center; gap: 12px; }
.skill-name { width: 80px; flex-shrink: 0; font-size: var(--fs-sm); color: var(--text-secondary); text-align: right; }
.skill-bar { flex: 1; }
.skill-val { width: 28px; flex-shrink: 0; font-size: var(--fs-sm); color: var(--text-secondary); text-align: right; font-variant-numeric: tabular-nums; }
.skill-empty { margin: 0; }

/* 学习计划 */
.plan-empty { padding: 8px 0 4px; }
.plan-empty .card-desc { margin-bottom: 10px; }
.go-wenzi { font-size: var(--fs-sm); color: var(--accent); text-decoration: none; }
.go-wenzi:hover { color: var(--accent-hover); text-decoration: underline; }
.plan-progress { display: flex; align-items: center; gap: 14px; margin: 16px 0 18px; }
.plan-progress :deep(.el-progress) { flex: 1; }
.progress-text { font-size: var(--fs-sm); color: var(--text-secondary); white-space: nowrap; }
.plan-items { display: flex; flex-direction: column; gap: 10px; }
.plan-item {
  display: flex; align-items: flex-start; gap: 14px; padding: 14px 16px;
  border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  background: var(--bg-card); transition: border-color 0.2s, background 0.2s;
}
.plan-item:hover { border-color: var(--border-strong); }
.plan-item.done { background: var(--bg-subtle); }
.plan-item.current { border-color: var(--accent); background: var(--accent-soft); }
.stage-no {
  flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%;
  background: var(--bg-subtle); color: var(--text-secondary); font-size: var(--fs-xs);
  display: flex; align-items: center; justify-content: center; margin-top: 2px;
}
.plan-item.done .stage-no { background: var(--accent-soft); color: var(--accent); }
.plan-item.current .stage-no { background: var(--accent); color: var(--text-inverse); }
.plan-body { flex: 1; min-width: 0; }
.plan-body h4 { margin: 0 0 4px; font-size: var(--fs-base); color: var(--text-primary); display: flex; align-items: center; gap: 8px; font-family: var(--font-sans); }
.plan-body p { margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.8; }
.plan-action { flex-shrink: 0; display: flex; align-items: center; gap: 6px; }
.cur-tag { background: var(--accent); border-color: var(--accent); color: var(--text-inverse); }
.evidence-score { font-size: var(--fs-xs); color: var(--accent); font-variant-numeric: tabular-nums; }
.locked-tip { font-size: var(--fs-xs); color: var(--text-disabled); white-space: nowrap; }
.judgement-hint { margin: 14px 0 0; }

/* 每日一练 */
.streak { font-size: var(--fs-xs); color: var(--text-secondary); }
.streak b { color: var(--accent-amber); font-size: var(--fs-base); }
.daily-box { border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 16px; }

/* 诊断报告 */
.diagnosis-list { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
.diagnosis-row {
  display: flex; align-items: center; gap: 16px; padding: 14px 16px;
  border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.diagnosis-row:hover { border-color: var(--accent); box-shadow: var(--shadow-sm); }
.diagnosis-row:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.diagnosis-score {
  flex-shrink: 0; width: 52px; height: 52px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: var(--fs-lg); font-weight: 700; font-variant-numeric: tabular-nums;
}
.diagnosis-score.good { background: var(--accent-soft); color: var(--accent); }
.diagnosis-score.mid { background: var(--accent-amber-soft); color: var(--accent-amber); }
.diagnosis-score.low { background: var(--accent-rouge-soft); color: var(--accent-rouge); }
.diagnosis-body { flex: 1; min-width: 0; }
.diagnosis-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.time { font-size: var(--fs-xs); color: var(--text-disabled); }
.diagnosis-summary {
  margin: 0; font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.7;
  overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.diagnosis-arrow { flex-shrink: 0; font-size: var(--fs-xs); color: var(--text-disabled); }
.diagnosis-row:hover .diagnosis-arrow { color: var(--accent); }

/* 作业与练习 */
.group-title {
  margin: 18px 0 10px; font-size: var(--fs-sm); font-weight: 600;
  color: var(--text-primary); font-family: var(--font-sans);
}
.group-title:first-of-type { margin-top: 4px; }
.assess-list { display: flex; flex-direction: column; gap: 12px; }
.assess-item { padding: 16px; border: 1px solid var(--border-color); border-radius: var(--radius-sm); }
.assess-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.kp-tag { background: var(--accent); border-color: var(--accent); color: var(--text-inverse); }
.score-chip { font-size: var(--fs-sm); font-weight: 700; color: var(--accent-amber); }
.answer-btn { margin-left: auto; }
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

/* 作答弹窗 */
.answer-box { display: flex; flex-direction: column; gap: 14px; }
.answer-tags { display: flex; gap: 8px; }
.answer-q p { margin: 10px 0 0; font-size: var(--fs-base); line-height: 1.9; color: var(--text-primary); }
.answer-tip { margin: 0; font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.7; }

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

@media (max-width: 768px) {
  .head { flex-direction: column; align-items: flex-start; gap: 4px; }
  .profile-grid { grid-template-columns: 1fr; }
  .profile-item.span2 { grid-column: span 1; }
  .card-head { flex-direction: column; align-items: flex-start; gap: 8px; }
  .card-head-actions { flex-wrap: wrap; }
  .plan-item { flex-wrap: wrap; }
  .plan-action { width: 100%; justify-content: flex-end; }
}
</style>
