<template>
  <div class="page"><div class="head"><h2>{{ authorName }} 的作品</h2></div><div class="grid" v-loading="loading"><WorkCard v-for="w in works" :key="w.id" :work="w" /></div><el-empty v-if="!loading && !works.length" description="暂无作品" /><div class="pager" v-if="total > pageSize"><el-pagination v-model:current-page="pageNum" :page-size="pageSize" :total="total" layout="prev, pager, next" @current-change="fetch" /></div></div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { listWorks } from '@/api/content'
import { getUserById } from '@/api/user'
import type { WorkSimpleVO } from '@/types'
import WorkCard from '@/components/WorkCard.vue'
const route = useRoute()
const authorId = Number(route.params.id)
const authorName = ref('')
const works = ref<WorkSimpleVO[]>([])
const loading = ref(false); const pageNum = ref(1); const pageSize = ref(12); const total = ref(0)
onMounted(async () => {
  try { authorName.value = (await getUserById(authorId)).data.nickname } catch { authorName.value = '未知用户' }
  fetch()
})
async function fetch() {
  loading.value = true
  try { const res = await listWorks({ feedType: 'NEWEST', pageNum: pageNum.value, pageSize: pageSize.value }); works.value = res.data?.records?.filter(w => w.author.id === authorId) || []; total.value = works.value.length } finally { loading.value = false }
}
</script>

<style scoped>
.page { }
.head { margin-bottom: 24px; }
.head h2 { font-size: 24px; font-weight: 700; color: #1a1a1a; margin: 0; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; min-height: 200px; }
.pager { display: flex; justify-content: center; margin-top: 32px; }
</style>
