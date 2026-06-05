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

    <div class="card">
      <h3>修改密码</h3>
      <el-form :model="pwdForm" label-position="top" class="form">
        <div class="field">
          <label>旧密码</label>
          <el-input v-model="pwdForm.oldPassword" type="password" show-password size="large" />
        </div>
        <div class="field">
          <label>新密码</label>
          <el-input v-model="pwdForm.newPassword" type="password" show-password size="large" />
        </div>
        <el-button type="primary" :loading="savingPwd" @click="savePassword">修改密码</el-button>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { updateUserInfo, changePassword } from '@/api/user'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const savingProfile = ref(false)
const savingPwd = ref(false)
const profileForm = reactive({ nickname: '', bio: '', avatarUrl: '' })
const pwdForm = reactive({ oldPassword: '', newPassword: '' })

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

async function savePassword() {
  if (!pwdForm.oldPassword || !pwdForm.newPassword) return ElMessage.warning('请填写旧密码和新密码')
  if (pwdForm.newPassword.length < 6) return ElMessage.warning('新密码至少6位')
  savingPwd.value = true
  try {
    await changePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword })
    ElMessage.success('密码已修改')
    pwdForm.oldPassword = ''; pwdForm.newPassword = ''
  } finally { savingPwd.value = false }
}
</script>

<style scoped>
.page { }
.page h2 { font-size: 24px; font-weight: 600; color: var(--text-primary); margin: 0 0 20px; }
.card {
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 24px; margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.card h3 { font-size: 16px; font-weight: 600; color: var(--text-primary); margin: 0 0 16px; }
.form { display: flex; flex-direction: column; gap: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 14px; font-weight: 500; color: var(--text-primary); }
</style>
