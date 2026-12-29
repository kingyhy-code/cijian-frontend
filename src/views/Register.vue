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
        <router-link to="/" class="back-home">← 返回首页</router-link>
        <router-link to="/" class="logo">辞间</router-link>

        <div class="form-header">
          <h1>创建账号</h1>
          <p>加入辞间，开启创作之旅</p>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" @submit.prevent="handleRegister" class="form-body">
          <div class="field">
            <label>用户名</label>
            <el-input
              v-model="form.username"
              placeholder="登录用的账号名"
              size="large"
              @focus="isFocused = true"
              @blur="isFocused = false"
            />
          </div>

          <div class="field">
            <label>昵称（可选）</label>
            <el-input
              v-model="form.nickname"
              placeholder="给自己起个名字"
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

        <p class="toggle">已有账号？<router-link :to="loginLink">立即登录</router-link></p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { View, Hide } from '@element-plus/icons-vue'
import { register as registerApi } from '@/api/user'
import AnimatedCharacters from '@/components/AnimatedCharacters.vue'
import InteractiveHoverButton from '@/components/InteractiveHoverButton.vue'

const router = useRouter()
const route = useRoute()

/** 注册后要回到的原页面（仅接受站内路径） */
const redirectTarget = computed(() => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : ''
})

/** 登录链接透传 redirect */
const loginLink = computed(() => ({
  name: 'Login',
  query: redirectTarget.value ? { redirect: redirectTarget.value } : {},
}))

const loading = ref(false)
const formRef = ref<FormInstance>()
const showPwd = ref(false)
const isFocused = ref(false)
const form = reactive({ username: '', nickname: '', password: '' })

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 32, message: '2-32个字符', trigger: 'blur' },
  ],
  nickname: [
    { min: 1, max: 50, message: '1-50个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 64, message: '长度需在 6~64 之间', trigger: 'blur' },
  ],
}

async function handleRegister() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await registerApi({ username: form.username, nickname: form.nickname || undefined, password: form.password })
    ElMessage.success('注册成功，请登录')
    router.push(loginLink.value)
  } catch {} finally { loading.value = false }
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background:
    radial-gradient(900px 500px at 12% 0%, var(--accent-soft) 0%, transparent 60%),
    radial-gradient(800px 500px at 100% 100%, var(--accent-amber-soft) 0%, transparent 55%),
    var(--bg-page);
}

.register-card {
  display: flex;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  width: 880px;
  max-width: 95vw;
  height: 600px;
}

/* Left: Characters */
.card-left {
  width: 440px;
  flex-shrink: 0;
  background: linear-gradient(160deg, #e6efe4 0%, #f1ede4 45%, #fbf3e6 100%);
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
  position: relative;
}

.back-home {
  position: absolute;
  top: 18px;
  left: 20px;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  transition: color 0.15s;
}
.back-home:hover { color: var(--accent); }

.logo {
  display: block;
  text-align: center;
  font-family: var(--font-serif);
  font-size: 34px;
  font-weight: 600;
  color: var(--text-primary);
  text-decoration: none;
  margin-bottom: 12px;
  line-height: 1.2;
  letter-spacing: 0.12em;
}

.form-header { text-align: center; margin-bottom: 28px; }
.form-header h1 {
  font-family: var(--font-serif);
  font-size: 22px; font-weight: 600; color: var(--text-primary); margin: 0 0 4px;
}
.form-header p { font-size: var(--fs-sm); color: var(--text-secondary); margin: 0; }

.form-body { display: flex; flex-direction: column; gap: 18px; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: var(--fs-sm); font-weight: 500; color: var(--text-secondary); }
.field :deep(.el-input__wrapper) {
  height: 46px;
  border-radius: var(--radius-md);
  background: var(--bg-card);
  box-shadow: 0 0 0 1px var(--border-strong) inset !important;
}
.field :deep(.el-input__wrapper:hover) { box-shadow: 0 0 0 1px var(--text-disabled) inset !important; }
.field :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px var(--accent) inset !important; }

.pwd-field { position: relative; }
.pwd-toggle {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  cursor: pointer; color: var(--text-disabled); z-index: 2;
}
.pwd-toggle:hover { color: var(--text-secondary); }

.toggle { text-align: center; font-size: var(--fs-sm); color: var(--text-secondary); margin-top: 24px; }
.toggle a { color: var(--accent); font-weight: 500; text-decoration: none; }
.toggle a:hover { text-decoration: underline; }

@media (max-width: 720px) {
  .card-left { display: none; }
  .card-right { padding: 32px 24px; }
  .register-card { height: auto; }
}
</style>
