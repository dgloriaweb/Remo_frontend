import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const dev_proxy_target = env.VITE_DEV_PROXY_TARGET ?? 'http://127.0.0.1:8000'

  return {
    plugins: [vue()],
    server: {
      host: true,
      port: 5175,
      strictPort: true,
      proxy: {
        '/api': {
          target: dev_proxy_target,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxy_request, request) => {
              if (!proxy_request.getHeader('origin') && request.headers.host) {
                proxy_request.setHeader('Origin', `http://${request.headers.host}`)
              }
            })
          },
        },
      },
    },
    preview: {
      port: 5175,
      strictPort: true,
    },
  }
})

