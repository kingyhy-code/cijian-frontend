<template>
  <div class="dash">
    <div class="stats">
      <div class="stat"><span class="n">{{ stats.userCount }}</span><span class="l">用户总数</span></div>
      <div class="stat"><span class="n">{{ stats.workCount }}</span><span class="l">社区作品</span></div>
      <div class="stat"><span class="n">{{ stats.bookCount }}</span><span class="l">书库书籍</span></div>
      <div class="stat ok"><span class="n">{{ stats.taskSuccess }}</span><span class="l">AI 任务成功</span></div>
      <div class="stat warn"><span class="n">{{ stats.taskPending }}</span><span class="l">待处理/处理中</span></div>
    </div>
    <div class="row">
      <div class="card">
        <h3>AI 任务状态分布</h3>
        <div class="bar">
          <div class="seg warn" :style="{flex: ov.statusCount?.pending || 1}" />
          <div class="seg ok" :style="{flex: ov.statusCount?.success || 1}" />
          <div class="seg err" :style="{flex: ov.statusCount?.failed || 1}" />
        </div>
        <div class="legend">
          <span><i class="dot warn"/>待处理 {{ ov.statusCount?.pending ?? 0 }}</span>
          <span><i class="dot ok"/>成功 {{ ov.statusCount?.success ?? 0 }}</span>
          <span><i class="dot err"/>失败 {{ ov.statusCount?.failed ?? 0 }}</span>
          <span>成功率 {{ ov.successRate ?? '—' }}%</span>
        </div>
      </div>
      <div class="card">
        <h3>任务类型分布</h3>
        <div v-for="(n, t) in ov.typeCount" :key="t" class="trow">
          <span class="tname">{{ typeLabel(String(t)) }}</span><span class="tn">{{ n }}</span>
        </div>
        <p v-if="!Object.keys(ov.typeCount || {}).length" class="nil">暂无任务</p>
      </div>
    </div>
    <div class="card">
      <h3>最近注册用户</h3>
      <div v-for="u in users" :key="u.id" class="urow">
        <el-avatar :size="24">{{ u.nickname?.charAt(0) }}</el-avatar>
        <div class="uinfo"><span>{{ u.nickname }}</span><span class="umail">{{ u.username }}</span></div>
        <span class="utime">{{ u.createTime?.slice(0, 10) }}</span>
      </div>
      <p v-if="!users.length" class="nil">暂无</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listUsers, getTaskStatsOverview, type TaskStatsOverview, type OpUser } from '@/api/operation'
import { listWorks } from '@/api/content'
import { getBookList } from '@/api/book'

const stats = ref({ userCount: 0, workCount: 0, bookCount: 0, taskSuccess: 0, taskPending: 0 })
const ov = ref<TaskStatsOverview>({ totalTasks: 0, statusCount: { pending: 0, processing: 0, success: 0, failed: 0 }, successRate: null, typeCount: {} })
const users = ref<OpUser[]>([])

const typeLabel = (t: string) => ({ write: '帮写/纠错', correct_file: '文件批改', study_plan: '学习计划', assess: '出题评估' }[t] || t)

onMounted(async () => {
  try {
    const [taskOv, u, p, b] = await Promise.all([
      getTaskStatsOverview(),
      listUsers(1, 5).catch(() => null),
      listWorks({ pageNum: 1, pageSize: 1 }).catch(() => null),
      getBookList({ page: 1, size: 1 }).catch(() => null),
    ])
    ov.value = taskOv.data
    stats.value.taskSuccess = taskOv.data.statusCount?.success ?? 0
    stats.value.taskPending = (taskOv.data.statusCount?.pending ?? 0) + (taskOv.data.statusCount?.processing ?? 0)
    if (u) users.value = u.data.records
    if (p) stats.value.workCount = p.data.total
    if (b) stats.value.bookCount = b.data.total
  } catch {}
})
</script>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 16px; }
.stats { display: flex; gap: 12px; flex-wrap: wrap; }
.stat { flex: 1; min-width: 130px; background: #fff; border: 1px solid var(--border-color, #eee); border-radius: 10px; padding: 18px; display: flex; flex-direction: column; gap: 6px; }
.stat .n { font-size: 26px; font-weight: 700; }
.stat .l { font-size: 13px; color: var(--text-secondary, #888); }
.stat.ok .n { color: var(--el-color-success); }
.stat.warn .n { color: var(--el-color-warning); }
.row { display: flex; gap: 16px; flex-wrap: wrap; }
.card { flex: 1; min-width: 320px; background: #fff; border: 1px solid var(--border-color, #eee); border-radius: 10px; padding: 16px 18px; }
.card h3 { margin: 0 0 12px; font-size: 15px; }
.bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; background: var(--el-fill-color, #f0f0f0); }
.seg { min-width: 2px; }
.seg.ok { background: var(--el-color-success); }
.seg.err { background: var(--el-color-danger); }
.seg.warn { background: var(--el-color-warning); }
.legend { display: flex; gap: 14px; margin-top: 10px; font-size: 12px; color: var(--text-secondary, #666); }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
.dot.ok { background: var(--el-color-success); }
.dot.err { background: var(--el-color-danger); }
.dot.warn { background: var(--el-color-warning); }
.trow { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; border-bottom: 1px dashed var(--border-color, #f0f0f0); }
.trow:last-child { border-bottom: none; }
.tname { color: var(--text-secondary, #555); }
.tn { font-weight: 600; }
.urow { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--border-color, #f0f0f0); }
.urow:last-child { border-bottom: none; }
.uinfo { flex: 1; display: flex; flex-direction: column; }
.umail { font-size: 12px; color: var(--text-secondary, #999); }
.utime { font-size: 12px; color: var(--text-secondary, #999); }
.nil { color: var(--text-secondary, #999); font-size: 13px; }
</style>
