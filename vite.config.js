import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, normalizePath } from 'vite'

export default defineConfig(({ mode }) => {
  const defaultsPath = fileURLToPath(new URL('./.env.example', import.meta.url))
  const defaults = parseEnv(readFileSync(defaultsPath, 'utf8'))
  const env = { ...defaults, ...loadEnv(mode, process.cwd(), '') }
  const port = Number(env.DEV_PORT)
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

  return {
    plugins: [
      vue(),
      {
        name: 'watch-env-defaults',
        apply: 'serve',
        configResolved(config) {
          config.configFileDependencies.push(normalizePath(defaultsPath))
        },
      },
    ],
    cacheDir: 'node_modules/.vite-remo',
    define: Object.fromEntries(Object.keys(defaults)
      .filter(key => key.startsWith('VITE_'))
      .map(key => [`import.meta.env.${key}`, JSON.stringify(env[key])])),
    server: { host: true, port, strictPort: true, proxy },
    preview: { port, strictPort: true },
  }
})
