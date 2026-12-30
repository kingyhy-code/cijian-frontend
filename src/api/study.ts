import { get } from './request'

// ---- 学习与画像模块（方案 §6.5）----

export interface StudyProfile {
  goal: string
  level: string // 初级 / 中级 / 高级
  weakPoints: string[]
  masteredPoints: string[]
  updatedAt: string
}

export interface StudyPlanItem {
  id: number
  planId: number
  name: string
  content: string
  status: number // 0 待完成 1 已完成（由 AI 评估判定，无用户勾选入口）
  completedAt: string | null
  /** 判定通过的诊断报告 id（「查看判定依据」） */
  evidenceDiagnosisId: number | null
  /** 判定通过时的综合分 */
  evidenceScore: number | null
  sortOrder: number
}

export interface StudyPlan {
  id: number
  goal: string
  status: number // 1 进行中 2 已完成 3 已归档（换新计划时旧计划归档）
  totalItems: number
  completedItems: number
  completionRate: number
  createdAt: string
  updatedAt: string
  /** 当前阶段（第一个未完成项）的 itemId；全部完成时为 null */
  currentItemId: number | null
  /** 当前阶段序号（从 1 开始）；全部完成时为总阶段数 */
  currentStageIndex: number
  items: StudyPlanItem[]
}

/** 历史计划摘要（学习中心归档区）：不带阶段明细，按创建时间倒序 */
export interface PlanSummary {
  id: number
  goal: string
  status: number // 1 进行中 2 已完成 3 已归档
  totalItems: number
  completedItems: number
  completionRate: number
  createdAt: string
}

export interface DiagnosisDim {
  score: number
  comment: string
  suggestions: string[]
}

export interface DiagnosisReportSummary {
  id: number
  sourceType: string // correct_file / assess
  overallScore: number
  summary: string
  createdAt: string
}

export interface DiagnosisReport extends DiagnosisReportSummary {
  sourceTaskId: number | null
  dims: {
    vocabulary: DiagnosisDim // 词汇丰富度
    sentence: DiagnosisDim // 句式多样性
    structure: DiagnosisDim // 谋篇布局
    style: DiagnosisDim // 语言风格
  }
}

export interface Assessment {
  id: number
  knowledgePoint: string
  /** 关联学习计划阶段；非计划作业为 null */
  planItemId: number | null
  /** plan 阶段作业 / daily 每日一练 / free 自由练习 */
  source: string
  /** 每日一练归属日期 */
  practiceDate: string | null
  question: string
  userAnswer: string
  aiScore: string
  aiFeedback: string
  createdAt: string
}

/** 每日一练聚合：今日题目 + 连续打卡天数 */
export interface DailyPractice {
  today: Assessment | null
  streakDays: number
}

/** 查询画像 */
export function getStudyProfile() {
  return get<StudyProfile>('/api/study/profile')
}

/** 查询学习计划（含计划项列表、完成率与当前阶段）；silent：用户尚未生成计划时后端返回「暂无学习计划」属正常空态，不弹错误提示 */
export function getStudyPlan() {
  return get<StudyPlan>('/api/study/plan', undefined, true)
}

/** 每日一练（今日题目 + 连续打卡天数；未领取时 today 为 null） */
export function getDailyPractice() {
  return get<DailyPractice>('/api/study/practice/daily')
}

/** 评估记录列表（后端分页返回，取 records 平铺为旧数组类型）；一次取 50 条够学习中心分组展示 */
export function getAssessments() {
  return get<{ records: Assessment[] }>('/api/study/assessments', { page: 1, size: 50 })
    .then((res) => ({ ...res, data: res.data?.records ?? [] }))
}

/** 历史计划列表（进行中/已完成/已归档，倒序）：学习中心只做记录展示 */
export function getPlans() {
  return get<PlanSummary[]>('/api/study/plans')
}

/** 单条作业详情（对话窗口出题后按 assessmentId 取题面作答） */
export function getAssessment(id: number) {
  return get<Assessment>(`/api/study/assessment/${id}`)
}

/** 诊断报告列表（按时间倒序；后端分页返回，取 records）；与作业列表同口径取 50 条 */
export function getDiagnosisList() {
  return get<{ records: DiagnosisReportSummary[] }>('/api/study/diagnosis/list', { page: 1, size: 50 })
    .then((res) => ({ ...res, data: res.data?.records ?? [] }))
}

/** 诊断报告详情（四维评分 + 评语 + 改进建议） */
export function getDiagnosisDetail(id: number) {
  return get<DiagnosisReport>(`/api/study/diagnosis/${id}`)
}
