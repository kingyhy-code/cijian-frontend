<template>
  <div class="page">
    <h2>敏感词库</h2>
    <div class="add-bar">
      <el-input v-model="word" placeholder="敏感词" size="default" style="width:160px" />
      <el-input v-model="replacement" placeholder="替换词(可选)" size="default" style="width:140px" />
      <el-select v-model="level" size="default" style="width:100px">
        <el-option label="警告" :value="1" />
        <el-option label="禁止" :value="2" />
      </el-select>
      <el-button type="primary" @click="addWord">添加</el-button>
    </div>
    <div class="list" v-loading="loading">
      <div v-for="sw in words" :key="sw.id" class="item">
        <span class="w">{{ sw.word }}</span>
        <span class="r">{{ sw.replacement || '—' }}</span>
        <el-tag :type="sw.level === 2 ? 'danger' : 'warning'" size="small">{{ sw.level === 2 ? '禁止' : '警告' }}</el-tag>
        <el-button link type="danger" :icon="Delete" @click="del(sw.id)" />
      </div>
      <el-empty v-if="!loading && !words.length" description="暂无敏感词" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listSensitiveWords, addSensitiveWord, deleteSensitiveWord, type SensitiveWord } from '@/api/operation'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete } from '@element-plus/icons-vue'

const word = ref(''); const replacement = ref(''); const level = ref(1)
const words = ref<SensitiveWord[]>([]); const loading = ref(false)

onMounted(() => fetch())
async function fetch() {
  loading.value = true
  try { words.value = (await listSensitiveWords()).data?.records || [] } finally { loading.value = false }
}
async function addWord() {
  if (!word.value.trim()) return
  await addSensitiveWord(word.value.trim(), replacement.value.trim(), level.value)
  ElMessage.success('已添加'); word.value = ''; replacement.value = ''; fetch()
}
async function del(id: number) {
  try { await ElMessageBox.confirm('确定删除该敏感词？', '提示', { type: 'warning' }) } catch { return }
  await deleteSensitiveWord(id); ElMessage.success('已删除'); fetch()
}
</script>

<style scoped>
.page h2 { font-size: 22px; font-weight: 700; color: #e0e0e0; margin: 0 0 20px; }
.add-bar { display: flex; gap: 8px; margin-bottom: 16px; }
.list { display: flex; flex-direction: column; gap: 4px; }
.item { display: flex; align-items: center; gap: 16px; background: rgba(255,255,255,0.06); border-radius: 8px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); padding: 10px 16px; border: 1px solid rgba(255,255,255,0.12); }
.w { font-weight: 600; color: #ccc; width: 120px; }
.r { color: #777; flex: 1; font-size: 13px; }
</style>
