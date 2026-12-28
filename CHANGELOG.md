# Changelog

## [1.5.0] — 2026-12-28 — Wider search and readable pages

### Added
- Search falls back to DuckDuckGo over Tor, then Marginalia, when the DuckDuckGo onion returns no results.
- `tor_fetch` returns readable page text alongside the body.

### Changed
- `tor_fetch` keeps up to 128 KB of a page, and marks the result when the page was longer.

## [1.4.0] — 2026-12-28 — Web search and faster fetches

### Added
- **`tor_search`** — web search through the DuckDuckGo onion service. Returns titles, URLs, and snippets without fetching each result page. Same query within 2 minutes is served from memory and does not spend another trial use.

### Changed
- SOCKS connections are reused across fetches, and reset after a new circuit.
- Hidden-service warmup now succeeds when the DuckDuckGo onion answers. A Facebook onion TLS failure no longer blocks startup or search.
- A failed Tor start can be retried in the same process.
- `tor_research` fetches result pages three at a time.
- Search pages are read in full, up to 512 KB, so result parsing is not cut off at 32 KB. HTTPS is tried first, then HTTP.
- `tor_fetch` trial text now matches the 25-use free trial and the $0.01 call permit.

## [1.3.5] — 2026-07-21 — Anonymous trial telemetry

### Added
- Optional anonymous heartbeats to `POST /api/tor-mcp/events` on MCP boot and after billable commits (throttled once/hour).
- Local `tor-data/anon-id` (random UUID; server stores only a hash).
- Opt out with `TOR_MCP_TELEMETRY=0` (default on).

## [1.3.4] — 2026-07-21 — Easier free trial

### Changed
- Free trial default raised **5 → 25** successful billable uses (`TOR_MCP_FREE_USES` still overrides).
- **`tor_new_circuit` is free** — rotating exits no longer burns trial uses.
- Billable tools: `tor_fetch`, `tor_post`, `tor_research`, `tor_geo_compare` only.

## [1.3.3] — 2026-07-16 — Research pack + geo deal scout

### Added
- **`tor_research`** — DuckDuckGo `.onion` search and/or direct URL fetches; extracts title, prices, stock hints, snippets as structured JSON.
- **`tor_geo_compare`** — deal scout with two modes:
  - `urls[]` — compare locale storefronts (amazon.ca vs amazon.com) through Tor (recommended)
  - `url` + `countries` — soft ExitNodes prefer + circuit retries (best-effort)
- `research.mjs` extraction helpers (JSON-LD offers, currency patterns, DDG HTML parse).

### Changed
- Exit country defaults to **soft prefer** (`StrictNodes=0`); optional `strict: true` hard-pin (can hang).
- Exit geo verify uses ifconfig.co (opt-in via `verify: true`).

### Note
- Each successful research/geo run counts as **one** billable use (not per URL).

## [1.3.2] — 2026-07-16 — Exit country preference

### Added
- **`tor_set_exit_country`** — prefer Tor exits in one country for clearnet (`us`, `ca`, `de`, `gb`, …). Pass `any` to clear.
- Preference persists in `tor-data/exit-country.json` and re-applies on Tor start.
- Optional geo verify via ifconfig.co after switching.
- `tor_status` now includes `exitCountry` / `exitCountryName`.

### Note
- Exit country only affects **clearnet** websites. `.onion` hidden services do not use exit nodes.

## [1.3.1] — 2026-07-15 — Pay-per-call permits

### Added
- **Call permits after free trial** — redeem `SKU_AG_TOR_CALL_01` tokens via `GET /api/v1/tor-call-permit`.
- **`tor_add_call_permit`** tool + `TOR_MCP_CALL_TOKEN` env to queue tokens from `/x402/v1/tor-call`.
- Exhausted-trial errors now point at `$0.05` x402 call buy **and** Pro unlock.

### Changed
- `gateBillableCheck` is async; billable tools await permit redeem when trial is exhausted.


## [1.3.0] — 2026-07-02 — Shippable release

### Fixed (customer-facing)
- **Trial counts successful uses only** — failed/timeouts no longer consume free uses.
- **Unlock keys verified online on startup** — env/file keys must pass `/api/tor-mcp/verify`; revoked keys cleared.
- **7-day offline grace** after first successful verify (travel/offline use).
- **Version alignment** — `package.json`, server, and daemon all `1.3.0`.
- **Missing `scripts/Restart-TorMcp.ps1`** added; README documents `tor_restart`.

### Changed
- Removed customer docs for bypass env vars (`TOR_MCP_OPERATOR`, `TOR_MCP_FREE_USES`).
- Operator/dev flags hidden from `tor_status` unless `TOR_MCP_OPERATOR=1`.
- README: trial-on-success, support, and troubleshooting.

## [1.2.5] — 2026-07-02

