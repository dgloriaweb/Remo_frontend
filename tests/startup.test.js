import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('application context gates startup', async (t) => {
  const server = await createServer({
    configFile: false,
    envDir: false,
    define: {
      'import.meta.env.VITE_DEV_PROXY_TARGET': '"http://127.0.0.1:8000"',
      'import.meta.env.VITE_API_BASE_URL': '"/api"',
    },
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [{
      name: 'observe-app-startup',
      load(id) {
        if (id.endsWith('/src/mountApp.js')) {
          return 'document.loaded = true; export function mountApp(id) { document.mounted.push(id) }'
        }
      },
    }],
  })
  t.after(() => server.close())

  const connection = 'We couldn’t reach the application server. Please try again later.'
  const timeout = 'The application server took too long to respond. Please try again later.'
  const cases = [
    ['connection refused', new TypeError('Failed to fetch'), connection],
    ['timeout', new DOMException('Timed out', 'TimeoutError'), timeout],
    ['unauthorized', new Response(null, { status: 401 })],
    ['unconfigured origin', Response.json({
      code: 'application_not_found',
      message: 'No application is configured for this frontend origin.',
    }, { status: 404 }), 'No application is configured for this frontend origin.'],
    ['proxy refusal', new Response(null, {
      status: 502, headers: { 'X-Vite-Proxy-Error': 'ECONNREFUSED' },
    }), connection],
    ['bad gateway', new Response('ECONNREFUSED 127.0.0.1:8000', { status: 502 }), connection],
    ['gateway timeout', new Response(null, { status: 504 }), timeout],
    ['malformed JSON', new Response('<html>')],
    ['missing ID', Response.json({})],
    ['invalid ID', Response.json({ application_id: false })],
    ['invalid range', Response.json({ application_id: 0 })],
    ['explicit failure', Response.json({ success: false, application_id: 1 })],
    ['valid ID', Response.json({ application_id: 42 }), 42],
    ['nested ID', Response.json({ data: { application_id: '17' } }), 17],
  ]

  for (const [name, response, expected] of cases) {
    await t.test(name, async (t) => {
      const root = { textContent: '', setAttribute(key, value) { this[key] = value } }
      const success = typeof expected === 'number'
      globalThis.document = { getElementById: () => root, mounted: [] }
      t.after(() => { delete globalThis.document })
      const requested = Promise.withResolvers()
      const pending = Promise.withResolvers()
      const request = t.mock.method(globalThis, 'fetch', (url, options) => {
        requested.resolve({ url, options })
        return pending.promise
      })
      const logs = t.mock.method(console, 'log', () => {})
      const errors = t.mock.method(console, 'error', () => {})
      const startup = server.ssrLoadModule('/src/main.js?case=' + encodeURIComponent(name))
      const { url, options } = await Promise.race([requested.promise, startup])
      assert.equal(url, '/api/application-context')
      assert.equal(options.redirect, 'error')
      assert.ok(options.signal instanceof AbortSignal)
      assert.equal(root.textContent, '')
      assert.deepEqual(document.mounted, [])
      assert.equal(document.loaded, undefined)

      if (response instanceof Error) pending.reject(response)
      else pending.resolve(response)
      await startup
      assert.equal(logs.mock.callCount(), success ? 0 : 1)
      if (!success) {
        const [label, details] = logs.mock.calls[0].arguments
        assert.match(label, /application-context/)
        assert.equal(details.status, response.status ?? null)
        assert.equal(details.endpoint, url)
        assert.ok(details.reason)
        if (name === 'unconfigured origin') {
          assert.equal(details.api_code, 'application_not_found')
          assert.equal(details.api_message, 'No application is configured for this frontend origin.')
          assert.ok(label.includes('No application is configured for this frontend origin.'))
        }
        if (name === 'proxy refusal') {
          assert.ok(label.includes('GET /api/application-context'))
          assert.ok(label.includes('HTTP 502 — Bad Gateway'))
          assert.ok(label.includes('ECONNREFUSED — http://127.0.0.1:8000'))
          assert.match(label, /php artisan serve/)
          assert.match(label, /VITE_DEV_PROXY_TARGET/)
          assert.match(label, /Restart Vite/)
          assert.equal(details.proxy_error, 'ECONNREFUSED')
          assert.equal(details.target, 'http://127.0.0.1:8000')
        } else {
          assert.doesNotMatch(label, /php artisan serve/)
        }
        if (name === 'bad gateway') assert.equal(details.proxy_error, undefined)
        assert.equal(document.loaded, undefined)
        assert.equal(root.role, 'alert')
      }
      assert.equal(request.mock.callCount(), 1)
      assert.equal(errors.mock.callCount(), 0)
      assert.deepEqual(document.mounted, success ? [expected] : [])
      assert.equal(root.textContent, success ? '' : expected ?? 'Application unavailable. Please try again later.')
    })
  }
})
