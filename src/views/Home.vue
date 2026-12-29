<template>
  <div class="home-page">
    <!-- ═══ 主视觉 ═══ -->
    <section class="hero">
      <p class="hero-kicker">赏 · 创 · 学 · 交流</p>
      <h1 class="hero-title">辞间</h1>
      <p class="hero-desc">
        用文字记录灵感，让故事遇见读者。<br />在辞间，每一段文字都是一次灵魂的相遇。
      </p>

      <div class="characters">
        <img src="/hero-read.png" alt="赏" />
        <img src="/hero-write.png" alt="创" />
        <img src="/hero-teacher.png" alt="学" />
        <img src="/hero-chat.png" alt="交流" />
      </div>

      <div class="hero-cta">
        <router-link to="/write" class="cta-primary">开始创作</router-link>
        <router-link to="/square" class="cta-secondary">探索广场</router-link>
      </div>
    </section>

    <!-- ═══ 四个入口：赏 / 创 / 学 / 交流 ═══ -->
    <section class="entries">
      <router-link v-for="e in entries" :key="e.to" :to="e.to" class="entry">
        <span class="entry-char">{{ e.char }}</span>
        <span class="entry-body">
          <strong>{{ e.title }}</strong>
          <em>{{ e.desc }}</em>
        </span>
        <span class="entry-arrow">→</span>
      </router-link>
    </section>

    <!-- ═══ 最新作品（登录后可见，避免匿名触发鉴权跳转） ═══ -->
    <section class="feed" v-if="userStore.isLoggedIn && works.length">
      <div class="feed-head">
        <h2>最新作品</h2>
        <router-link to="/square" class="feed-more">查看全部 →</router-link>
      </div>
      <div class="feed-list">
        <router-link v-for="w in works" :key="w.id" :to="`/work/${w.id}`" class="feed-item">
          <h3>{{ w.title }}</h3>
          <p>{{ w.summary || w.contentPreview || '（暂无摘要）' }}</p>
          <div class="feed-meta">
            <span>{{ w.author.nickname }}</span>
            <span>浏览 {{ w.viewCount }}</span>
            <span>赞 {{ w.likeCount }}</span>
          </div>
        </router-link>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onActivated } from 'vue'
import { listWorks } from '@/api/content'
import { useUserStore } from '@/stores/user'
import type { WorkSimpleVO } from '@/types'

const userStore = useUserStore()
const works = ref<WorkSimpleVO[]>([])

const entries = [
  { char: '赏', title: '书库', desc: '名家短篇，分类浏览与检索', to: '/library' },
  { char: '创', title: '写作', desc: '沉浸编辑器，AI 纠错与润色', to: '/write' },
  { char: '学', title: '问字', desc: 'AI 教练对话，文档批改诊断', to: '/wenzi' },
  { char: '交', title: '广场', desc: '看看大家最近写了什么', to: '/square' },
]

async function loadFeed() {
  if (!userStore.isLoggedIn || works.value.length) return
  try {
    const res = await listWorks({ pageNum: 1, pageSize: 3 })
    works.value = res.data?.records ?? []
  } catch { /* 首页推荐失败不阻断首屏 */ }
}

onMounted(loadFeed)
// keep-alive：匿名访问后再登录回到首页时补拉一次
onActivated(loadFeed)
</script>

<style scoped>
.home-page {
  max-width: 960px;
  margin: 0 auto;
  padding: 44px 24px 72px;
}

/* ═══ 主视觉 ═══ */
.hero { text-align: center; }
.hero-kicker {
  font-size: var(--fs-sm);
  color: var(--accent);
  letter-spacing: 0.3em;
  margin: 0 0 12px;
}
.hero-title {
  font-family: var(--font-serif);
  font-size: 64px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.16em;
  margin: 0 0 16px;
  line-height: 1.2;
}
.hero-desc {
  font-size: var(--fs-md);
  line-height: 1.9;
  color: var(--text-secondary);
  margin: 0 0 32px;
}

.characters {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 36px;
}
.characters img {
  height: 136px;
  width: auto;
  object-fit: contain;
  transition: transform 0.25s ease;
}
.characters img:hover { transform: translateY(-6px); }

.hero-cta { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.cta-primary, .cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  padding: 0 30px;
  border-radius: var(--radius-full);
  font-size: var(--fs-base);
  font-weight: 500;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.cta-primary { background: var(--accent); color: var(--text-inverse); border: 1px solid var(--accent); }
.cta-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.cta-secondary { background: transparent; color: var(--text-primary); border: 1px solid var(--border-strong); }
.cta-secondary:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }

/* ═══ 入口 ═══ */
.entries {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-top: 52px;
}
.entry {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 18px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.entry:hover { border-color: var(--accent); box-shadow: var(--shadow-md); transform: translateY(-2px); }
.entry-char {
  flex-shrink: 0;
  width: 42px; height: 42px;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 22px;
  font-weight: 600;
}
.entry-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.entry-body strong { font-size: var(--fs-base); font-weight: 600; color: var(--text-primary); }
.entry-body em {
  font-style: normal;
  font-size: var(--fs-xs);
  color: var(--text-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.entry-arrow { margin-left: auto; color: var(--text-disabled); font-size: var(--fs-sm); transition: transform 0.15s, color 0.15s; }
.entry:hover .entry-arrow { color: var(--accent); transform: translateX(3px); }

/* ═══ 最新作品 ═══ */
.feed { margin-top: 56px; }
.feed-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
.feed-head h2 { font-family: var(--font-serif); font-size: var(--fs-lg); margin: 0; }
.feed-more { font-size: var(--fs-sm); color: var(--accent); }
.feed-more:hover { color: var(--accent-hover); }

.feed-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.feed-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 18px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.feed-item:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); }
.feed-item h3 {
  margin: 0 0 8px;
  font-size: var(--fs-md);
  font-weight: 600;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.feed-item p {
  margin: 0 0 12px;
  flex: 1;
  font-size: var(--fs-sm);
  line-height: 1.75;
  color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.feed-meta { display: flex; gap: 12px; font-size: var(--fs-xs); color: var(--text-disabled); }
.feed-meta span:first-child { color: var(--text-secondary); }

@media (max-width: 900px) {
  .entries { grid-template-columns: repeat(2, 1fr); }
  .feed-list { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .home-page { padding: 36px 16px 56px; }
  .hero-title { font-size: 44px; }
  .hero-desc { font-size: var(--fs-base); margin-bottom: 28px; }
  .characters { gap: 8px; margin-bottom: 32px; }
  .characters img { height: 92px; }
  .entries { grid-template-columns: 1fr; margin-top: 40px; }
  .hero-cta { flex-direction: column; align-items: center; }
  .cta-primary, .cta-secondary { width: 220px; }
}
</style>
