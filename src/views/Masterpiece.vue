<template>
  <div class="page">
    <div class="header">
    </div>

    <!-- 分类标签 -->
    <div class="filter-section">
      <!-- 国别 -->
      <div class="filter-row">
        <span class="filter-label">国别</span>
        <div class="filter-chips">
          <span class="chip" :class="{ active: !country }" @click="country = ''; fetch()">全部</span>
          <span v-for="c in allCountries" :key="c" class="chip" :class="{ active: country === c }"
            @click="country = c; fetch()">{{ c }}</span>
        </div>
      </div>
      <!-- 题材 -->
      <div class="filter-row">
        <span class="filter-label">题材</span>
        <div class="filter-chips">
          <span class="chip" :class="{ active: !tag }" @click="tag = ''; fetch()">全部</span>
          <span v-for="t in allTags" :key="t.id" class="chip" :class="{ active: tag === t.name }"
            @click="tag = t.name; fetch()">{{ t.name }}</span>
        </div>
      </div>
    </div>

    <!-- 排序 -->
    <div class="sort-bar">
      <span :class="{ active: sortBy === 'NEWEST' }" @click="sortBy = 'NEWEST'; fetch()">最新</span>
      <span :class="{ active: sortBy === 'HOTTEST' }" @click="sortBy = 'HOTTEST'; fetch()">最热</span>
    </div>

    <!-- 作品列表 -->
    <div class="list">
      <div class="lib-card" v-for="w in works" :key="w.id" @click="$router.push(`/work/${w.id}`)">
        <div class="lib-cover">
          <img v-if="w.coverUrl" :src="w.coverUrl" :alt="w.title" />
          <div v-else class="lib-cover-placeholder">{{ w.title?.charAt(0) }}</div>
        </div>
        <div class="lib-body">
          <h3>{{ w.title }}</h3>
          <p class="lib-author" v-if="w.originalAuthor">{{ w.originalAuthor }}</p>
          <p class="lib-summary" v-if="w.summary">{{ w.summary }}</p>
          <p class="lib-summary placeholder" v-else>暂无简介</p>
          <div class="lib-meta">
            <span><el-icon :size="14"><View /></el-icon> {{ w.viewCount }}</span>
            <span><el-icon :size="14"><Star /></el-icon> {{ w.likeCount }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="loading-hint" v-if="loading && !works.length">加载中...</div>
    <el-empty v-if="!loading && !works.length" description="暂无作品" />
    <div class="pager" v-if="total > pageSize">
      <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="fetch" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getMasterpieceFeed } from '@/api/content'
import { getMasterpieceCountries, listTags, type TagVO } from '@/api/operation'
import type { WorkSimpleVO } from '@/types'
import { View, Star } from '@element-plus/icons-vue'

const works = ref<WorkSimpleVO[]>([]); const loading = ref(false)
const pageNum = ref(1); const pageSize = ref(12); const total = ref(0)
const sortBy = ref('NEWEST'); const country = ref(''); const tag = ref('')
const PRESET_COUNTRIES = ['中国', '日本', '法国', '俄国', '英美', '拉美', '德语区', '其他']
const allCountries = ref<string[]>([...PRESET_COUNTRIES])
const allTags = ref<TagVO[]>([])

onMounted(() => { fetch(); loadMeta() })
async function loadMeta() {
  try {
    const [countriesRes, tagsRes] = await Promise.all([getMasterpieceCountries(), listTags()])
    const db = countriesRes.data || []
    allCountries.value = [...new Set([...PRESET_COUNTRIES, ...db])].sort()
    allTags.value = tagsRes.data?.records || []
  } catch {}
}
async function fetch() {
  loading.value = true
  try {
    const res = await getMasterpieceFeed({
      pageNum: pageNum.value, pageSize: pageSize.value, sortBy: sortBy.value,
      country: country.value || undefined, tagName: tag.value || undefined,
    })
    works.value = res.data?.records || []; total.value = res.data?.total || 0
  } finally { loading.value = false }
}
</script>

<style scoped>
.page { max-width: 900px; margin: 0 auto; padding: 20px 24px; }

.header { margin-bottom: 16px; }

/* 分类 */
.filter-section { margin-bottom: 16px; }
.filter-row { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 10px; }
.filter-label { font-size: 13px; color: var(--text-disabled); padding-top: 4px; width: 40px; flex-shrink: 0; }
.filter-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip {
  padding: 4px 14px; border-radius: 20px; font-size: 13px; cursor: pointer;
  color: var(--text-secondary); background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1); transition: all 0.15s;
}
.chip:hover { border-color: rgba(91,164,230,0.5); color: var(--text-primary); }
.chip.active { background: rgba(91,164,230,0.08); border-color: #5ba4e6; color: #5ba4e6; font-weight: 600; }

/* 排序 */
.sort-bar { display: flex; gap: 4px; margin-bottom: 24px; }
.sort-bar span {
  padding: 8px 32px; border-radius: 2px; font-size: 15px;
  color: var(--text-secondary); cursor: pointer; transition: all 0.1s;
  border-bottom: 2px solid transparent;
}
.sort-bar span:hover { color: var(--text-primary); }
.sort-bar span.active { color: var(--text-primary); font-weight: 600; border-bottom-color: var(--text-primary); }

/* 作品卡片 - 三列网格 */
.list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; min-height: 200px; }
.lib-card {
  display: flex; height: 140px;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); cursor: pointer; overflow: hidden;
  transition: border-color 0.15s, transform 0.1s;
}
.lib-card:hover { border-color: var(--accent-amber); transform: translateY(-2px); }
.lib-cover { width: 100px; height: 140px; flex-shrink: 0; background: rgba(255,255,255,0.04); display: flex; align-items: center; justify-content: center; }
.lib-cover img { width: 100%; height: 100%; object-fit: contain; padding: 6px; }
.lib-cover-placeholder { font-size: 28px; color: var(--text-disabled); font-weight: 600; }

.lib-body { flex: 1; min-width: 0; padding: 12px 14px; display: flex; flex-direction: column; overflow: hidden; }
.lib-body h3 { font-size: 15px; font-weight: 600; color: var(--text-primary); margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lib-author { font-size: 12px; color: #E6A23C; margin: 0 0 4px; }
.lib-summary { font-size: 12px; color: var(--text-secondary); margin: 0; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.lib-summary.placeholder { color: var(--text-disabled); font-style: italic; opacity: 0.5; }
.lib-meta { display: flex; align-items: center; font-size: 11px; color: var(--text-disabled); margin-top: auto; gap: 8px; }
.lib-meta span { display: flex; align-items: center; gap: 2px; }

@media (max-width: 1000px) { .list { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px) { .list { grid-template-columns: 1fr; } }

.loading-hint { grid-column: 1 / -1; text-align: center; padding: 40px 0; color: var(--text-disabled); font-size: 14px; }
.pager { display: flex; justify-content: center; margin-top: 40px; }
</style>
