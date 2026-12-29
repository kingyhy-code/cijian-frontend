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
        // 旧微服务（8081~8087）已下线，全部指向新单体后端：
        // 未迁移的路径返回 404（模块就绪后自动恢复），不再出现 ECONNREFUSED
        '/user': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        '/work': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        '/like': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/comment': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/collection': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/annotation': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/follow': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/notification': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/message': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/profile': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        // 统一兜底：所有 /api/** 均转发后端单体（含 /api/book、/api/post、/api/study、/api/draft、/api/admin）
        '/api': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/auth': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/user': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/search': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/masterpiece': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/upload': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/uploads': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/operation': {
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/ai': {
          // AI 能力已并入后端单体（保留 /api/ai 前缀），与 /api/agent 同源，无需 rewrite
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
        '/api/agent': {
          // Agent 流式对话（SSE）：token 走 Authorization 头
          target: env.VITE_API_SERVICE,
          changeOrigin: true,
        },
      },
    },
  }
})