### Fixed
- **HS circuit warmup** — Facebook canary (any HTTP = pipe works) then DDG before `onionOk`; post-bootstrap settle + NEWNYM on instant SOCKS reject (~2ms).
- **Serialized `.onion` fetches** — global lock prevents parallel fetches from killing Tor / fighting MCP restart.
- **Fetch failures clear `onionOk`** — stale DDG probe no longer masks bad circuit state.
- **Recovery without `tor_restart`** — up to 4 `NEWNYM` + wait retries on instant reject; no auto full restart on fetch (avoids port fights / MCP disconnect).

### Changed
- `sweep-onions.mjs` uses same lock; reports `instantReject` timing.

## [1.2.4] — 2026-07-02

### Fixed
- **Port conflict / two Tors fighting** — operator mode no longer hard-fails when 9055/9056 stay busy; falls back to attach + live probe instead of spawning a second tor.exe.
- Graceful shutdown → force-kill listeners only when recycle is needed; then attach if spawn is impossible.
- MCP exit no longer shuts down attached/external tor (avoids killing another app's Tor).

### Added
- **Auto-refresh** for operator: `NEWNYM` + DDG onion re-probe every 5 min (`TOR_MCP_REFRESH_MS`, default 300000).
- Startup refresh after attach (fresh circuits immediately).
- `attachFallback`, `preferManaged`, `autoRefreshMs` in `tor_status`.

## [1.2.3] — 2026-07-02

### Fixed
- **Operator mode (`TOR_MCP_OPERATOR=1`) always owns tor** — no more attaching to stale orphan `tor.exe` on 9055; MCP shuts down and respawns managed tor on startup.
- **`.onion` fetch recovery** — after `NEWNYM` retry fails, auto `tor_restart` then retry once more.
- **Probe failure auto-restart** in operator mode when hidden-service check fails.
- MCP exit shuts down tor on 9055/9056 in operator mode so orphans do not survive Cursor reloads.

### Added
- `forceManaged` / `operatorMode` in `tor_status`.
- `scripts/Restart-TorMcp.ps1` — manual kill of stuck tor on 9055/9056.

## [1.2.2] — 2026-07-02

### Fixed
- **Intermittent `.onion` SOCKS failures** — `tor_fetch`/`tor_post` retry once with `NEWNYM` + live re-probe when the proxy rejects a hidden-service connection.
- Stale attach to long-running `tor.exe` on 9055 can leave bad circuits; use new `tor_restart` to bounce cleanly.

### Added
- **`tor_restart`** tool — shutdown tor on 9055/9056 and start fresh (free, no trial charge).
- `lastOnionProbeAt` in `tor_status` for debugging probe vs fetch timing.

## [1.2.1] — 2026-07-02

### Fixed
- **Onion probe matches `tor_fetch`** — probe now follows redirects and requires `res.ok` (v1.2.0 counted HTTP 301 as success while fetches still failed).
- **Live re-probe before `.onion` fetches** — `ensureOnionReady()` caches ~30s; `tor_status` refreshes the probe when called.

### Added
- `mcpVersion` in `tor_status` output so agents can confirm which build Cursor loaded.

## [1.2.0] — 2026-07-02

### Fixed
- **Hidden services (`.onion`)** — no more blind attach when SOCKS 9055 is already open; tor-mcp now verifies bootstrap 100% and probes a known `.onion` before marking ready.
- Longer default timeout for `.onion` fetches (90s).

### Added
- **`TOR_MCP_OPERATOR=1`** — unlimited local use for the operator/dev machine (paid trial unchanged for everyone else).
- `tor_status` reports `onionOk` and operator mode in the status note.

## [1.1.0] — 2026-07-02

### Added
- **5-use free trial** on `tor_fetch`, `tor_post`, and `tor_new_circuit` (configurable via `TOR_MCP_FREE_USES`).
- **`tor_unlock` tool** — apply a Tor MCP Pro key from [aizamon.com](https://aizamon.com/client?sku=SKU_TOR_MCP_PRO).
- **`usage-gate.mjs`** — local quota tracking in `tor-data/usage-gate.json`.
- Quota info in `tor_status` and `_quota` on every billable response.

### Changed
- Blocked responses include unlock URL and hint when trial is exhausted.
- README documents trial, unlock, and env vars.

### Wallet agents
- Buy `SKU_TOR_MCP_PRO` via USDC on Base → `result.torUnlock.unlockKey` inline on `/fulfill`.
- Verify keys at `POST https://aizamon.com/api/tor-mcp/verify`.

## [1.0.0] — initial release

- `tor_fetch`, `tor_post`, `tor_new_circuit`, `tor_status`
- Managed local Tor daemon (SOCKS 9055, control 9056)
- Attach-to-existing-Tor fix when ports already in use
