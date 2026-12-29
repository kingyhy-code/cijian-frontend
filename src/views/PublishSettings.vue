<template>
  <div class="publish-page">
    <div class="publish-header">
      <h2>{{ isEdit ? '编辑发布设置' : '发布设置' }}</h2>
      <div class="header-actions">
        <span class="icon-btn" title="返回编辑" @click="handleBack"><el-icon :size="18"><Back /></el-icon></span>
        <span class="icon-btn primary" :class="{ loading: publishing }" title="发布" @click="!publishing && handlePublish()"><el-icon :size="18"><Loading v-if="publishing" class="is-loading" /><Check v-else /></el-icon></span>
      </div>
    </div>

    <div class="publish-layout">
      <!-- 左侧：预览 -->
      <div class="preview-card">
        <h3>作品预览</h3>
        <div class="preview-title">{{ form.title }}</div>
        <div class="preview-content">{{ previewExcerpt }}</div>
        <div class="preview-meta">
          <span v-if="form.summary">{{ form.summary }}</span>
          <el-tag v-for="t in form.tagNames" :key="t" size="small" class="me-1">{{ t }}</el-tag>
        </div>
      </div>

      <!-- 右侧：设置表单 -->
      <div class="settings-card">
        <el-form :model="form" label-position="top">
          <el-form-item label="摘要">
            <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="简短介绍（可选）" />
          </el-form-item>

          <el-form-item label="封面图">
            <el-upload class="cover-upload" :auto-upload="true" :show-file-list="false" :http-request="handleUpload" accept="image/*">
              <img v-if="form.coverUrl" :src="form.coverUrl" class="cover-preview" />
              <el-button v-else size="small"><el-icon :size="14"><Plus /></el-icon> 上传封面</el-button>
            </el-upload>
            <el-input v-if="form.coverUrl" v-model="form.coverUrl" placeholder="或直接输入URL" size="small" style="margin-top: 8px" />
          </el-form-item>

          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="话题">
                <template v-if="!showNewTopicInput">
                  <el-select v-model="form.topicId" placeholder="选择话题（可选）" clearable filterable class="topic-select">
                    <el-option v-for="t in topics" :key="t.id" :label="`${t.name}（${t.workCount}篇）`" :value="t.id" />
                  </el-select>
                  <el-button text size="small" type="primary" @click="showNewTopicInput = true" style="margin-top:4px">+ 创建新话题</el-button>
                </template>
                <div v-else class="new-topic-form">
                  <el-input v-model="newTopicName" placeholder="话题名称" size="small" maxlength="30" />
                  <el-input v-model="newTopicDesc" placeholder="写作要求或简要说明（可选）" size="small" type="textarea" :rows="2" maxlength="150" show-word-limit />
                  <div class="new-topic-actions">
                    <el-button size="small" type="primary" :loading="creatingTopic" :disabled="!newTopicName.trim()" @click="handleCreateTopic">创建</el-button>
                    <el-button size="small" @click="showNewTopicInput = false">取消</el-button>
                  </div>
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item>
                <el-checkbox v-model="form.isInspiration" :true-value="1" :false-value="0">
                  公开为灵感
                </el-checkbox>
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="标签">
            <div class="tag-input-wrap" @click="tagInputRef?.focus()">
              <el-tag v-for="t in form.tagNames" :key="t" closable size="small" @close="form.tagNames = form.tagNames.filter(x => x !== t)">{{ t }}</el-tag>
              <input ref="tagInputRef" v-model="tagInput" class="tag-input" placeholder="输入标签，回车添加" @keyup.enter="addTag()" @input="onTagInput" @focus="onTagInput" @blur="onTagBlur" />
              <div v-if="showTagDropdown && tagSuggestions.length" class="tag-dropdown">
                <div v-for="s in tagSuggestions" :key="s" class="tag-dropdown-item" @mousedown.prevent="addTag(s)">{{ s }}</div>
              </div>
            </div>
          </el-form-item>

          <el-form-item v-if="!isEdit" label="灵感来源">
            <template v-if="form.inspirationFrom && editorStore.draft.inspirationFromTitle">
              <div class="insp-source">
                <span class="insp-source-label">基于</span>
                <router-link :to="`/work/${form.inspirationFrom}`" class="insp-source-link">{{ editorStore.draft.inspirationFromTitle }}</router-link>
                <el-button size="small" text @click="form.inspirationFrom = null; editorStore.draft.inspirationFromTitle = ''">移除</el-button>
              </div>
            </template>
            <el-input v-else v-model.number="form.inspirationFrom" type="number" placeholder="输入给你灵感的作品ID（可选）" />
            <span class="form-hint">引用后你的作品会展示在源作品的"衍生作品"列表中</span>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { publishWork, updateWork, listTopics, createTopic, getWorkById, listTags, type TopicVO } from '@/api/content'
