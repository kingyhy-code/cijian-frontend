<template>
  <div class="reset-page">
    <div class="reset-card">
      <router-link to="/" class="logo">辞间</router-link>

      <div class="form-header">
        <h1>重置密码</h1>
        <p>输入邮件中的 6 位验证码和新密码</p>
      </div>

      <el-form v-if="!done" ref="formRef" :model="form" :rules="rules" @submit.prevent="handleSubmit" class="form-body">
        <div class="field">
          <label>验证码</label>
          <el-input v-model="form.code" placeholder="6位数字验证码" size="large" maxlength="6" />
        </div>

        <div class="field">
          <label>新密码</label>
          <div class="pwd-field">
            <el-input v-model="form.newPassword" :type="showPwd ? 'text' : 'password'" placeholder="至少6位" size="large" />
            <span class="pwd-toggle" @click="showPwd = !showPwd">
              <el-icon :size="18"><View v-if="showPwd" /><Hide v-else /></el-icon>
            </span>
          </div>
        </div>

        <div class="field">
          <label>确认密码</label>
          <el-input v-model="form.confirmPassword" type="password" placeholder="再次输入新密码" size="large" />
        </div>

        <InteractiveHoverButton
          type="submit"
          :text="loading ? '重置中...' : '重置密码'"
          :loading="loading"
          block
          size="lg"
        />
      </el-form>

      <div v-else class="success-state">
        <el-icon :size="48" color="#5ba4e6"><SuccessFilled /></el-icon>
        <p class="success-text">密码重置成功，请使用新密码登录</p>
        <router-link to="/login" class="back-link">前往登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { View, Hide, SuccessFilled } from '@element-plus/icons-vue'
import { resetPassword } from '@/api/user'
import InteractiveHoverButton from '@/components/InteractiveHoverButton.vue'

const route = useRoute()
const loading = ref(false)
const done = ref(false)
const showPwd = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  code: '',
  newPassword: '',
  confirmPassword: '',
})

const validateCode = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!/^\d{6}$/.test(value)) {
    callback(new Error('请输入6位数字验证码'))
  } else {
    callback()
  }
}

const validateConfirm = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (value !== form.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules: FormRules = {
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { validator: validateCode, trigger: 'blur' },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度为6-32位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await resetPassword({ code: form.code, newPassword: form.newPassword })
    done.value = true
  } catch {} finally { loading.value = false }
}
</script>

<style scoped>
.reset-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: #5ba4e6;
}

.reset-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  padding: 48px 40px;
  width: 420px;
  max-width: 95vw;
}

.logo {
  display: block;
  text-align: center;
  font-family: 'ZCOOL XiaoWei', -apple-system, 'PingFang SC', 'Noto Sans SC', sans-serif;
  font-size: 36px;
  font-weight: 400;
  color: var(--text-primary);
  text-decoration: none;
  margin-bottom: 12px;
  line-height: 1.2;
  letter-spacing: 0.04em;
}

.form-header { text-align: center; margin-bottom: 28px; }
.form-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px; letter-spacing: -0.02em; }
.form-header p { font-size: 14px; color: var(--text-secondary); margin: 0; }

.form-body { display: flex; flex-direction: column; gap: 18px; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.field :deep(.el-input__wrapper) {
  height: 46px;
  border-radius: 8px;
  background: var(--bg-card);
  border: 1px solid #1A1A1A;
  box-shadow: none !important;
}
.field :deep(.el-input__wrapper:hover) { border-color: #555; }
.field :deep(.el-input__wrapper.is-focus) { border-color: #1A1A1A; }

.pwd-field { position: relative; }
.pwd-toggle {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  cursor: pointer; color: var(--text-disabled); z-index: 2;
}
.pwd-toggle:hover { color: var(--text-secondary); }

.success-state { text-align: center; padding: 24px 0; }
.success-text { font-size: 14px; color: var(--text-secondary); margin: 16px 0; line-height: 1.6; }
.back-link { color: var(--text-primary); font-weight: 500; text-decoration: none; font-size: 16px; }
.back-link:hover { text-decoration: underline; }
</style>
