import { createApp } from 'vue'
import 'element-plus/dist/index.css'
import { ElLoading } from 'element-plus'

import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './assets/main.css'

const app = createApp(App)

// Element Plus 组件由 unplugin-vue-components 按需自动引入（见 vite.config.ts），
// 这里只补插件级能力：v-loading 是指令不是组件，必须显式注册才可用。
app.use(ElLoading)
app.use(createPinia())
app.use(router)

app.mount('#app')
