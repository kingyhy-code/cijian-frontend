<template>
  <div class="page">
    <h2>设置</h2>

    <div class="card">
      <h3>基础资料</h3>
      <el-form :model="profileForm" label-position="top" class="form">
        <div class="field">
          <label>昵称</label>
          <el-input v-model="profileForm.nickname" size="large" />
        </div>
        <div class="field">
          <label>简介</label>
          <el-input v-model="profileForm.bio" type="textarea" :rows="3" maxlength="200" show-word-limit size="large" />
        </div>
        <div class="field">
          <label>头像 URL</label>
          <el-input v-model="profileForm.avatarUrl" placeholder="图片链接" size="large" />
        </div>
        <el-button type="primary" :loading="savingProfile" @click="saveProfile">保存</el-button>
      </el-form>
    </div>

    <div class="card">
      <h3>账号</h3>
      <el-button type="danger" plain @click="handleLogout">退出登录</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { updateUserInfo } from '@/api/user'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const savingProfile = ref(false)
const profileForm = reactive({ nickname: '', bio: '', avatarUrl: '' })

onMounted(() => {
  if (userStore.userInfo) {
    profileForm.nickname = userStore.userInfo.nickname
    profileForm.bio = userStore.userInfo.bio || ''
    profileForm.avatarUrl = userStore.userInfo.avatarUrl || ''
  }
})

async function saveProfile() {
  savingProfile.value = true
  try {
    await updateUserInfo({ nickname: profileForm.nickname, bio: profileForm.bio, avatarUrl: profileForm.avatarUrl })
    ElMessage.success('资料已更新')
    await userStore.fetchUserInfo()
  } finally { savingProfile.value = false }
}

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' })
    userStore.logout()
    router.push('/')
  } catch {}
}

</script>

<style scoped>
.page { max-width: var(--content-narrow); }
.page h2 {
  font-family: var(--font-serif); font-size: var(--fs-xl); font-weight: 600;
  color: var(--text-primary); margin: 0 0 24px;
}
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 24px; margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}
.card h3 { font-family: var(--font-serif); font-size: var(--fs-md); font-weight: 600; color: var(--text-primary); margin: 0 0 18px; }
.form { display: flex; flex-direction: column; gap: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: var(--fs-sm); font-weight: 500; color: var(--text-secondary); }
.form :deep(.el-button) { align-self: flex-start; }
</style>
