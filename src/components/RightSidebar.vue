<template>
  <aside class="right-sidebar">
    <!-- 热搜榜 -->
    <div class="card hot-card">
      <h3><el-icon :size="16"><TrendCharts /></el-icon> 热搜榜</h3>
      <div class="hot-list" v-if="hotWorks.length">
        <div v-for="(w, i) in hotWorks" :key="w.id" class="hot-item" @click="$router.push(`/work/${w.id}`)">
          <span class="rank" :class="{ top: i < 3 }">{{ i + 1 }}</span>
          <span class="hot-title">{{ w.title }}</span>
          <span class="hot-count">{{ w.viewCount }} 阅</span>
        </div>
      </div>
      <p v-else class="empty">暂无数据</p>
    </div>

    <!-- AI 助手 -->
    <div class="card ai-card">
      <h3>AI 助手</h3>
      <TeacherMascot variant="coach" size="small" animate :speech="aiSpeech" />
      <div class="ai-links">
        <router-link to="/write" class="ai-link">
          <el-icon :size="14"><Edit /></el-icon> 去写作
        </router-link>
        <router-link to="/grammar" class="ai-link">
          <el-icon :size="14"><Notebook /></el-icon> 学文法
        </router-link>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listWorks } from '@/api/content'
import type { WorkSimpleVO } from '@/types'
import { TrendCharts, Edit, Notebook } from '@element-plus/icons-vue'
import TeacherMascot from './TeacherMascot.vue'

const hotWorks = ref<WorkSimpleVO[]>([])
const msgs = ['写作遇到瓶颈了吗？让我帮你看看', '多读好作品，下笔如有神', '今天也要加油写作哦', '有问题随时问我~']
const aiSpeech = ref(msgs[Math.floor(Math.random() * msgs.length)])

onMounted(async () => {
  try {
    const res = await listWorks({ feedType: 'NEWEST', pageNum: 1, pageSize: 6 })
    hotWorks.value = (res.data?.records || []).sort((a, b) => b.viewCount - a.viewCount)
  } catch {}
})
</script>

<style scoped>
.right-sidebar { width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: 16px; }
.card { background: rgba(255,255,255,0.06); border-radius: 12px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 16px; border: 1px solid rgba(255,255,255,0.12); }
.card h3 { font-size: 15px; font-weight: 600; color: #e0e0e0; margin: 0 0 12px; display: flex; align-items: center; gap: 6px; }

.hot-list { display: flex; flex-direction: column; gap: 2px; }
.hot-item { display: flex; align-items: center; gap: 8px; padding: 7px 8px; border-radius: 6px; cursor: pointer; }
.hot-item:hover { background: rgba(255,255,255,0.06); }
.rank { width: 20px; text-align: center; font-size: 13px; font-weight: 600; color: #777; }
.rank.top { color: #f87171; }
.hot-title { flex: 1; font-size: 13px; color: #ccc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hot-count { font-size: 11px; color: #666; white-space: nowrap; }
.empty { font-size: 13px; color: #555; text-align: center; padding: 12px 0; }

.ai-card { text-align: center; }
.ai-links { display: flex; gap: 8px; margin-top: 12px; }
.ai-link { flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 8px; border-radius: 8px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); background: rgba(255,255,255,0.05); color: #999; text-decoration: none; font-size: 13px; }
.ai-link:hover { background: rgba(167,139,250,0.1); color: #a78bfa; }

@media (max-width: 768px) {
  .right-sidebar { width: 100%; }
}
</style>
