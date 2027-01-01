import { clearStoredSession } from './lib/storage.js'

const base = import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')
const path = import.meta.env.VITE_APPLICATION_CONTEXT_PATH.replace(/^\//, '')
const context_url = `${base}/${path}`

const unavailable = 'Application unavailable. Please try again later.'
const connection_failed = 'We couldn’t reach the application server. Please try again later.'
const timeout = 'The application server took too long to respond. Please try again later.'

function stopStartup(message, reason, response) {
  if (import.meta.env.DEV) {
    const proxy_error = response?.headers.get('X-Vite-Proxy-Error')
    const target = import.meta.env.VITE_DEV_PROXY_TARGET
    let diagnostic = '[application-context] Startup stopped'
    if (proxy_error === 'ECONNREFUSED') {
      diagnostic = `[application-context] CRITICAL — Application startup aborted.

GET ${context_url}
HTTP ${response.status}${response.status === 502 ? ' — Bad Gateway' : ''}
ECONNREFUSED — ${target}

Vite could not connect to the backend. The connection was refused.

1. If Laravel is stopped, run php artisan serve in the backend directory.
2. Check that Laravel is listening at ${target}, including the port.
3. If the address differs, update VITE_DEV_PROXY_TARGET in the frontend .env.
4. Restart Vite after changing the configuration.`
    }
    console.log(diagnostic, {
      method: 'GET',
      endpoint: context_url,
      status: response?.status ?? null,
      reason,
      ...(proxy_error && { proxy_error, target }),
    })
  }

  const root = document.getElementById('app')
  root.setAttribute('role', 'alert')
  root.textContent = message
  clearStoredSession()
}

function applicationId(data) {
  const id = data?.application_id ?? data?.data?.application_id
  const application_id = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : id
  if (data?.success === false || !Number.isSafeInteger(application_id) || application_id < 1) {
    return null
  }
  return application_id
}

async function bootstrap() {
  // Keep this request independent of the app's Axios interceptors and Vue modules.
  let response
  let application_id
  try {
    response = await fetch(context_url, {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      const message = response.status === 502 ? connection_failed
        : response.status === 504 ? timeout : unavailable
      return stopStartup(message, 'HTTP request failed', response)
    }

    const data = await response.json()
    application_id = applicationId(data)
    if (!application_id) {
      const reason = data?.success === false ? 'API returned success=false' : 'Missing or invalid application_id'
      return stopStartup(unavailable, reason, response)
    }
  } catch (error) {
    if (error.name === 'TimeoutError') return stopStartup(timeout, 'Request timed out after 10 seconds', response)
    if (error instanceof SyntaxError) return stopStartup(unavailable, 'Invalid JSON', response)
    return stopStartup(connection_failed, 'Network request failed or was blocked by the browser', response)
  }

  const { mountApp } = await import('./mountApp.js')
  mountApp(application_id)
}

await bootstrap()
