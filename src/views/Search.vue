<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">搜索</h2>
        <p class="page-sub" v-if="q">「{{ q }}」· 名篇 {{ books.length }} 篇 · 作品 {{ works.length }} 篇</p>
        <p class="page-sub" v-else>同时检索书库名篇与广场作品</p>
      </div>
    </div>

    <el-input
      v-model="input"
      class="search-input"
      size="large"
      placeholder="输入书名、作者、正文关键词或作品标题"
      clearable
      :prefix-icon="Search"
      @keyup.enter="submit"
    />

    <div v-if="q" class="tab-bar">
      <button class="tab" :class="{ active: tab === 'books' }" @click="tab = 'books'">名篇 {{ books.length }}</button>
      <button class="tab" :class="{ active: tab === 'works' }" @click="tab = 'works'">作品 {{ works.length }}</button>
    </div>

    <!-- 骨架屏：检索期间用占位行，避免空白 -->
    <div v-if="loading" class="result-list">
      <div v-for="n in 4" :key="n" class="result-card">
        <div class="sk-line lg sk-w40" />
        <div class="sk-line sk-gap" />
        <div class="sk-line sk-w60 sk-gap" />
      </div>
    </div>

    <template v-else-if="q">
      <div v-if="tab === 'books'" class="result-list">
        <el-empty v-if="!books.length" description="书库中没有匹配的名篇" :image-size="70" />
        <div
          v-for="b in books" :key="b.id" class="result-card" role="button" tabindex="0"
          @click="openBook(b.id)" @keydown.enter="openBook(b.id)"
        >
          <div class="result-top">
            <h3>{{ b.title }}</h3>
            <span class="tag">{{ b.category }}</span>
          </div>
          <p v-if="b.summary" class="result-desc">{{ b.summary }}</p>
          <div class="result-meta">
            <span>{{ b.author }}</span>
            <span class="dot">·</span>
            <span class="read">阅读全文 →</span>
          </div>
        </div>
      </div>

      <div v-else class="result-list">
        <el-empty v-if="!works.length" description="广场中没有匹配的作品" :image-size="70" />
        <div
          v-for="w in works" :key="w.id" class="result-card" role="button" tabindex="0"
          @click="openWork(w.id)" @keydown.enter="openWork(w.id)"
        >
          <div class="result-top">
            <h3>{{ w.title }}</h3>
            <span v-if="w.source === 'AI_GENERATED'" class="tag amber">AI 辅助</span>
          </div>
          <p class="result-desc">{{ w.summary || w.contentPreview || '（暂无摘要）' }}</p>
          <div class="result-meta">
            <span>{{ w.author.nickname }}</span>
            <span class="dot">·</span>
            <span>{{ formatDate(w.publishedAt) }}</span>
            <span class="meta-spacer" />
            <span class="stat"><el-icon><View /></el-icon> {{ w.viewCount }}</span>
            <span class="stat"><el-icon><Star /></el-icon> {{ w.likeCount }}</span>
          </div>
        </div>
      </div>
    </template>

    <p v-else class="empty-hint">输入关键词后回车开始搜索</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBookList, type BookItem } from '@/api/book'
import { listWorks } from '@/api/content'
import type { WorkSimpleVO } from '@/types'
import { formatDate } from '@/utils/date'
import { Search, View, Star } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

/** 关键词以 URL 为准（可分享、可回退）；输入框是它的镜像 */
const q = computed(() => String(route.query.q ?? '').trim())
const input = ref(q.value)
const tab = ref<'books' | 'works'>('books')
const books = ref<BookItem[]>([])
const works = ref<WorkSimpleVO[]>([])
const loading = ref(false)

async function search() {
  if (!q.value) {
    books.value = []
    works.value = []
    return
  }
  loading.value = true
  try {
    // 两个库互不影响：一边失败不拖垮另一边
    const [b, w] = await Promise.allSettled([
      getBookList({ page: 1, size: 20, keyword: q.value }),
      listWorks({ pageNum: 1, pageSize: 20, keyword: q.value }),
    ])
    books.value = b.status === 'fulfilled' ? b.value.data.records : []
    works.value = w.status === 'fulfilled' ? (w.value.data?.records ?? []) : []
    // 名篇没命中而作品命中了，直接切到作品页签，省一次点击
    if (!books.value.length && works.value.length) tab.value = 'works'
  } finally {
    loading.value = false
  }
}

function submit() {
  const v = input.value.trim()
  if (v) router.push({ name: 'Search', query: { q: v } })
}

function openBook(id: number) { router.push(`/library/${id}`) }
function openWork(id: number) { router.push(`/work/${id}`) }

watch(q, (v) => {
  input.value = v
  search()
}, { immediate: true })
</script>

<style scoped>
.page { max-width: 820px; }
.search-input { margin-bottom: 18px; }

.tab-bar { display: flex; gap: 24px; border-bottom: 1px solid var(--border-color); margin-bottom: 18px; }
.tab {
  background: none; border: none; padding: 10px 2px; font-size: var(--fs-base); color: var(--text-secondary);
  cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px;
  transition: color 0.15s, border-color 0.15s;
}
.tab:hover { color: var(--text-primary); }
.tab.active { color: var(--accent); font-weight: 600; border-bottom-color: var(--accent); }

.result-list { display: flex; flex-direction: column; gap: 12px; }
.result-card {
  padding: 16px 20px; background: var(--bg-card);
  border: 1px solid var(--border-color); border-radius: var(--radius-md);
  cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s;
}
.result-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
.result-card:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.result-top { display: flex; align-items: center; gap: 10px; }
.result-top h3 {
  margin: 0; font-family: var(--font-serif); font-size: var(--fs-lg);
  color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.result-desc {
  margin: 8px 0 10px; font-size: var(--fs-sm); line-height: 1.8; color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.result-meta {
  display: flex; align-items: center; gap: 6px;
  font-size: var(--fs-xs); color: var(--text-disabled);
}
.result-meta .dot { color: var(--border-strong); }
.result-meta .read { color: var(--accent); }
.meta-spacer { flex: 1; }
.stat { display: inline-flex; align-items: center; gap: 3px; margin-left: 10px; }
.sk-gap { margin-top: 12px; }
</style>
