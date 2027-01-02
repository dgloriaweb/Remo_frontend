import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['DEV_PORT', 'VITE_'])
  const port = Number(env.DEV_PORT) || 5175
  return {
    plugins: [vue()],
    cacheDir: 'node_modules/.vite-remo',
    server: { host: true, port, strictPort: true, proxy: mode === 'development' ? createProxy(env) : {} },
    preview: { port, strictPort: true },
  }
})

function createProxy(env) {
  const target = env.VITE_DEV_PROXY_TARGET
  const proxy = {}
  for (const path of [env.VITE_CSRF_COOKIE_PATH, env.VITE_FORGOT_PASSWORD_PATH, env.VITE_RESET_PASSWORD_PATH]) {
    if (!/^\/[a-zA-Z0-9_/-]+$/.test(path)) throw new Error('Expected a same-origin Laravel web path')
    proxy['^' + path + '$'] = { target, changeOrigin: true }
  }

  if (env.VITE_API_BASE_URL.startsWith('/')) {
    proxy[env.VITE_API_BASE_URL] = {
      target,
      changeOrigin: true,
      configure(proxy) {
        // Preserve the connection failure that Vite otherwise turns into an empty 502.
        proxy.on('error', (error, request, response) => {
          if (request.url !== env.VITE_API_BASE_URL + env.VITE_APPLICATION_CONTEXT_PATH ||
              !response?.setHeader || response.headersSent) return
          const code = error.code ?? error.errors?.[0]?.code
          if (/^[A-Z0-9_]+$/.test(code)) {
            response.setHeader('X-Vite-Proxy-Error', code)
          }
        })
        proxy.on('proxyReq', (proxy_request, request) => {
          if (!proxy_request.getHeader('origin') && request.headers.host) {
            const protocol = request.socket.encrypted ? 'https' : 'http'
            proxy_request.setHeader('Origin', `${protocol}://${request.headers.host}`)
          }
        })
      },
    }
  }

  return proxy
}
