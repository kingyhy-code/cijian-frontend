import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname)

  return {
    plugins: [
      vue(),
      // Element Plus 按需引入：模板里的 el-* 组件与 ElMessage 等 API 自动导入，
      // 避免全量注册把整个组件库塞进主包（原来主包 1.2MB）
      AutoImport({ resolvers: [ElementPlusResolver()] }),
      Components({ resolvers: [ElementPlusResolver()] }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          // 只把框架层单独成块（业务改动不影响其缓存）；
          // 注意别把 element-plus 写进 manualChunks——那会强制整包入场，使按需引入失效
          manualChunks: {
            vue: ['vue', 'vue-router', 'pinia'],
          },
        },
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
