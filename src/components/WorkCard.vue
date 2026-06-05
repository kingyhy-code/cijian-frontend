<template>
  <div class="card" @click="$router.push(`/work/${work.id}`)">
    <div class="card-body">
      <div class="card-top">
        <span v-if="work.isInspiration" class="tag insp">灵感</span>
        <span v-if="work.isMasterpiece" class="tag mp">名家</span>
        <span v-if="work.isMasterpiece && work.country" class="tag country">{{ work.country }}</span>
      </div>
      <h3>{{ work.title }}</h3>
      <p class="summary" v-if="work.summary">{{ work.summary }}</p>
      <div class="meta">
        <span class="author" v-if="work.isMasterpiece && work.originalAuthor" @click.stop>
          {{ work.originalAuthor }}
        </span>
        <span class="author" v-else @click.stop="$router.push(`/profile/${work.author.id}`)">
          <el-avatar :size="18" :src="work.author.avatarUrl">{{ work.author.nickname?.charAt(0) }}</el-avatar>
          {{ work.author.nickname }}
        </span>
        <span class="stats">
          <span><el-icon :size="14"><View /></el-icon> {{ work.viewCount }}</span>
          <span><el-icon :size="14"><Star /></el-icon> {{ work.likeCount }}</span>
          <span><el-icon :size="14"><ChatDotRound /></el-icon> {{ work.commentCount }}</span>
        </span>
      </div>
    </div>
    <div class="card-cover" v-if="work.coverUrl">
      <img :src="work.coverUrl" :alt="work.title" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { WorkSimpleVO } from '@/types'
import { View, Star, ChatDotRound } from '@element-plus/icons-vue'
defineProps<{ work: WorkSimpleVO }>()
</script>

<style scoped>
.card {
  display: flex; align-items: flex-start; gap: 14px;
  background: #f7f7f7; padding: 16px 0;
  cursor: pointer; transition: background 0.15s;
  border-bottom: 1px solid #e8e8e8;
}
.card:hover { background: rgba(0,0,0,0.01); }

.card-top { display: flex; gap: 6px; margin-bottom: 6px; }
.tag { font-size: 11px; padding: 2px 8px; font-weight: 500; border-radius: 3px; }
.tag.insp { color: #d97706; background: rgba(217,119,6,0.06); }
.tag.mp { color: #6b8e6e; background: rgba(107,142,110,0.06); }
.tag.country { color: #67c23a; background: rgba(103,194,58,0.06); }

.card-body { flex: 1; min-width: 0; }
.card-body h3 { font-size: 18px; font-weight: 600; color: #2c2c2c; margin: 0 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.summary { font-size: 14px; color: #999; margin: 0 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: #aaa; }
.author { display: flex; align-items: center; gap: 5px; color: #666; }
.author:hover { color: #2c2c2c; }
.stats { display: flex; gap: 16px; align-items: center; }
.stats span { display: flex; align-items: center; gap: 3px; }

.card-cover { flex-shrink: 0; width: 96px; height: 64px; border-radius: 6px; overflow: hidden; border: 1px solid #e8e8e8; }
.card-cover img { width: 100%; height: 100%; object-fit: cover; }

@media (max-width: 768px) {
  .card { padding: 14px 16px; gap: 12px; }
  .card-body h3 { font-size: 15px; }
  .summary { font-size: 13px; }
  .meta { flex-direction: column; align-items: flex-start; gap: 6px; font-size: 12px; }
  .card-cover { width: 72px; height: 52px; }
}
</style>
