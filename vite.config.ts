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
        '/user': {
          target: env.VITE_USER_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        '/work': {
          target: env.VITE_CONTENT_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        '/like': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/comment': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/collection': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/annotation': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/follow': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/notification': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/message': {
          target: env.VITE_INTERACTION_SERVICE,
          changeOrigin: true,
        },
        '/profile': {
          target: env.VITE_PROFILE_SERVICE,
          changeOrigin: true,
          bypass(req) {
            if (req.headers.accept?.includes('text/html')) return '/index.html'
          },
        },
        '/api/search': {
          target: env.VITE_SEARCH_SERVICE,
          changeOrigin: true,
        },
        '/api/masterpiece': {
          target: env.VITE_OPERATION_SERVICE,
          changeOrigin: true,
        },
        '/api/upload': {
          target: env.VITE_OPERATION_SERVICE,
          changeOrigin: true,
        },
        '/uploads': {
          target: env.VITE_OPERATION_SERVICE,
          changeOrigin: true,
        },
        '/api/operation': {
          target: env.VITE_OPERATION_SERVICE,
          changeOrigin: true,
        },
        '/api/ai': {
          target: env.VITE_AI_SERVICE,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/ai/, ''),
        },
        '/api/agent': {
          target: env.VITE_AI_SERVICE,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/agent/, '/agent'),
        },
      },
    },
  }
})
