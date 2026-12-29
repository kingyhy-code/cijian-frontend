<template>
  <div class="page">
    <div class="search-area">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索作品标题、内容、作者..."
          size="large"
          clearable
          @keyup.enter="search"
          @clear="search"
        >
          <template #prefix><el-icon :size="18"><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" size="large" @click="search" :loading="loading" :icon="Search">搜索</el-button>
      </div>
      <div class="search-filters">
        <div class="tag-filter-wrap" @click="tagInputRef?.focus()">
          <el-tag v-if="tagFilter" closable size="small" @close="tagFilter = ''; search()">{{ tagFilter }}</el-tag>
          <input ref="tagInputRef" v-model="tagInput" class="tag-filter-input" placeholder="按标签筛选..." @keyup.enter="tagFilter = tagInput; tagInput = ''; showTagDrop = false; search()" @input="onTagInput" @focus="onTagInput" @blur="onTagBlur" />
          <div v-if="showTagDrop && tagSuggest.length" class="tag-filter-drop">
            <div v-for="s in tagSuggest" :key="s" class="tag-filter-item" @mousedown.prevent="tagFilter = s; tagInput = ''; showTagDrop = false; search()">{{ s }}</div>
          </div>
        </div>
        <el-select v-model="sortBy" placeholder="排序" size="small" @change="search" style="width:120px">
          <el-option label="最新发布" value="NEWEST" />
          <el-option label="最热" value="HOT" />
        </el-select>
      </div>
    </div>

    <div class="results" v-loading="loading">
      <p class="count" v-if="searched && total > 0">找到 {{ total }} 篇作品</p>

      <div v-if="works.length" class="grid">
        <div v-for="w in works" :key="w.id" class="result-card" @click="$router.push(`/work/${w.id}`)">
          <div class="card-top">
            <span v-if="w.isInspiration" class="tag insp">灵感</span>
            <span v-if="w.isMasterpiece" class="tag mp">名家</span>
            <h3 v-html="highlight(w.title)" />
          </div>
          <p class="card-summary" v-if="w.summary" v-html="highlight(w.summary)" />
          <p class="card-snippet" v-else-if="w.content" v-html="highlight(truncate(w.content, 120))" />
          <div class="card-meta">
            <span class="author" @click.stop="$router.push(`/profile/${w.authorId}`)">
              <el-avatar :size="20" icon="UserFilled" /> {{ w.authorName }}
            </span>
            <span class="nums">
              <span><el-icon :size="14"><View /></el-icon> {{ w.viewCount }}</span>
              <span><el-icon :size="14"><Star /></el-icon> {{ w.likeCount }}</span>
              <span><el-icon :size="14"><ChatDotRound /></el-icon> {{ w.commentCount }}</span>
            </span>
          </div>
        </div>
      </div>

      <el-empty v-if="searched && !loading && !works.length" description="未找到相关内容" />

      <div class="pager" v-if="total > pageSize">
        <el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="search" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { searchWorks, type WorkDocument } from '@/api/search'
import { listTags } from '@/api/content'
import { Search, View, Star, ChatDotRound } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

const keyword = ref('')
const sortBy = ref('NEWEST')
const works = ref<WorkDocument[]>([])
const loading = ref(false)
const searched = ref(false)
const pageNum = ref(1)
const pageSize = ref(12)
const total = ref(0)
const tagFilter = ref('')
const tagInput = ref('')
const tagInputRef = ref<HTMLInputElement>()
const tagSuggest = ref<string[]>([])
const showTagDrop = ref(false)

onMounted(() => {
  const q = route.query.q as string
  if (q) { keyword.value = q; search() }
})

async function search() {
  loading.value = true; searched.value = true
  try {
    const res = await searchWorks({
      keyword: keyword.value || undefined,
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      sortBy: sortBy.value,
      tag: tagFilter.value || undefined,
    })
    works.value = res.data?.records || []
    total.value = res.data?.total || 0
    router.replace({ query: keyword.value ? { q: keyword.value } : {} })
  } catch {} finally { loading.value = false }
}

function highlight(text: string) {
  if (!text || !keyword.value) return text
  const re = new RegExp(`(${keyword.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(re, '<em>$1</em>')
}

async function onTagInput() {
  const v = tagInput.value.trim()
  if (v.length >= 1) {
    try { const r = await listTags(v); tagSuggest.value = (r as any).data || [] } catch {}
    showTagDrop.value = tagSuggest.value.length > 0
  } else { showTagDrop.value = false }
}

function onTagBlur() {
  setTimeout(() => (showTagDrop.value = false), 200)
}

function truncate(text: string, len: number) {
  return text.length > len ? text.slice(0, len) + '…' : text
}
</script>

<style scoped>
.page { max-width: 880px; margin: 0 auto; }
.search-area { margin-bottom: 28px; }
.search-bar { display: flex; gap: 10px; }
.search-filters { margin-top: 10px; }

.count { font-size: 13px; color: #777; margin-bottom: 16px; }
.grid { display: flex; flex-direction: column; gap: 12px; }
.result-card {
  background: rgba(255,255,255,0.06);
  border-radius: 12px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  padding: 20px 24px;
  border: 1px solid rgba(255,255,255,0.12);
  cursor: pointer;
  transition: all .15s;
}
.result-card:hover { border-color: rgba(255,255,255,0.12); background: rgba(255,255,255,0.05); transform: translateY(-1px); }
.card-top { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.tag { font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
.tag.insp { background: rgba(167,139,250,0.15); color: #a78bfa; }
.tag.mp { background: rgba(248,113,113,0.15); color: #f87171; }
.card-top h3 { font-size: 17px; font-weight: 600; color: #e0e0e0; margin: 0; flex: 1; }
.card-top h3 :deep(em), .card-summary :deep(em), .card-snippet :deep(em) {
  font-style: normal; color: #f87171; background: rgba(248,113,113,0.1); padding: 0 2px; border-radius: 2px;
}
.card-summary, .card-snippet { font-size: 13px; color: #888; margin: 0 0 12px; line-height: 1.6; }
.card-meta { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: #666; }
.author { display: flex; align-items: center; gap: 4px; }
.author:hover { color: #a78bfa; }
.nums { display: flex; gap: 10px; align-items: center; }
.nums span { display: flex; align-items: center; gap: 2px; }
.pager { display: flex; justify-content: center; margin-top: 32px; }

@media (max-width: 768px) {
  .page { padding: 0 8px; }
  .search-bar { flex-direction: column; }
  .search-bar :deep(.el-input__wrapper) { border-radius: 8px; }
  .result-card { padding: 14px 16px; }
  .card-top h3 { font-size: 15px; }
  .card-meta { flex-direction: column; align-items: flex-start; gap: 4px; }
}
.tag-filter-wrap { position: relative; display: flex; align-items: center; gap: 4px; padding: 2px 8px; border: 1px solid #dcdfe6; border-radius: 6px; min-width: 140px; height: 32px; cursor: text; background: #fff; }
.tag-filter-wrap:focus-within { border-color: #409eff; }
.tag-filter-input { border: none; outline: none; font-size: 13px; flex: 1; min-width: 60px; background: transparent; }
.tag-filter-drop { position: absolute; top: 100%; left: 0; right: 0; max-height: 150px; overflow-y: auto; background: #fff; border: 1px solid #dcdfe6; border-top: none; border-radius: 0 0 6px 6px; z-index: 10; }
.tag-filter-item { padding: 4px 10px; font-size: 12px; cursor: pointer; }
.tag-filter-item:hover { background: #f0f2f5; }
</style>
