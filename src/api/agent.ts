import { get } from './request'

export interface TaskItem {
  task_id: string
  plan_id: string
  step_number: number
  topic: string
  description: string
  status: 'pending' | 'in_progress' | 'completed'
  created_at: string
  completed_at: string | null
}

export interface UserTasksData {
  tasks: TaskItem[]
  total: number
  completed: number
  percentage: number
}

export interface ProgressSummary {
  user_id: string
  level: string
  total_writings: number
  total_exercises: number
  overall_accuracy: number
  skill_scores: Record<string, number>
  completed_tasks: number
  total_tasks: number
}

export interface Badge {
  id: string; name: string; icon: string; desc: string; earned: boolean
}

export interface AgentProfile {
  user_id: string; level: string; total_writings: number
  skill_scores: Record<string, number>
  cumulative_words: number; learning_days: number; badges: Badge[]
}

/** 获取用户学习任务列表（计划面板用） */
export function getUserTasks(userId: string) {
  return get<UserTasksData>(`/api/agent/tasks/${userId}`)
}

/** 获取用户学习进度总览 */
export function getProgressSummary(userId: string) {
  return get<ProgressSummary>(`/api/agent/progress/summary/${userId}`)
}

/** 获取用户学习档案（字数/天数/徽章） */
export function getAgentProfile(userId: string) {
  return get<AgentProfile>(`/api/agent/profile/${userId}`)
}
