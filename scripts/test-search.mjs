import assert from 'node:assert/strict'
import { parseMarginaliaResults, readablePageText, runSearch } from '../research.mjs'

const html = `
<div class="result results_links results_links_deep">
  <div class="links_main links_deep result__body">
    <h2 class="result__title">
      <a rel="nofollow" class="result__a" href="/l/?uddg=https%3A%2F%2Fexample.com%2Fone&amp;rut=abc">First result</a>
    </h2>
    <a class="result__snippet" href="#">Snippet one.</a>
  </div>
</div>
`

let calls = 0
const fetchFn = async (url, opts) => {
  calls += 1
  assert.match(url, /^https:\/\/.*\.onion\/html\/\?q=desk%20fan/)
  assert.equal(opts.maxBodyBytes, 512_000)
  return { ok: true, status: 200, url, body: html }
}

const out = await runSearch(fetchFn, { query: 'desk fan', limit: 5 })
assert.equal(out.ok, true)
assert.equal(out.resultCount, 1)
assert.equal(out.results[0].url, 'https://example.com/one')
assert.equal(out.source, 'duckduckgo-onion')
assert.equal(calls, 1)

const bad = await runSearch(fetchFn, { query: 'x' })
assert.equal(bad.ok, false)

const fallbackCalls = []
const fallbackFetch = async (url) => {
  fallbackCalls.push(url)
  if (url.includes('.onion')) return { ok: false, status: 503, url, body: 'down' }
  if (url.includes('duckduckgo.com')) return { ok: true, status: 200, url, body: '<html>blocked</html>' }
  return {
    ok: true,
    status: 200,
    url,
    body: '<a href="https://example.com/gas">Ethereum gas price tracker</a>',
  }
}
const fallback = await runSearch(fallbackFetch, { query: 'base gas', limit: 3 })
assert.equal(fallback.ok, true)
assert.equal(fallback.source, 'marginalia')
assert.equal(fallback.results[0].url, 'https://example.com/gas')
assert.equal(fallbackCalls.length, 4)

const parsed = parseMarginaliaResults(
  '<a href="https://search.marginalia.nu/">Marginalia</a><a href="https://example.com/page">Useful page title</a>',
  5,
)
assert.equal(parsed.length, 1)
assert.equal(parsed[0].title, 'Useful page title')

assert.equal(readablePageText('<style>p{}</style><p>Hello <b>Tor</b></p>'), 'Hello Tor')
console.log('runSearch OK')
