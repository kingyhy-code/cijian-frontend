<template>
  <div class="page">
    <h2 class="page-title">发布作品</h2>
    <p class="page-sub">确认标题、类型与正文后发布。发布后作品将出现在创作广场，所有用户可见。</p>

    <div class="card">
      <div class="field">
        <label>标题</label>
        <el-input v-model="form.title" placeholder="给你的作品起一个标题" maxlength="60" show-word-limit size="large" />
      </div>

      <div class="field">
        <label>类型</label>
        <el-select v-model="form.type" style="width: 220px">
          <el-option label="随笔" value="随笔" />
          <el-option label="原创" value="原创" />
          <el-option label="习作" value="习作" />
        </el-select>
      </div>

      <div class="field">
        <label>正文</label>
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="14"
          resize="vertical"
          placeholder="在这里继续修改你的正文……"
        />
      </div>

      <div class="field">
        <label>AI 参与</label>
        <el-checkbox v-model="form.aiAssisted">
          这篇作品有 AI 参与创作（发布后广场会显示「AI 辅助生成」角标）
        </el-checkbox>
      </div>

      <div class="footer">
        <span class="count">{{ charCount }} 字</span>
        <div class="actions">
          <el-button @click="$router.back()">返回编辑器</el-button>
          <el-button type="primary" :loading="publishing" @click="submit">发布作品</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { publishWork } from '@/api/content'
import { useEditorStore } from '@/stores/editor'
import { ElMessage } from 'element-plus'

const router = useRouter()
const editorStore = useEditorStore()
const publishing = ref(false)
const form = reactive({ title: '', type: '随笔', content: '', aiAssisted: false })

const charCount = computed(() => form.content.replace(/\s/g, '').length)

async function submit() {
  if (!form.title.trim()) return ElMessage.warning('请填写标题')
  if (!form.content.trim()) return ElMessage.warning('正文不能为空')
  publishing.value = true
  try {
    const res = await publishWork({
      title: form.title.trim(),
      content: form.content,
      type: form.type,
      aiAssisted: form.aiAssisted,
    })
    const id = res.data
    ElMessage.success('发布成功')
    editorStore.clearDraft()
    if (id) router.replace(`/work/${id}`)
    else router.replace('/square')
  } catch (e: any) {
    ElMessage.error(e?.message || '发布失败')
  } finally {
    publishing.value = false
  }
}

onMounted(() => {
  const d = editorStore.draft
  if (d.title) form.title = d.title
  if (d.content) form.content = d.content
  // 从问字送过来的 AI 稿：默认标注来源，用户仍可取消
  form.aiAssisted = !!d.aiAssisted
})
</script>

<style scoped>
.page { max-width: var(--content-max); }
.page-sub { margin-bottom: 24px; }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 28px;
  box-shadow: var(--shadow-sm);
}
.field { margin-bottom: 20px; }
.field label { display: block; font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: 8px; }
.footer { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.count { font-size: var(--fs-sm); color: var(--text-disabled); font-variant-numeric: tabular-nums; }
.actions { display: flex; gap: 10px; }
</style>
