import assert from 'node:assert/strict'
import { runSearch } from '../research.mjs'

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
assert.equal(calls, 1)

const bad = await runSearch(fetchFn, { query: 'x' })
assert.equal(bad.ok, false)
console.log('runSearch OK')
