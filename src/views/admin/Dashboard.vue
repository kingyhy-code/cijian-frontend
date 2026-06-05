<template>
  <div class="dash">
    <div class="stats">
      <div class="stat"><span class="n">{{ stats.userCount }}</span><span class="l">用户总数</span></div>
      <div class="stat"><span class="n">{{ stats.workCount }}</span><span class="l">作品总数</span></div>
      <div class="stat warn"><span class="n">{{ stats.pendingReview }}</span><span class="l">待审核</span></div>
      <div class="stat ok"><span class="n">{{ stats.publishedWorks }}</span><span class="l">已发布</span></div>
      <div class="stat err"><span class="n">{{ stats.rejectedWorks }}</span><span class="l">已驳回</span></div>
    </div>
    <div class="row">
      <div class="card">
        <h3>审核概览</h3>
        <div class="bar"><div class="seg ok" :style="{flex:rv.published}" /><div class="seg err" :style="{flex:rv.rejected}" /><div class="seg warn" :style="{flex:rv.pending}" /></div>
        <div class="legend"><span><i class="dot ok"/>已发布{{rv.published}}</span><span><i class="dot warn"/>待审{{rv.pending}}</span><span><i class="dot err"/>驳回{{rv.rejected}}</span></div>
      </div>
      <div class="card">
        <h3>最近作品</h3>
        <div v-for="w in works" :key="w.id" class="wrow"><span class="wtitle">{{w.title}}</span><el-tag :type="['warning','success','danger'][w.status]" size="small">{{['待审','已发布','已驳回'][w.status]}}</el-tag></div>
        <p v-if="!works.length" class="nil">暂无</p>
      </div>
    </div>
    <div class="card">
      <h3>最近用户</h3>
      <div v-for="u in users" :key="u.id" class="urow"><el-avatar :size="24">{{u.nickname?.charAt(0)}}</el-avatar><div class="uinfo"><span>{{u.nickname}}</span><span class="umail">{{u.email}}</span></div><span class="utime">{{u.createTime?.slice(0,10)}}</span></div>
      <p v-if="!users.length" class="nil">暂无</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getDashboard, getAllWorks, listUsers, type OpWork, type OpUser } from '@/api/operation'

const stats = ref({ userCount:0, workCount:0, pendingReview:0, publishedWorks:0, rejectedWorks:0 })
const rv = ref({ pending:0, published:0, rejected:0 })
const works = ref<OpWork[]>([])
const users = ref<OpUser[]>([])

onMounted(async () => {
  try {
    const [d,w,u] = await Promise.all([getDashboard(), getAllWorks(undefined,1,5), listUsers(1,5)])
    stats.value = d.data; works.value = w.data?.records||[]; users.value = u.data?.records||[]
    const all = w.data?.records||[]
    rv.value = { published: all.filter(x=>x.status===1).length, rejected: all.filter(x=>x.status===2).length, pending: stats.value.pendingReview }
  } catch {}
})
</script>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 20px; }
.stats { display: grid; grid-template-columns: repeat(5,1fr); gap:16px; }
.stat {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 24px; text-align: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.stat.warn { border-color: var(--accent-amber); background: rgba(217, 119, 6, 0.04); }
.stat.ok { border-color: var(--accent-bamboo); background: rgba(107, 142, 110, 0.04); }
.stat.err { border-color: var(--accent-rouge); background: rgba(194, 123, 123, 0.04); }
.n { display:block; font-size:32px; font-weight:600; color:var(--text-primary); }
.l { display:block; font-size:13px; color:var(--text-secondary); margin-top:4px; }
.row { display:grid; grid-template-columns:1fr 1fr; gap:20px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 20px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.card h3 { font-size:15px; font-weight:600; color:var(--text-primary); margin:0 0 16px; }
.bar { display:flex; height:24px; border-radius:6px; overflow:hidden; gap:2px; background:rgba(0,0,0,0.04); }
.seg { min-width:4px; }
.seg.ok { background: var(--accent-bamboo); } .seg.warn { background: var(--accent-amber); } .seg.err { background: var(--accent-rouge); }
.legend { display:flex; gap:16px; margin-top:12px; font-size:13px; color:var(--text-secondary); }
.dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:4px; }
.dot.ok { background: var(--accent-bamboo); } .dot.warn { background: var(--accent-amber); } .dot.err { background: var(--accent-rouge); }
.wrow { display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border-color); }
.wtitle { font-size:14px; color:#ccc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; margin-right:12px; }
.urow { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.06); }
.uinfo { flex:1; } .uinfo span { display:block; font-size:14px; color:#ccc; }
.umail { font-size:12px!important; color:#777!important; } .utime { font-size:12px; color:#888; }
.nil { font-size:13px; color:#777; text-align:center; padding:16px 0; }

@media (max-width: 768px) {
  .stats { grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .stat { padding: 16px; }
  .n { font-size: 24px; }
  .row { grid-template-columns: 1fr; gap: 12px; }
}
</style>
