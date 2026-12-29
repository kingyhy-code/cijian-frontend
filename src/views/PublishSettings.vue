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
const form = reactive({ title: '', type: '随笔', content: '' })

const charCount = computed(() => form.content.replace(/\s/g, '').length)

async function submit() {
  if (!form.title.trim()) return ElMessage.warning('请填写标题')
  if (!form.content.trim()) return ElMessage.warning('正文不能为空')
  publishing.value = true
  try {
    const res = await publishWork({ title: form.title.trim(), content: form.content, type: form.type })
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
})
</script>

<style scoped>
.page { max-width: 820px; margin: 0 auto; padding: 40px 24px 64px; }
.page-title { font-size: 24px; font-weight: 700; color: var(--text-primary, #1a1a1a); margin: 0 0 6px; }
.page-sub { font-size: 13px; color: #999; margin: 0 0 24px; }

.card {
  background: var(--bg-card, #fff);
  border: 1px solid var(--border-color, #e8e8e8);
  border-radius: 12px;
  padding: 28px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.field { margin-bottom: 20px; }
.field label { display: block; font-size: 13px; color: #666; margin-bottom: 8px; }
.footer { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.count { font-size: 13px; color: #aaa; }
.actions { display: flex; gap: 10px; }
</style>