import { uploadImage } from '@/api/operation'
import { useEditorStore } from '@/stores/editor'
import { ElMessage } from 'element-plus'
import { Back, Check, Loading, Plus } from '@element-plus/icons-vue'
import type { UploadRequestOptions } from 'element-plus'

const route = useRoute()
const router = useRouter()
const editorStore = useEditorStore()
const isEdit = !!route.params.id
const workId = Number(route.params.id) || 0
const publishing = ref(false)
const tagInput = ref('')
const tagInputRef = ref<HTMLInputElement>()
const tagSuggestions = ref<string[]>([])
const showTagDropdown = ref(false)
const topics = ref<TopicVO[]>([])
const showNewTopicInput = ref(false); const newTopicName = ref(''); const newTopicDesc = ref(''); const creatingTopic = ref(false)

async function handleCreateTopic() {
  const name = newTopicName.value.trim(); if (!name) return
  creatingTopic.value = true
  try {
    const r = await createTopic(name, newTopicDesc.value.trim() || undefined)
    const t = r.data; topics.value.unshift(t); form.topicId = t.id
    showNewTopicInput.value = false; newTopicName.value = ''; newTopicDesc.value = ''
  } catch { ElMessage.error('创建失败') } finally { creatingTopic.value = false }
}

const form = reactive({
  title: '',
  content: '',
  summary: '',
  coverUrl: '',
  topicId: null as number | null,
  tagNames: [] as string[],
  isInspiration: 0,
  inspirationFrom: null as number | null,
})

const previewExcerpt = computed(() => {
  const c = form.content || ''
  return c.length > 200 ? c.slice(0, 200) + '…' : c
})

onMounted(async () => {
  try { const r = await listTopics(); topics.value = r.data || [] } catch {}
  const d = editorStore.draft
  if (isEdit && d.title) {
    Object.assign(form, d)
  } else if (!d.title && !d.content) {
    ElMessage.warning('请先创作内容')
    router.replace({ name: 'WorkEditor' })
    return
  } else {
    Object.assign(form, d)
  }
})

function addTag(s?: string) {
  const v = (s || tagInput.value).trim()
  if (v && !form.tagNames.includes(v)) form.tagNames.push(v)
  tagInput.value = ''
  tagSuggestions.value = []
  showTagDropdown.value = false
}
async function onTagInput() {
  const v = tagInput.value.trim()
  if (v.length >= 1) {
    try { const r = await listTags(v); tagSuggestions.value = (r as any).data?.filter((t: string) => !form.tagNames.includes(t)) || [] } catch { tagSuggestions.value = [] }
    showTagDropdown.value = tagSuggestions.value.length > 0
  } else {
    tagSuggestions.value = []
    showTagDropdown.value = false
  }
}

function onTagBlur() {
  setTimeout(() => (showTagDropdown.value = false), 200)
}

function handleBack() {
  router.back()
}

async function handleUpload(options: UploadRequestOptions) {
  try {
    const res = await uploadImage(options.file as File)
    if (res.code === 200) { form.coverUrl = res.data.url; ElMessage.success('已上传') }
    else ElMessage.error(res.message || '上传失败')
  } catch { ElMessage.error('上传失败') }
}

