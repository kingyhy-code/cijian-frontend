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

      <el-table :data="tasks" v-loading="loading" size="small" :row-key="(r: AiTaskVO) => String(r.id)">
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
.dash { display: flex; flex-direction: column; gap: 18px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
.stat {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  padding: 16px 18px; display: flex; flex-direction: column; gap: 4px;
}
.stat .n { font-size: 24px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.stat .l { font-size: var(--fs-xs); color: var(--text-secondary); }
.stat.ok .n { color: var(--accent); }
.stat.warn .n { color: var(--accent-amber); }
.stat.err .n { color: var(--accent-rouge); }

.row { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 18px 20px;
}
.card h3 { margin: 0 0 14px; font-size: var(--fs-base); font-family: var(--font-serif); color: var(--text-primary); }

.bar { display: flex; height: 10px; border-radius: var(--radius-full); overflow: hidden; background: var(--bg-subtle); }
.seg { min-width: 2px; }
.seg.ok { background: var(--accent); }
.seg.warn { background: var(--accent-amber); }
.seg.err { background: var(--accent-rouge); }
.legend { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 12px; font-size: var(--fs-xs); color: var(--text-secondary); }
.legend span { display: inline-flex; align-items: center; gap: 5px; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.dot.ok { background: var(--accent); }
.dot.warn { background: var(--accent-amber); }
.dot.err { background: var(--accent-rouge); }

.type-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: var(--fs-sm); color: var(--text-secondary); border-bottom: 1px dashed var(--border-color); }
.type-row:last-child { border-bottom: none; }
.type-n { font-weight: 600; color: var(--text-primary); font-variant-numeric: tabular-nums; }

.list-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.list-head h3 { margin: 0; }
.filters { display: flex; gap: 8px; }
.retry-hit { color: var(--accent-amber); font-weight: 600; }
.pager { display: flex; justify-content: flex-end; margin-top: 14px; }
.tip { margin: 14px 0 0; font-size: var(--fs-xs); color: var(--text-disabled); }
.nil { color: var(--text-disabled); font-size: var(--fs-sm); }
</style>
