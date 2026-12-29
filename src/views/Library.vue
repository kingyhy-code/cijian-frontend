<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">名家短篇书库</h2>
        <p class="page-sub">赏名篇 · 学技法 —— 分类浏览与关键词检索</p>
      </div>
      <span class="total-hint" v-if="total">共 {{ total }} 篇</span>
    </div>

    <div class="toolbar">
      <el-select v-model="category" placeholder="全部分类" clearable class="cat-select" @change="load(1)">
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-input
        v-model="keyword"
        placeholder="检索书名 / 作者 / 简介 / 正文，回车搜索"
        clearable
        @keyup.enter="load(1)"
      >
        <template #append>
          <el-button @click="load(1)">搜索</el-button>
        </template>
      </el-input>
    </div>

    <!-- 骨架屏：首屏加载用占位卡代替空白遮罩，减少跳动感 -->
    <div v-if="loading && !books.length" class="book-grid">
      <div v-for="n in 8" :key="n" class="book-card sk-card">
        <div class="sk-cover" />
        <div class="book-info">
          <div class="sk-line w50" />
          <div class="sk-line w30" />
          <div class="sk-line" />
          <div class="sk-line w80" />
        </div>
      </div>
    </div>

    <div v-else class="book-grid" v-loading="loading">
      <div
        v-for="b in books" :key="b.id" class="book-card"
        role="button" tabindex="0"
        @click="$router.push(`/library/${b.id}`)"
        @keydown.enter="$router.push(`/library/${b.id}`)"
      >
        <!-- 生成式封面：书名首字 + 分类配色，无需图片资源 -->
        <div class="book-cover" :style="{ background: coverColor(b.category, b.title) }">
          <span class="cover-char">{{ (b.title || '篇').charAt(0) }}</span>
          <span class="cover-title">{{ b.title }}</span>
          <span class="cover-author">{{ b.author }}</span>
        </div>
        <div class="book-info">
          <div class="book-title-row">
            <span class="book-title">{{ b.title }}</span>
          </div>
          <div class="book-author">
            {{ b.author }}
            <span class="tag" v-if="b.category">{{ b.category }}</span>
          </div>
          <div class="book-summary">{{ b.summary || '（暂无简介）' }}</div>
          <span class="read-link">阅读全文 →</span>
        </div>
      </div>
      <div v-if="!loading && !books.length" class="empty-hint">
        {{ keyword ? '没有找到相关书籍，换个关键词试试' : '书库暂无书籍' }}
      </div>
    </div>

    <div class="pager">
      <el-pagination
        v-if="total > size"
        background
        layout="prev, pager, next"
        :total="total"
        :page-size="size"
        :current-page="page"
        @current-change="(p: number) => load(p)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getBookList, getBookCategories, type BookItem } from '@/api/book'

const route = useRoute()
const books = ref<BookItem[]>([])
const categories = ref<string[]>([])
const category = ref('')
const keyword = ref('')
const page = ref(1)
const size = 12
const total = ref(0)
const loading = ref(false)

/** 封面配色：按「分类 + 书名」确定性映射到 7 色传统色板，同一本书恒定同色，同分类不同书错开 */
const COVER_COLORS = ['#4f7a5b', '#7d6a55', '#566d8c', '#8a6f8f', '#a57c52', '#4d8080', '#9c5f58']
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.round(((n >> 16) & 255) * k)
  const g = Math.round(((n >> 8) & 255) * k)
  const b = Math.round((n & 255) * k)
  return `rgb(${r}, ${g}, ${b})`
}
function coverColor(category?: string, title?: string): string {
  const key = `${category || '默认'}${title || ''}`
  const idx = key.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % COVER_COLORS.length
  const base = COVER_COLORS[idx]
  return `linear-gradient(155deg, ${base} 0%, ${shade(base, 0.78)} 100%)`
}

async function load(p = 1) {
  loading.value = true
  page.value = p
  try {
    const r = await getBookList({ page: p, size, category: category.value || undefined, keyword: keyword.value.trim() || undefined })
    books.value = r.data.records
    total.value = r.data.total
  } catch {
    books.value = []
  } finally {
    loading.value = false
  }
}

watch(() => route.query.keyword, (v) => {
  const kw = typeof v === 'string' ? v : ''
  if (kw !== keyword.value) { keyword.value = kw; load(1) }
})

onMounted(async () => {
  if (typeof route.query.keyword === 'string') keyword.value = route.query.keyword
  load()
  try {
    const r = await getBookCategories()
    categories.value = r.data || []
  } catch {}
})
</script>

<style scoped>
.page { max-width: 1040px; }
.total-hint { font-size: var(--fs-sm); color: var(--text-disabled); }

.toolbar { display: flex; gap: 12px; margin-bottom: 24px; }
.cat-select { width: 160px; flex-shrink: 0; }

.book-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 20px;
  min-height: 160px;
}
.book-card {
  display: flex;
  flex-direction: column;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s, transform 0.2s;
}
.book-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); transform: translateY(-3px); }
.book-card:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

/* 生成式封面（电子书封面风格） */
.book-cover {
  position: relative;
  aspect-ratio: 16 / 10;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 4px;
  color: #fffdf9; overflow: hidden;
}
.book-cover::before {
  content: ''; position: absolute; left: 12px; top: 12px; bottom: 12px; width: 2px;
  background: rgba(255, 253, 249, 0.35); border-radius: 1px; /* 书脊线 */
}
.cover-char {
  font-family: var(--font-serif);
  font-size: 44px; font-weight: 600; line-height: 1.1;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
}
.cover-title {
  max-width: 80%; font-size: var(--fs-xs); text-align: center; opacity: 0.95;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.cover-author { font-size: 11px; opacity: 0.75; }

.book-info { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px 16px; flex: 1; }
.book-title-row { display: flex; align-items: center; gap: 8px; }
.book-title {
  font-family: var(--font-serif);
  font-size: var(--fs-md); font-weight: 600; color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.book-author { display: flex; align-items: center; gap: 8px; font-size: var(--fs-sm); color: var(--text-secondary); }
.book-summary {
  flex: 1;
  /* 不再截断行数：简介要能完整展示（卡片高度由同一行最高者对齐） */
  font-size: var(--fs-sm); line-height: 1.7; color: var(--text-secondary);
  word-break: break-word;
}
.read-link { font-size: var(--fs-xs); color: var(--accent); }
.book-card:hover .read-link { color: var(--accent-hover); }

/* 骨架屏 */
.sk-card { cursor: default; }
.sk-card:hover { border-color: var(--border-color); box-shadow: var(--shadow-sm); transform: none; }
.sk-cover { aspect-ratio: 16 / 10; background: var(--bg-subtle); }
.sk-line {
  height: 12px; border-radius: var(--radius-xs);
  background: linear-gradient(90deg, var(--bg-subtle) 25%, #e9e4d8 37%, var(--bg-subtle) 63%);
  background-size: 400% 100%;
  animation: sk-shimmer 1.4s ease infinite;
}
.sk-line.w50 { width: 50%; }
.sk-line.w30 { width: 30%; }
.sk-line.w80 { width: 80%; }
.sk-card .book-info { gap: 10px; }
@keyframes sk-shimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

.pager { display: flex; justify-content: center; margin-top: 28px; }

@media (max-width: 768px) {
  .toolbar { flex-direction: column; }
  .cat-select { width: 100%; }
  .book-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
}
</style>
