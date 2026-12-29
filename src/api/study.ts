import { get, post } from './request'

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
  status: number // 0 待完成 1 已完成
  completedAt: string | null
  sortOrder: number
}

export interface StudyPlan {
  id: number
  goal: string
  status: number // 1 进行中 2 已完成
  totalItems: number
  completedItems: number
  createdAt: string
  updatedAt: string
  items: StudyPlanItem[]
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
  question: string
  userAnswer: string
  aiScore: string
  aiFeedback: string
  createdAt: string
}

/** 查询画像 */
export function getStudyProfile() {
  return get<StudyProfile>('/api/study/profile')
}

/** 查询学习计划（含计划项列表与整体完成率）；silent：用户尚未生成计划时后端返回「暂无学习计划」属正常空态，不弹错误提示 */
export function getStudyPlan() {
  return get<StudyPlan>('/api/study/plan', undefined, true)
}

/** 标记计划项完成（后端 CAS 幂等：重复勾选不重复计数） */
export function completePlanItem(planId: number, itemId: number) {
  return post<StudyPlan>(`/api/study/plan/${planId}/item/${itemId}/complete`)
}

/** 评估记录列表（后端分页返回，取 records 平铺为旧数组类型） */
export function getAssessments() {
  return get<{ records: Assessment[] }>('/api/study/assessments')
    .then((res) => ({ ...res, data: res.data?.records ?? [] }))
}

/** 诊断报告列表（按时间倒序；后端分页返回，取 records） */
export function getDiagnosisList() {
  return get<{ records: DiagnosisReportSummary[] }>('/api/study/diagnosis/list')
    .then((res) => ({ ...res, data: res.data?.records ?? [] }))
}

/** 诊断报告详情（四维评分 + 评语 + 改进建议） */
export function getDiagnosisDetail(id: number) {
  return get<DiagnosisReport>(`/api/study/diagnosis/${id}`)
}
