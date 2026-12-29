<template>
  <div class="home-page">
    <!-- ═══════════ 已登录：个人动线（继续阅读 / 当前阶段 / 今日一练） ═══════════ -->
    <template v-if="userStore.isLoggedIn">
      <section class="greet">
        <div class="greet-body">
          <h1>{{ greeting }}，{{ userStore.userInfo?.nickname || '同好' }}</h1>
          <p class="greet-sub">{{ statusLine }}</p>
        </div>
        <router-link to="/write" class="cta-primary">
          <el-icon :size="16"><Edit /></el-icon>
          <span>写点什么</span>
        </router-link>
      </section>

      <!-- 三张动线卡：接着上次的地方继续，不用自己找入口 -->
      <section class="flow">
        <!-- ① 继续阅读 -->
        <router-link v-if="lastRead" :to="`/library/${lastRead.id}`" class="flow-card">
          <div class="flow-head">
            <span class="flow-label">继续阅读</span>
            <span class="flow-go">接着读 →</span>
          </div>
          <div class="read-body">
            <div class="read-cover" :style="{ background: coverTone(lastRead.title) }">
              {{ lastRead.title.charAt(0) }}
            </div>
            <div class="read-meta">
              <h3>{{ lastRead.title }}</h3>
              <p>{{ lastRead.author || '佚名' }}</p>
              <div class="bar"><i :style="{ width: Math.max(4, lastRead.percent) + '%' }" /></div>
              <span class="bar-text">已读 {{ lastRead.percent }}%</span>
            </div>
          </div>
        </router-link>
        <router-link v-else to="/library" class="flow-card">
          <div class="flow-head">
            <span class="flow-label">开始阅读</span>
            <span class="flow-go">去书库 →</span>
          </div>
          <p class="flow-empty">书库里躺着 {{ bookCount }} 篇名篇，挑一篇开始，进度会自动记住。</p>
        </router-link>

        <!-- ② 当前学习阶段 -->
        <router-link to="/study" class="flow-card">
          <div class="flow-head">
            <span class="flow-label">当前学习阶段</span>
            <span class="flow-go">去学习 →</span>
          </div>
          <template v-if="currentStage">
            <h3 class="stage-name">{{ currentStage.name }}</h3>
            <p class="stage-sub">{{ currentStage.content }}</p>
            <div class="bar"><i :style="{ width: progressPercent + '%' }" /></div>
            <span class="bar-text">{{ plan?.completedItems }}/{{ plan?.totalItems }} 阶段已通过</span>
          </template>
          <template v-else>
            <p class="flow-empty">还没有学习计划。告诉教练你的目标，会拆成一段段可练的阶段。</p>
          </template>
        </router-link>

        <!-- ③ 今日一练 -->
        <router-link to="/study" class="flow-card">
          <div class="flow-head">
            <span class="flow-label">今日一练</span>
            <span class="flow-go">{{ dailyDone ? '看批改 →' : '去作答 →' }}</span>
          </div>
          <template v-if="daily.today">
            <div class="daily-top">
              <el-tag size="small" effect="dark" round>{{ daily.today.knowledgePoint }}</el-tag>
              <span v-if="dailyDone" class="daily-score">{{ daily.today.aiScore }} 分</span>
              <span v-else class="daily-pending">待作答</span>
            </div>
            <p class="daily-q">{{ daily.today.question }}</p>
          </template>
          <p v-else class="flow-empty">今天还没有练习题。进学习中心领一道，保持手感。</p>
          <span class="streak">已连续 {{ daily.streakDays }} 天</span>
        </router-link>
      </section>

      <!-- 快捷入口 -->
      <section class="entries">
        <router-link v-for="e in entries" :key="e.to" :to="e.to" class="entry">
          <span class="entry-char">{{ e.char }}</span>
          <span class="entry-body">
            <strong>{{ e.title }}</strong>
            <em>{{ e.desc }}</em>
          </span>
        </router-link>
      </section>

      <!-- 最新作品 -->
      <section class="feed" v-if="works.length">
        <div class="feed-head">
          <h2>广场最新</h2>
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
    </template>

    <!-- ═══════════ 未登录：品牌首页 ═══════════ -->
    <template v-else>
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

      <section class="feed" v-if="works.length">
        <div class="feed-head">
          <h2>广场最新</h2>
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
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { Edit } from '@element-plus/icons-vue'
import { listWorks } from '@/api/content'
import { getBookList } from '@/api/book'
import { getStudyPlan, getDailyPractice, type StudyPlan, type DailyPractice } from '@/api/study'
import { useUserStore } from '@/stores/user'
import type { WorkSimpleVO } from '@/types'

