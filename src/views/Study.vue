<template>
  <div class="page">
    <div class="head"><h2>学习中心</h2><span class="sub">画像 · 计划 · 四维诊断 · 评估</span></div>
    <div v-loading="loading" class="content">

      <!-- 用户画像 -->
      <section class="card" v-if="profile">
        <h3 class="card-title">我的画像</h3>
        <div class="profile-grid">
          <div class="profile-item">
            <span class="label">学习目标</span>
            <span class="value goal">{{ profile.goal }}</span>
          </div>
          <div class="profile-item">
            <span class="label">当前水平</span>
            <el-tag :type="levelType" size="small">{{ profile.level }}</el-tag>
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

      <!-- 学习计划 -->
      <section class="card" v-if="plan">
        <div class="card-head">
          <h3 class="card-title">学习计划 · {{ plan.goal }}</h3>
          <el-tag :type="plan.status === 2 ? 'success' : 'primary'" size="small">{{ plan.status === 2 ? '已完成' : '进行中' }}</el-tag>
        </div>
        <div class="plan-progress">
          <el-progress :percentage="progressPercent" :stroke-width="10" />
          <span class="progress-text">{{ plan.completedItems }}/{{ plan.totalItems }} 项</span>
        </div>
        <div class="plan-items">
          <div v-for="(item, idx) in plan.items" :key="item.id" class="plan-item" :class="{ done: item.status === 1 }">
            <span class="stage-no">{{ idx + 1 }}</span>
            <div class="plan-body">
              <h4>{{ item.name }} <el-tag v-if="item.status === 1" type="success" size="small" effect="plain">已完成</el-tag></h4>
              <p>{{ item.content }}</p>
            </div>
            <div class="plan-action">
              <el-button
                v-if="item.status === 0" type="primary" size="small" plain
                :loading="completingId === item.id" @click="handleComplete(item)"
              >标记完成</el-button>
              <span v-else class="done-at">{{ formatDate(item.completedAt) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 无计划引导：生成入口在 AI 教练页（开题 M5 计划生成） -->
      <section class="card" v-else>
        <div class="no-plan-guide">
          <p>还没有学习计划——去 AI 教练页的「学习地图」设定目标，生成个性化计划</p>
          <el-button type="primary" size="small" @click="$router.push('/wenzi')">去生成学习计划</el-button>
        </div>
      </section>

      <!-- 四维诊断报告 -->
      <section class="card">
        <h3 class="card-title">四维诊断报告</h3>
        <p class="card-desc">词汇丰富度 · 句式多样性 · 谋篇布局 · 语言风格（每次批改/评估后由 AI 生成）</p>
        <div class="diagnosis-list" v-if="reports.length">
          <div v-for="r in reports" :key="r.id" class="diagnosis-row" @click="openReport(r.id)">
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
        <el-empty v-else description="暂无诊断报告，提交批改或评估后自动生成" :image-size="80" />
      </section>

      <!-- 评估记录 -->
      <section class="card">
        <h3 class="card-title">评估记录</h3>
        <div class="assess-list" v-if="assessmentList.length">
          <div v-for="a in assessmentList" :key="a.id" class="assess-item">
            <div class="assess-head">
              <el-tag size="small" effect="dark" class="kp-tag">{{ a.knowledgePoint }}</el-tag>
              <span class="score-chip">{{ a.aiScore }} 分</span>
              <span class="time">{{ formatDate(a.createdAt) }}</span>
            </div>
            <p class="assess-question"><span class="q-label">题</span>{{ a.question }}</p>
            <p class="assess-answer"><span class="q-label">答</span>{{ a.userAnswer }}</p>
            <p class="assess-feedback"><span class="q-label">评</span>{{ a.aiFeedback }}</p>
          </div>
        </div>
        <el-empty v-else description="暂无评估记录" :image-size="80" />
      </section>
    </div>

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
  getStudyProfile, getStudyPlan, completePlanItem,
  getAssessments, getDiagnosisList, getDiagnosisDetail,
  type StudyProfile, type StudyPlan, type StudyPlanItem,
  type DiagnosisReport, type DiagnosisReportSummary, type Assessment,
} from '@/api/study'
import { formatDate } from '@/utils/date'

const loading = ref(false)
const profile = ref<StudyProfile | null>(null)
const plan = ref<StudyPlan | null>(null)
const reports = ref<DiagnosisReportSummary[]>([])
const assessmentList = ref<Assessment[]>([])

const completingId = ref<number | null>(null)
const reportVisible = ref(false)
const detailLoading = ref(false)
const reportDetail = ref<DiagnosisReport | null>(null)

const levelType = computed(() => (profile.value?.level === '高级' ? 'success' : profile.value?.level === '初级' ? 'warning' : 'primary'))
const progressPercent = computed(() => (plan.value && plan.value.totalItems ? Math.round((plan.value.completedItems / plan.value.totalItems) * 100) : 0))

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

async function fetchAll() {
  loading.value = true
  try {
    // 画像/计划/报告/评估相互独立，单个失败不阻塞其余区块
    const [p, pl, r, a] = await Promise.allSettled([getStudyProfile(), getStudyPlan(), getDiagnosisList(), getAssessments()])
    if (p.status === 'fulfilled') profile.value = p.value.data ?? null
    if (pl.status === 'fulfilled') plan.value = pl.value.data ?? null
    if (r.status === 'fulfilled') reports.value = r.value.data ?? []
    if (a.status === 'fulfilled') assessmentList.value = a.value.data ?? []
  } finally {
    loading.value = false
  }
}

async function handleComplete(item: StudyPlanItem) {
  if (!plan.value) return
  completingId.value = item.id
  try {
    const res = await completePlanItem(plan.value.id, item.id)
    if (res.data) plan.value = res.data
    ElMessage.success('已标记完成')
  } finally {
    completingId.value = null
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
.page { max-width: 860px; margin: 0 auto; padding: 24px 20px 60px; }
.head { display: flex; align-items: baseline; gap: 12px; margin-bottom: 20px; }
.head h2 { margin: 0; font-size: 22px; color: #1a1a1a; }
.sub { font-size: 13px; color: #999; }

.content { display: flex; flex-direction: column; gap: 18px; }
.card { background: #fff; border: 1px solid #eee9dd; border-radius: 12px; padding: 20px 24px; }
.card-head { display: flex; align-items: center; justify-content: space-between; }
.card-title { margin: 0 0 4px; font-size: 16px; color: #1a1a1a; }
.card-desc { margin: 0 0 14px; font-size: 12px; color: #b0a99a; }

.profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; margin-top: 12px; }
.profile-item { display: flex; flex-direction: column; gap: 6px; }
.profile-item.span2 { grid-column: span 2; }
.label { font-size: 12px; color: #999; }
.value.goal { font-size: 15px; font-weight: 600; color: #8b7dd6; }
.point-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.empty-tip { font-size: 12px; color: #ccc; }

.plan-progress { display: flex; align-items: center; gap: 14px; margin: 14px 0 16px; }
.plan-progress :deep(.el-progress) { flex: 1; }
.progress-text { font-size: 13px; color: #666; white-space: nowrap; }
.plan-items { display: flex; flex-direction: column; gap: 10px; }
.plan-item { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border: 1px solid #f0ece1; border-radius: 8px; transition: background 0.2s; }
.plan-item.done { background: #faf9f5; }
.stage-no { flex-shrink: 0; width: 24px; height: 24px; border-radius: 50%; background: #f0ece1; color: #8a8578; font-size: 12px; display: flex; align-items: center; justify-content: center; margin-top: 2px; }
.plan-item.done .stage-no { background: #e3eddc; color: #6b8e6e; }
.plan-body { flex: 1; }
.plan-body h4 { margin: 0 0 4px; font-size: 14px; color: #1a1a1a; display: flex; align-items: center; gap: 8px; }
.plan-body p { margin: 0; font-size: 13px; color: #8a8578; line-height: 1.7; }
.plan-action { flex-shrink: 0; }
.done-at { font-size: 12px; color: #6b8e6e; .no-plan-guide { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 4px; }
.no-plan-guide p { margin: 0; color: var(--text-secondary, #888); font-size: 14px; }
.diagnosis-list { display: flex; flex-direction: column; }gap: 10px; margin-top: 8px; }
.diagnosis-row { display: flex; align-items: center; gap: 16px; padding: 14px 16px; border: 1px solid #f0ece1; border-radius: 8px; cursor: pointer; transition: border-color 0.2s; }
.diagnosis-row:hover { border-color: #d8cfb8; }
.diagnosis-score { flex-shrink: 0; width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; }
.diagnosis-score.good { background: rgba(107,142,110,0.12); color: #6b8e6e; }
.diagnosis-score.mid { background: rgba(217,119,6,0.1); color: #d97706; }
.diagnosis-score.low { background: rgba(194,123,123,0.12); color: #c27b7b; }
.diagnosis-body { flex: 1; min-width: 0; }
.diagnosis-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.time { font-size: 12px; color: #b0a99a; }
.diagnosis-summary { margin: 0; font-size: 13px; color: #666; line-height: 1.6; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.diagnosis-arrow { flex-shrink: 0; font-size: 12px; color: #b0a99a; }

.assess-list { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
.assess-item { padding: 14px 16px; border: 1px solid #f0ece1; border-radius: 8px; }
.assess-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.kp-tag { background: #8b7dd6; }
.score-chip { font-size: 13px; font-weight: 700; color: #d97706; }
.q-label { flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; margin-right: 8px; border-radius: 4px; background: #f0ece1; color: #8a8578; font-size: 11px; }
.assess-question, .assess-answer, .assess-feedback { margin: 0 0 6px; font-size: 13px; line-height: 1.7; color: #444; display: flex; }
.assess-answer { color: #666; }
.assess-feedback { margin-bottom: 0; color: #6b8e6e; }

.report-overall { display: flex; gap: 16px; align-items: center; padding-bottom: 16px; border-bottom: 1px solid #f0ece1; margin-bottom: 16px; }
.overall-score { flex-shrink: 0; width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; }
.overall-score.good { background: rgba(107,142,110,0.12); color: #6b8e6e; }
.overall-score.mid { background: rgba(217,119,6,0.1); color: #d97706; }
.overall-score.low { background: rgba(194,123,123,0.12); color: #c27b7b; }
.overall-label { margin: 0 0 6px; font-size: 12px; color: #b0a99a; }
.overall-summary { margin: 0; font-size: 13px; color: #444; line-height: 1.7; }
.dim-block { margin-bottom: 16px; }
.dim-head { display: flex; align-items: center; gap: 12px; }
.dim-name { flex-shrink: 0; width: 76px; font-size: 13px; font-weight: 600; color: #1a1a1a; }
.dim-bar { flex: 1; }
.dim-comment { margin: 8px 0 4px; font-size: 13px; color: #666; line-height: 1.7; }
.dim-suggestions { margin: 0; padding-left: 20px; }
.dim-suggestions li { font-size: 13px; color: #8b7dd6; line-height: 1.8; }
</style>
