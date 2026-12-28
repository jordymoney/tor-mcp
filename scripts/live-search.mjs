import { ensureTor } from '../tor-daemon.mjs'
import { runSearch } from '../research.mjs'
import fetch from 'node-fetch'
import { SocksProxyAgent } from 'socks-proxy-agent'

const proxyUrl = await ensureTor({ onion: true })
const agent = new SocksProxyAgent(proxyUrl, { keepAlive: true })

async function torFetch(url, { timeoutMs = 90_000, maxBodyBytes = 512_000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      agent,
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (tor-mcp research)' },
    })
    const text = await res.text()
    return { ok: res.ok, status: res.status, url: res.url, body: text.slice(0, maxBodyBytes) }
  } finally {
    clearTimeout(timer)
  }
}

const started = Date.now()
const result = await runSearch(torFetch, { query: 'base gas price', limit: 5 })
console.log(JSON.stringify({
  ok: result.ok,
  status: result.status || null,
  error: result.error || null,
  resultCount: result.resultCount || 0,
  ms: Date.now() - started,
  titles: (result.results || []).map((r) => r.title),
}, null, 2))
process.exit(result.ok && result.resultCount > 0 ? 0 : 1)
