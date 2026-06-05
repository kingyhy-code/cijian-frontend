<template>
  <div class="reset-page">
    <div class="reset-card">
      <router-link to="/" class="logo">辞间</router-link>

      <div class="form-header">
        <h1>忘记密码</h1>
        <p>输入注册邮箱，我们将发送 6 位验证码</p>
      </div>

      <el-form v-if="!sent" ref="formRef" :model="form" :rules="rules" @submit.prevent="handleSubmit" class="form-body">
        <div class="field">
          <label>邮箱</label>
          <el-input v-model="form.email" placeholder="you@example.com" size="large" />
        </div>

        <InteractiveHoverButton
          type="submit"
          :text="loading ? '发送中...' : '发送验证码'"
          :loading="loading"
          block
          size="lg"
        />
      </el-form>

      <div v-else class="success-state">
        <el-icon :size="48" color="#5ba4e6"><SuccessFilled /></el-icon>
        <p class="success-text">验证码已发送到 {{ form.email }}，请查收邮件</p>
        <el-button type="primary" size="large" style="margin-top:16px" @click="goReset">输入验证码重置密码</el-button>
        <p class="back-link-wrap"><router-link to="/login" class="back-link">返回登录</router-link></p>
      </div>

      <p class="toggle">
        <router-link to="/login">返回登录</router-link>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { SuccessFilled } from '@element-plus/icons-vue'
import { forgotPassword } from '@/api/user'
import InteractiveHoverButton from '@/components/InteractiveHoverButton.vue'

const router = useRouter()
const loading = ref(false)
const sent = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ email: '' })

const rules: FormRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await forgotPassword({ email: form.email })
    sent.value = true
  } catch {} finally { loading.value = false }
}

function goReset() {
  router.push({ name: 'ResetPassword', query: { email: form.email } })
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

.success-state { text-align: center; padding: 24px 0; }
.success-text { font-size: 14px; color: var(--text-secondary); margin: 16px 0; line-height: 1.6; }
.back-link-wrap { margin-top: 16px; }
.back-link { color: var(--text-primary); font-weight: 500; text-decoration: none; }
.back-link:hover { text-decoration: underline; }

.toggle { text-align: center; font-size: 14px; color: var(--text-secondary); margin-top: 24px; }
.toggle a { color: var(--text-primary); font-weight: 500; text-decoration: none; }
.toggle a:hover { text-decoration: underline; }
</style>
