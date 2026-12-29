<template>
  <div class="page">
    <div class="head">
      <h2>草稿箱</h2>
      <p class="sub">每次保存都会生成新版本，可在编辑器中查看历史版本并对比进步</p>
    </div>
    <div v-loading="loading">
      <div class="draft-list" v-if="drafts.length">
        <div v-for="d in drafts" :key="d.title" class="draft-row" @click="openDraft(d)">
          <div class="draft-body">
            <h3>
              {{ d.title || '未命名草稿' }}
              <span class="ver">共 {{ d.versionCount }} 版</span>
            </h3>
            <p class="draft-summary">{{ d.preview || '（暂无内容）' }}</p>
            <span class="draft-time">最近保存于 {{ formatDate(d.updatedAt) }}</span>
          </div>
          <div class="draft-actions" @click.stop>
            <el-button size="small" type="primary" @click="openDraft(d)">继续编辑</el-button>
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
.page { max-width: 720px; margin: 0 auto; padding: 48px 24px; }
.head { margin-bottom: 24px; }
.head h2 { font-size: 24px; font-weight: 700; color: #1a1a1a; margin: 0 0 6px; }
.sub { font-size: 13px; color: #999; margin: 0; }

.draft-list { display: flex; flex-direction: column; }
.draft-row {
  display: flex; align-items: center; gap: 14px; padding: 16px 0;
  border-bottom: 1px solid #e8e8e8; cursor: pointer;
  transition: background 0.15s;
}
.draft-row:hover { background: rgba(0,0,0,0.01); }

.draft-body { flex: 1; min-width: 0; }
.draft-body h3 { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; color: #2c2c2c; margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ver { font-size: 12px; font-weight: 400; color: #b07a3a; background: #fbf3e6; border-radius: 10px; padding: 1px 8px; flex-shrink: 0; }
.draft-summary { font-size: 13px; color: #999; margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.draft-time { font-size: 12px; color: #bbb; }

.draft-actions { display: flex; gap: 8px; flex-shrink: 0; }
</style>
