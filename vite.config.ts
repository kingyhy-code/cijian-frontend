import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname)

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        // 后端为单体：所有 /api/** 统一转发（鉴权/用户/作品/书库/学习/草稿/后台/AI/Agent）
        '/api': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        // 后端静态资源（头像等上传文件）
        '/uploads': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
      },
    },
  }
})
