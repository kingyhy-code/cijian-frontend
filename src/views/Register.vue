<template>
  <div class="register-page">
    <div class="register-card">
      <!-- Left: Animated Characters -->
      <div class="card-left">
        <AnimatedCharacters
          :is-typing="isFocused"
          :show-password="showPwd"
          :password-length="form.password.length"
        />
      </div>

      <!-- Right: Form -->
      <div class="card-right">
        <router-link to="/" class="logo">辞间</router-link>

        <div class="form-header">
          <h1>创建账号</h1>
          <p>{{ registered ? '请输入发送到邮箱的6位验证码' : '加入辞间，开启创作之旅' }}</p>
        </div>

        <el-form v-if="!registered" ref="formRef" :model="form" :rules="rules" @submit.prevent="handleRegister" class="form-body">
          <div class="field">
            <label>昵称</label>
            <el-input
              v-model="form.nickname"
              placeholder="给自己起个名字"
              size="large"
              @focus="isFocused = true"
              @blur="isFocused = false"
            />
          </div>

          <div class="field">
            <label>邮箱</label>
            <el-input
              v-model="form.email"
              placeholder="you@example.com"
              size="large"
              @focus="isFocused = true"
              @blur="isFocused = false"
            />
          </div>

          <div class="field">
            <label>密码</label>
            <div class="pwd-field">
              <el-input
                v-model="form.password"
                :type="showPwd ? 'text' : 'password'"
                placeholder="至少6位"
                size="large"
              />
              <span class="pwd-toggle" @click="showPwd = !showPwd">
                <el-icon :size="18"><View v-if="showPwd" /><Hide v-else /></el-icon>
              </span>
            </div>
          </div>

          <InteractiveHoverButton
            type="submit"
            :text="loading ? '注册中...' : '注册'"
            :loading="loading"
            block
            size="lg"
          />
        </el-form>

        <!-- 邮箱验证 -->
        <div v-if="registered" class="verify-box">
          <p class="verify-hint">验证码已发送到 <strong>{{ form.email }}</strong></p>
          <el-input v-model="verifyCode" placeholder="6位验证码" size="large" maxlength="6" class="verify-input" />
          <InteractiveHoverButton
            type="button"
            :text="verifying ? '验证中...' : '验证邮箱'"
            :loading="verifying"
            block
            size="lg"
            @click="handleVerify"
          />
        </div>

        <p class="toggle">已有账号？<router-link to="/login">立即登录</router-link></p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { View, Hide } from '@element-plus/icons-vue'
import { register as registerApi, verifyEmail } from '@/api/user'
import AnimatedCharacters from '@/components/AnimatedCharacters.vue'
import InteractiveHoverButton from '@/components/InteractiveHoverButton.vue'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const verifying = ref(false)
const registered = ref(false)
const verifyCode = ref('')
const formRef = ref<FormInstance>()
const showPwd = ref(false)
const isFocused = ref(false)
const form = reactive({ nickname: '', email: '', password: '' })

const rules: FormRules = {
  nickname: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { min: 1, max: 50, message: '1-50个字符', trigger: 'blur' },
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 32, message: '6-32位', trigger: 'blur' },
  ],
}

async function handleRegister() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await registerApi({ nickname: form.nickname, email: form.email, password: form.password })
    registered.value = true
  } catch {} finally { loading.value = false }
}

async function handleVerify() {
  if (!/^\d{6}$/.test(verifyCode.value)) {
    ElMessage.warning('请输入6位数字验证码')
    return
  }
  verifying.value = true
  try {
    await verifyEmail(verifyCode.value)
    ElMessage.success('邮箱验证成功，请登录')
    router.push('/login')
  } catch {} finally { verifying.value = false }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: #5ba4e6;
}

.register-card {
  display: flex;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  width: 860px;
  max-width: 95vw;
  height: 600px;
}

/* Left: Characters */
.card-left {
  width: 440px;
  flex-shrink: 0;
  background: linear-gradient(160deg, #b8cfe0 0%, #c8dae8 35%, #d8e4ef 70%, #e8eef5 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
}
.card-left :deep(.characters-container) {
  transform: scale(0.6);
}

/* Right: Form */
.card-right {
  flex: 1;
  min-width: 0;
  padding: 36px 40px;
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

.verify-box { display: flex; flex-direction: column; gap: 14px; }
.verify-hint { font-size: 14px; color: var(--text-secondary); text-align: center; }
.verify-input { width: 100%; }

.toggle { text-align: center; font-size: 14px; color: var(--text-secondary); margin-top: 24px; }
.toggle a { color: var(--text-primary); font-weight: 500; text-decoration: none; }
.toggle a:hover { text-decoration: underline; }

@media (max-width: 720px) {
  .card-left { display: none; }
  .card-right { padding: 32px 24px; }
}
</style>
