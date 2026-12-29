<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">草稿箱</h2>
        <p class="page-sub">每次保存都会生成新版本，可在编辑器中查看历史版本并对比进步</p>
      </div>
    </div>
    <div v-loading="loading">
      <div class="draft-list" v-if="drafts.length">
        <div v-for="d in drafts" :key="d.title" class="draft-row" @click="openDraft(d)">
          <div class="draft-body">
            <h3>
              {{ d.title || '未命名草稿' }}
              <span class="tag amber">共 {{ d.versionCount }} 版</span>
            </h3>
            <p class="draft-summary">{{ d.preview || '（暂无内容）' }}</p>
            <span class="draft-time">最近保存于 {{ formatDate(d.updatedAt) }}</span>
          </div>
          <div class="draft-actions" @click.stop>
            <el-button size="small" type="primary" round @click="openDraft(d)">继续编辑</el-button>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && !drafts.length" description="暂无草稿">
        <el-button type="primary" @click="$router.push('/write')">去写作</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { listDraftSummaries, type DraftSummary } from '@/api/draft'
import { formatDate } from '@/utils/date'

const router = useRouter()
const drafts = ref<DraftSummary[]>([])
const loading = ref(false)

async function fetch() {
  loading.value = true
  try {
    const res = await listDraftSummaries()
    drafts.value = res.data ?? []
  } catch {
    drafts.value = []
  } finally {
    loading.value = false
  }
}

function openDraft(d: DraftSummary) {
  router.push({ path: '/write', query: { draftId: String(d.latestId) } })
}

onMounted(fetch)
</script>

<style scoped>
.page { max-width: var(--content-narrow); }

.draft-list { display: flex; flex-direction: column; gap: 12px; }
.draft-row {
  display: flex; align-items: center; gap: 16px; padding: 18px 20px;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.draft-row:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); transform: translateY(-2px); }

.draft-body { flex: 1; min-width: 0; }
.draft-body h3 {
  display: flex; align-items: center; gap: 10px;
  font-family: var(--font-serif);
  font-size: var(--fs-md); font-weight: 600; color: var(--text-primary);
  margin: 0 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.draft-summary {
  font-size: var(--fs-sm); color: var(--text-secondary); margin: 0 0 6px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.draft-time { font-size: var(--fs-xs); color: var(--text-disabled); }

.draft-actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
