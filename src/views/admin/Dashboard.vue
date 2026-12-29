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
.dash { display: flex; flex-direction: column; gap: 18px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.stat {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  padding: 18px 20px; display: flex; flex-direction: column; gap: 6px;
}
.stat .n { font-size: 26px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.stat .l { font-size: var(--fs-sm); color: var(--text-secondary); }
.stat.ok .n { color: var(--accent); }
.stat.warn .n { color: var(--accent-amber); }
.stat.err .n { color: var(--accent-rouge); }

.row { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 18px 20px;
}
.card h3 { margin: 0 0 14px; font-size: var(--fs-base); font-family: var(--font-serif); }

.bar { display: flex; height: 10px; border-radius: var(--radius-full); overflow: hidden; background: var(--bg-subtle); }
.seg { min-width: 2px; }
.seg.ok { background: var(--accent); }
.seg.err { background: var(--accent-rouge); }
.seg.warn { background: var(--accent-amber); }
.legend { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 12px; font-size: var(--fs-xs); color: var(--text-secondary); }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; }
.dot.ok { background: var(--accent); }
.dot.err { background: var(--accent-rouge); }
.dot.warn { background: var(--accent-amber); }

.trow { display: flex; justify-content: space-between; padding: 8px 0; font-size: var(--fs-sm); border-bottom: 1px dashed var(--border-color); }
.trow:last-child { border-bottom: none; }
.tname { color: var(--text-secondary); }
.tn { font-weight: 600; font-variant-numeric: tabular-nums; }

.urow { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px dashed var(--border-color); }
.urow:last-child { border-bottom: none; }
.uinfo { flex: 1; display: flex; flex-direction: column; font-size: var(--fs-sm); }
.umail { font-size: var(--fs-xs); color: var(--text-secondary); }
.utime { font-size: var(--fs-xs); color: var(--text-disabled); }
.nil { color: var(--text-disabled); font-size: var(--fs-sm); }
</style>