/** 最近阅读记录（BookReader 在离开/切篇时写入本地） */
interface LastRead {
  id: number
  title: string
  author: string
  percent: number
  at: number
}

const userStore = useUserStore()
const works = ref<WorkSimpleVO[]>([])
const plan = ref<StudyPlan | null>(null)
const daily = ref<DailyPractice>({ today: null, streakDays: 0 })
const lastRead = ref<LastRead | null>(null)
const bookCount = ref(0)

const entries = [
  { char: '赏', title: '书库', desc: '名家短篇，分类浏览与检索', to: '/library' },
  { char: '创', title: '写作', desc: '沉浸编辑器，AI 纠错与润色', to: '/write' },
  { char: '学', title: '问字', desc: 'AI 教练对话，文档批改诊断', to: '/wenzi' },
  { char: '交', title: '广场', desc: '看看大家最近写了什么', to: '/square' },
]

/** 首字封面配色：与书库页同款确定性映射，保证同一本书处处同色 */
const TONES = ['#5b7a6b', '#7a6a58', '#6b6f8a', '#8a6b63', '#5f777e', '#7d7a5a', '#6d6279']
function coverTone(title: string): string {
  let h = 0
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0
  return TONES[h % TONES.length]
}

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const currentStage = computed(() => {
  const p = plan.value
  if (!p || !p.currentItemId) return null
  // items 可能因后端版本差异缺失，缺失时按「没有当前阶段」处理，不能让首页崩掉
  return (p.items ?? []).find((i) => i.id === p.currentItemId) ?? null
})
const progressPercent = computed(() => {
  const p = plan.value
  return p && p.totalItems ? Math.round((p.completedItems / p.totalItems) * 100) : 0
})
const dailyDone = computed(() => !!daily.value.today?.userAnswer)

const statusLine = computed(() => {
  const bits: string[] = []
  if (daily.value.streakDays > 0) bits.push(`连续打卡 ${daily.value.streakDays} 天`)
  if (currentStage.value) bits.push(`正在练「${currentStage.value.name}」`)
  if (dailyDone.value) bits.push('今日练习已完成')
  if (lastRead.value) bits.push(`上次读到《${lastRead.value.title}》`)
  return bits.length ? bits.join(' · ') : '今天想写点什么？'
})

function readLastRead() {
  try {
    const raw = localStorage.getItem('reader-last')
    lastRead.value = raw ? (JSON.parse(raw) as LastRead) : null
  } catch {
    lastRead.value = null
  }
}

async function loadFeed() {
  // 作品列表接口需要登录；匿名访问会 401，被全局拦截器踢回登录页（首页就再也回不来）
  if (!userStore.isLoggedIn || works.value.length) return
  try {
    const res = await listWorks({ pageNum: 1, pageSize: 3 })
    works.value = res.data?.records ?? []
  } catch { /* 首页推荐失败不阻断首屏 */ }
}

async function loadStudy() {
  if (!userStore.isLoggedIn) return
  const [pl, d] = await Promise.allSettled([getStudyPlan(), getDailyPractice()])
  plan.value = pl.status === 'fulfilled' ? (pl.value.data ?? null) : null
  daily.value = d.status === 'fulfilled' ? (d.value.data ?? { today: null, streakDays: 0 }) : { today: null, streakDays: 0 }
}

async function loadBookCount() {
  // 同上：书库接口要登录，匿名时不能打
  if (!userStore.isLoggedIn || bookCount.value) return
  try {
    const r = await getBookList({ page: 1, size: 1 })
    bookCount.value = r.data?.total ?? 0
  } catch { /* 数量拿不到就不显示 */ }
}

async function loadAll() {
  readLastRead()
  loadBookCount()
  loadFeed()
  loadStudy()
}

onMounted(loadAll)
// keep-alive：从阅读/学习页返回首页时刷新动线状态（进度、打卡、上次阅读）
onActivated(() => { readLastRead(); loadStudy() })
</script>

<style scoped>
.home-page {
  max-width: 960px;
  margin: 0 auto;
  padding: 44px 24px 72px;
}

