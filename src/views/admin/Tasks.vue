<template>
  <div class="dash">
    <!-- 概览统计 -->
    <div class="stats" v-if="overview">
      <div class="stat"><span class="n">{{ overview.totalTasks }}</span><span class="l">总任务数</span></div>
      <div class="stat ok"><span class="n">{{ overview.statusCount.success }}</span><span class="l">成功</span></div>
      <div class="stat warn"><span class="n">{{ overview.statusCount.pending + overview.statusCount.processing }}</span><span class="l">待处理/处理中</span></div>
      <div class="stat err"><span class="n">{{ overview.statusCount.failed }}</span><span class="l">失败</span></div>
      <div class="stat"><span class="n">{{ overview.successRate ?? '—' }}{{ overview.successRate != null ? '%' : '' }}</span><span class="l">成功率</span></div>
    </div>

    <!-- 状态分布 + 类型分布 -->
    <div class="row" v-if="overview">
      <div class="card">
        <h3>任务状态分布</h3>
        <div class="bar">
          <div class="seg ok" :style="{ flex: overview.statusCount.success }" />
          <div class="seg warn" :style="{ flex: overview.statusCount.pending + overview.statusCount.processing }" />
          <div class="seg err" :style="{ flex: overview.statusCount.failed }" />
        </div>
        <div class="legend">
          <span><i class="dot ok" />成功 {{ overview.statusCount.success }}</span>
          <span><i class="dot warn" />待处理/处理中 {{ overview.statusCount.pending + overview.statusCount.processing }}</span>
          <span><i class="dot err" />失败 {{ overview.statusCount.failed }}</span>
        </div>
      </div>
      <div class="card">
        <h3>任务类型分布</h3>
        <div v-for="(n, t) in overview.typeCount" :key="t" class="type-row">
          <span>{{ typeLabel(String(t)) }}</span><span class="type-n">{{ n }}</span>
        </div>
        <p v-if="!Object.keys(overview.typeCount).length" class="nil">暂无任务</p>
      </div>
    </div>

    <!-- 任务列表 -->
    <div class="card">
      <div class="list-head">
        <h3>任务列表</h3>
        <div class="filters">
          <el-select v-model="filterStatus" placeholder="全部状态" size="small" clearable style="width: 130px" @change="fetchTasks">
            <el-option label="待处理" :value="0" />
            <el-option label="处理中" :value="1" />
            <el-option label="成功" :value="2" />
            <el-option label="失败" :value="3" />
          </el-select>
          <el-select v-model="filterType" placeholder="全部类型" size="small" clearable style="width: 130px" @change="fetchTasks">
            <el-option v-for="t in taskTypes" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
          <el-button size="small" @click="refreshAll">刷新</el-button>
        </div>
      </div>

      <el-table :data="tasks" v-loading="loading" size="small" :row-key="(r: AiTaskVO) => r.id">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ typeText(row.taskType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="input" label="任务内容" min-width="220" show-overflow-tooltip />
        <el-table-column prop="userId" label="用户" width="64" />
        <el-table-column label="重试" width="60">
          <template #default="{ row }">
            <span :class="{ 'retry-hit': row.retryCount > 0 }">{{ row.retryCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="150">
          <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 3" type="warning" size="small" plain
              :loading="retryingId === row.id" @click="handleRetry(row)"
            >重试</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="pageNum" layout="prev, pager, next" :total="total"
          :page-size="pageSize" @current-change="fetchTasks" />
      </div>

      <p class="tip">失败任务可手动重试：重试后任务重置为「待处理」并重新投递，走完 异步管线 后变为「成功」。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  listAiTasks, retryAiTask, getTaskStatsOverview,
  type AiTaskVO, type TaskStatsOverview,
} from '@/api/operation'
import { formatDateTime } from '@/utils/date'

const taskTypes = [
  { value: 'write', label: '帮写' },
  { value: 'correct', label: '纠错' },
  { value: 'correct_file', label: '文件批改' },
  { value: 'study_plan', label: '学习计划' },
  { value: 'assess', label: '出题评估' },
]

const overview = ref<TaskStatsOverview | null>(null)
const tasks = ref<AiTaskVO[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = 10
const filterStatus = ref<number | undefined>(undefined)
const filterType = ref<string | undefined>(undefined)
const loading = ref(false)
const retryingId = ref<number | null>(null)

const typeLabel = (t: string) => ({ write: '帮写/纠错', correct_file: '文件批改', study_plan: '学习计划', assess: '出题评估' }[t] || t)

function typeText(t: string) {
  return taskTypes.find((x) => x.value === t)?.label ?? t
}

function statusText(s: number) {
  return ['待处理', '处理中', '成功', '失败'][s] ?? '未知'
}

function statusTag(s: number) {
  return (['info', 'warning', 'success', 'danger'] as const)[s] ?? 'info'
}

async function fetchTasks() {
  loading.value = true
  try {
    const res = await listAiTasks({ status: filterStatus.value, type: filterType.value, pageNum: pageNum.value, pageSize })
    total.value = res.data?.total ?? 0
    tasks.value = res.data?.records ?? []
  } finally {
    loading.value = false
  }
}

async function fetchOverview() {
  const res = await getTaskStatsOverview()
  overview.value = res.data ?? null
}

function refreshAll() {
  fetchOverview()
  fetchTasks()
}

async function handleRetry(task: AiTaskVO) {
  retryingId.value = task.id
  try {
    await retryAiTask(task.id)
    ElMessage.success(`任务 ${task.id} 已重新投递`)
    // 模拟管线推进过程中轮询刷新，展示 0 → 1 → 2 状态流转
    setTimeout(fetchTasks, 1200)
    setTimeout(() => { fetchTasks(); fetchOverview() }, 4000)
  } finally {
    retryingId.value = null
  }
}

onMounted(refreshAll)
</script>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 20px; }
.stats { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; }
.stat { background: #fff; border: 1px solid #eee9dd; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
.stat .n { font-size: 20px; font-weight: 700; color: #1a1a1a; }
.stat .l { font-size: 12px; color: #999; }
.stat.ok .n { color: #6b8e6e; }
.stat.warn .n { color: #d97706; }
.stat.err .n { color: #c27b7b; }

.row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.card { background: #fff; border: 1px solid #eee9dd; border-radius: 10px; padding: 16px 20px; }
.card h3 { margin: 0 0 12px; font-size: 15px; color: #1a1a1a; }

.bar { display: flex; height: 14px; border-radius: 7px; overflow: hidden; background: #f0ece1; }
.seg.ok { background: #6b8e6e; }
.seg.warn { background: #e0a94e; }
.seg.err { background: #c27b7b; }
.legend { display: flex; gap: 16px; margin-top: 10px; font-size: 12px; color: #666; }
.legend span { display: inline-flex; align-items: center; gap: 5px; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.dot.ok { background: #6b8e6e; }
.dot.warn { background: #e0a94e; }
.dot.err { background: #c27b7b; }

.trend { display: flex; align-items: flex-end; gap: 10px; height: 120px; }
.trend-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; height: 100%; }
.trend-bar { width: 60%; max-width: 36px; background: linear-gradient(180deg, #a99bd8, #8b7dd6); border-radius: 4px 4px 2px 2px; min-height: 4px; }
.trend-date { font-size: 11px; color: #999; }

.list-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.list-head h3 { margin: 0; }
.filters { display: flex; gap: 8px; }
.retry-hit { color: #d97706; font-weight: 600; }
.pager { display: flex; justify-content: flex-end; margin-top: 12px; }
.tip { margin: 12px 0 0; font-size: 12px; color: #b0a99a; }
</style>
