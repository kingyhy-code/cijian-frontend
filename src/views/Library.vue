<template>
  <div class="library-page">
    <div class="library-head">
      <h2>名家短篇书库</h2>
      <p class="library-sub">赏名篇 · 学技法 —— 分类浏览与关键词检索</p>
    </div>

    <div class="library-toolbar">
      <el-select v-model="category" placeholder="全部分类" clearable style="width: 160px" @change="load(1)">
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-input
        v-model="keyword"
        placeholder="检索书名 / 作者 / 简介 / 正文，回车搜索"
        style="flex: 1"
        clearable
        @keyup.enter="load(1)"
      >
        <template #append>
          <el-button @click="load(1)">搜索</el-button>
        </template>
      </el-input>
    </div>

    <div class="book-list" v-loading="loading">
      <div v-for="b in books" :key="b.id" class="book-card" @click="$router.push(`/library/${b.id}`)">
        <!-- 生成式封面：书名首字 + 分类配色，无需图片资源 -->
        <div class="book-cover" :style="{ background: coverColor(b.category) }">
          <span class="cover-char">{{ (b.title || '篇').charAt(0) }}</span>
          <span class="cover-title">{{ b.title }}</span>
          <span class="cover-author">{{ b.author }}</span>
        </div>
        <div class="book-info">
          <div class="book-title-row">
            <span class="book-title">{{ b.title }}</span>
            <span class="book-cat">{{ b.category }}</span>
          </div>
          <div class="book-author">{{ b.author }}</div>
          <div class="book-summary">{{ b.summary || '（暂无简介）' }}</div>
          <el-button size="small" type="primary" plain class="read-btn">阅读全文 →</el-button>
        </div>
      </div>
      <div v-if="!loading && !books.length" class="empty-hint">
        {{ keyword ? '没有找到相关书籍，换个关键词试试' : '书库暂无书籍' }}
      </div>
    </div>

    <div class="library-pager">
      <el-pagination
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
const size = 10
const total = ref(0)
const loading = ref(false)

/** 分类 → 封面配色（确定性映射，同一分类恒定同色，视觉成体系） */
const COVER_COLORS = ['#5b8c85', '#8c5b6f', '#6f7d5b', '#5b6d8c', '#8c735b', '#7b5b8c', '#5b8c7d']
function coverColor(category?: string): string {
  const idx = (category || '默认').split('').reduce((s, c) => s + c.charCodeAt(0), 0) % COVER_COLORS.length
  return `linear-gradient(135deg, ${COVER_COLORS[idx]}, ${COVER_COLORS[(idx + 3) % COVER_COLORS.length]})`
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
.library-page { max-width: 880px; margin: 0 auto; padding: 24px 20px 40px; }
.library-head h2 { margin: 0 0 6px; font-size: 24px; }
.library-sub { margin: 0 0 18px; color: var(--text-secondary, #999); font-size: 14px; }
.library-toolbar { display: flex; gap: 12px; margin-bottom: 18px; }
.book-list { display: flex; flex-direction: column; gap: 12px; min-height: 120px; }
.book-card {
  display: flex; align-items: stretch; gap: 16px;
  padding: 14px 18px 14px 14px; border: 1px solid var(--border-color, #eee); border-radius: 10px;
  cursor: pointer; transition: box-shadow .2s;
}
.book-card:hover { box-shadow: 0 4px 14px rgba(0,0,0,.08); }

/* 生成式封面（电子书书脊风格） */
.book-cover {
  flex-shrink: 0; width: 84px; height: 112px; border-radius: 6px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  color: #fff; box-shadow: 2px 3px 8px rgba(0,0,0,.18); position: relative; overflow: hidden;
}
.book-cover::after {
  content: ''; position: absolute; left: 6px; top: 6px; bottom: 6px; width: 2px;
  background: rgba(255,255,255,.35); border-radius: 1px; /* 书脊线 */
}
.cover-char { font-size: 34px; font-weight: 700; line-height: 1.1; text-shadow: 0 2px 6px rgba(0,0,0,.25); }
.cover-title { font-size: 11px; margin-top: 6px; max-width: 68px; text-align: center; opacity: .95; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cover-author { font-size: 10px; opacity: .75; margin-top: 2px; }

.book-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 5px; }
.book-title-row { display: flex; align-items: center; gap: 10px; }
.book-title { font-size: 17px; font-weight: 600; }
.book-cat { font-size: 12px; color: var(--el-color-primary); background: var(--el-color-primary-light-9, #ecf5ff); padding: 2px 8px; border-radius: 10px; }
.book-author { color: var(--text-secondary, #888); font-size: 13px; }
.book-summary {
  color: var(--text-secondary, #666); font-size: 13px;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.read-btn { align-self: flex-start; margin-top: 2px; }
.empty-hint { text-align: center; color: var(--text-secondary, #999); padding: 40px 0; }
.library-pager { display: flex; justify-content: center; margin-top: 20px; }
</style>