/* ═══════ 问候语 ═══════ */
.greet {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}
.greet-body { min-width: 0; }
.greet h1 {
  margin: 0 0 6px;
  font-family: var(--font-serif);
  font-size: var(--fs-2xl);
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.04em;
}
.greet-sub {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ═══════ 动线卡 ═══════ */
.flow {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.flow-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 18px 20px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.flow-card:hover { border-color: var(--accent); box-shadow: var(--shadow-md); transform: translateY(-2px); }

.flow-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.flow-label { font-size: var(--fs-xs); color: var(--accent); letter-spacing: 0.12em; }
.flow-go { font-size: var(--fs-xs); color: var(--text-disabled); transition: color 0.15s; }
.flow-card:hover .flow-go { color: var(--accent); }

.flow-empty { margin: 0; font-size: var(--fs-sm); line-height: 1.75; color: var(--text-secondary); }

.read-body { display: flex; gap: 14px; min-width: 0; }
.read-cover {
  flex-shrink: 0;
  width: 56px; height: 76px;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-xs);
  color: #fdfbf7;
  font-family: var(--font-serif);
  font-size: 26px;
  box-shadow: var(--shadow-sm);
}
.read-meta { min-width: 0; flex: 1; }
.read-meta h3 {
  margin: 0 0 4px;
  font-family: var(--font-serif);
  font-size: var(--fs-base);
  color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.read-meta p { margin: 0 0 12px; font-size: var(--fs-xs); color: var(--text-secondary); }

.bar { height: 4px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.3s; }
.bar-text { display: block; margin-top: 6px; font-size: var(--fs-xs); color: var(--text-disabled); }

.stage-name {
  margin: 0 0 6px;
  font-size: var(--fs-base);
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.stage-sub {
  margin: 0 0 14px;
  font-size: var(--fs-xs);
  line-height: 1.7;
  color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.daily-top { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.daily-score { font-size: var(--fs-sm); font-weight: 600; color: var(--accent); }
.daily-pending { font-size: var(--fs-xs); color: var(--accent-amber); }
.daily-q {
  margin: 0 0 10px;
  font-size: var(--fs-sm);
  line-height: 1.7;
  color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.streak { margin-top: auto; font-size: var(--fs-xs); color: var(--text-disabled); }

/* ═══════ 快捷入口 ═══════ */
.entries {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-top: 20px;
}
.entry {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 14px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.entry:hover { border-color: var(--accent); box-shadow: var(--shadow-sm); transform: translateY(-2px); }
.entry-char {
  flex-shrink: 0;
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 600;
}
.entry-body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.entry-body strong { font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.entry-body em {
  font-style: normal;
  font-size: var(--fs-xs);
  color: var(--text-disabled);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.entry-arrow { margin-left: auto; color: var(--text-disabled); font-size: var(--fs-sm); transition: transform 0.15s, color 0.15s; }
.entry:hover .entry-arrow { color: var(--accent); transform: translateX(3px); }

/* ═══════ 主视觉（未登录） ═══════ */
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
  gap: 6px;
  height: 42px;
  padding: 0 30px;
  border-radius: var(--radius-full);
  font-size: var(--fs-base);
  font-weight: 500;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.cta-primary { background: var(--accent); color: var(--text-inverse); border: 1px solid var(--accent); }
.cta-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.cta-secondary { background: transparent; color: var(--text-primary); border: 1px solid var(--border-strong); }
.cta-secondary:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }

/* 未登录时主视觉与入口之间留白 */
.hero + .entries { margin-top: 52px; }

/* ═══════ 最新作品 ═══════ */
.feed { margin-top: 48px; }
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
  .flow { grid-template-columns: 1fr; }
  .entries { grid-template-columns: repeat(2, 1fr); }
  .feed-list { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .home-page { padding: 32px 16px 56px; }
  .greet { flex-wrap: wrap; }
  .greet h1 { font-size: var(--fs-xl); }
  .greet .cta-primary { height: 38px; padding: 0 22px; }
  .hero-title { font-size: 44px; }
  .hero-desc { font-size: var(--fs-base); margin-bottom: 28px; }
  .characters { gap: 8px; margin-bottom: 32px; }
  .characters img { height: 92px; }
  .entries { grid-template-columns: 1fr; margin-top: 16px; }
  .hero + .entries { margin-top: 40px; }
  .hero-cta { flex-direction: column; align-items: center; }
  .hero-cta .cta-primary, .hero-cta .cta-secondary { width: 220px; }
}
</style>