async function handlePublish() {
  if (!form.title.trim() || !form.content.trim()) {
    return ElMessage.warning('标题和正文不能为空')
  }
  publishing.value = true
  try {
    const payload = {
      title: form.title,
      content: form.content,
      summary: form.summary,
      coverUrl: form.coverUrl,
      topicId: form.topicId,
      tagNames: form.tagNames,
      isInspiration: form.isInspiration,
      inspirationFrom: form.inspirationFrom,
      contentType: 1,
    }
    if (isEdit) {
      await updateWork(workId, payload)
      ElMessage.success('保存成功')
    } else {
      const res = await publishWork(payload)
      ElMessage.success('发布成功')
      editorStore.clearDraft()
      router.push(`/work/${res.data}`)
      return
    }
  } catch {} finally {
    publishing.value = false
  }
  if (isEdit) {
    editorStore.clearDraft()
    router.push(`/work/${workId}`)
  }
}
</script>

<style scoped>
.publish-page { }
.publish-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.publish-header h2 { font-size: 22px; color: #e0e0e0; margin: 0; }
.icon-btn {
  display: flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; border-radius: 8px;
  background: rgba(255,255,255,0.08); color: #ccc; cursor: pointer;
  transition: all 0.2s;
}
.icon-btn:hover { background: rgba(255,255,255,0.15); color: #fff; }
.icon-btn.primary { background: #a78bfa; color: #fff; }
.icon-btn.primary:hover { background: #8b6fe0; }
.icon-btn.loading { pointer-events: none; opacity: 0.7; }
.is-loading { animation: spin 1s linear infinite; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.header-actions { display: flex; gap: 8px; }
.publish-layout { display: flex; gap: 24px; align-items: flex-start; }
.preview-card {
  width: 360px; flex-shrink: 0;
  background: rgba(255,255,255,0.06); border-radius: 12px;
  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  padding: 24px; border: 1px solid rgba(255,255,255,0.12);
  position: sticky; top: 24px;
}
.preview-card h3 { font-size: 14px; color: #888; margin: 0 0 16px; }
.preview-title { font-size: 20px; font-weight: 600; margin-bottom: 12px; color: #e0e0e0; }
.preview-content { font-size: 14px; color: #aaa; line-height: 1.8; margin-bottom: 16px; }
.preview-meta { font-size: 13px; color: #888; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.me-1 { margin-right: 4px; }
.settings-card {
  flex: 1; background: rgba(255,255,255,0.06); border-radius: 12px;
  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  padding: 24px; border: 1px solid rgba(255,255,255,0.12);
}

@media (max-width: 768px) {
  .publish-layout { flex-direction: column; }
  .preview-card { width: 100%; position: static; }
  .settings-card { padding: 16px; }
  .publish-header h2 { font-size: 18px; }
}
.cover-upload { display: inline-block; }
.cover-preview { width: 160px; height: 100px; object-fit: cover; border-radius: 6px; border: 1px solid rgba(255,255,255,0.12); cursor: pointer; }
.form-hint { font-size: 12px; color: #888; display: block; margin-top: 4px; }
.topic-select { width: 100%; }
.new-topic-form { display: flex; flex-direction: column; gap: 8px; }
.new-topic-actions { display: flex; gap: 8px; }
.insp-source { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: #f5f7fa; border-radius: 6px; font-size: 14px; }
.insp-source-label { color: #888; }
.insp-source-link { color: #409eff; text-decoration: none; font-weight: 500; }
.insp-source-link:hover { text-decoration: underline; }
.tag-input-wrap { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 8px; border: 1px solid #dcdfe6; border-radius: 6px; min-height: 36px; align-items: center; cursor: text; }
.tag-input-wrap:focus-within { border-color: #409eff; }
.tag-input { flex: 1; min-width: 80px; border: none; outline: none; font-size: 14px; padding: 4px 0; background: transparent; }
.tag-dropdown { position: absolute; top: 100%; left: 0; right: 0; max-height: 160px; overflow-y: auto; background: #fff; border: 1px solid #dcdfe6; border-top: none; border-radius: 0 0 6px 6px; z-index: 10; }
.tag-dropdown-item { padding: 6px 10px; font-size: 13px; cursor: pointer; }
.tag-dropdown-item:hover { background: #f0f2f5; }
</style>
