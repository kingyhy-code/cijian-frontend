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
      // 显式绑定所有网卡：Vite 默认只监听 localhost，本机 Node 会落成 IPv6 的 ::1，
      // 此时用 127.0.0.1 或局域网 IP 访问会拿到空响应（ERR_EMPTY_RESPONSE）。
      // host: true 同时覆盖 IPv4 / IPv6 / 局域网，手机同网段也能访问。
      host: true,
      port: 5173,
      // 不强制端口：若 5173 已被占用（如编辑器自带的端口转发），自动顺延到下一个可用端口，
      // 而不是直接启动失败
      strictPort: false,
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
