# MintCN browser relay

The `Macaron / MintCN（内置中转）` preset in `assets/models.js` points to a small Node.js relay that allows the public GitHub Pages site to call MintCN, which blocks cross-origin browser requests.

- It forwards `POST /v1/chat/completions`, `POST /v1/messages`, `GET /v1/models`, and `GET /health`.
- It streams upstream responses chunk by chunk so SSE output (including tool calls) is not buffered by the relay.
- It also exposes `GET /api/search?q=...`, which tries DuckDuckGo Lite first and falls back to Wikipedia search when the primary search is blocked or unparseable. It returns up to 6 title/link/snippet results and the source name. Search queries are sent to DuckDuckGo and/or Wikipedia; the relay does not send trip data.
- `GET /api/weather?location=...&days=1..7` returns current weather and a short forecast from Open-Meteo (geocoding + forecast). It is not an official weather warning service.
- `GET /api/map/route?from=...&to=...&mode=walk|drive` geocodes place names with Nominatim (falling back to Open-Meteo city geocoding) and asks OSRM for walking or driving distance/time. It does not provide transit, ferry schedules, live traffic, or safety-critical navigation.
- `POST /api/github/device/start` and `POST /api/github/device/poll` proxy GitHub's OAuth device flow. The client supplies the public OAuth App Client ID; GitHub's device flow requires a server-side caller, so the browser cannot call GitHub directly. The relay returns the access token to the page for Gist access and does not store or log tokens. However, the relay receives the token in transit, so whoever operates the relay can technically inspect token responses. Users who do not accept that trust boundary can enter a GitHub token manually; the page then calls `api.github.com` directly without using the device relay.
- The request body limit is 8 MB so image-bearing chat requests can pass through the MintCN preset. Images are forwarded to the configured model provider; the relay does not store them.
- It adds CORS headers only for `https://zhangxw374.github.io` and local development origins.
- It validates the `Host` header. The default allowlist is `preview-1723e70eb5eef967.up.railway.app`; `localhost` / `127.0.0.1` are accepted only when the transport socket is loopback. Override the production allowlist with comma-separated `RELAY_ALLOWED_HOSTS` when moving to another domain.
- It rate-limits per client per minute in memory: public search/weather/route 30, GitHub device endpoints 20, and chat routes 60 by default. Configure with `RELAY_PUBLIC_RATE_LIMIT`, `RELAY_GITHUB_RATE_LIMIT`, `RELAY_CHAT_RATE_LIMIT`, and `RELAY_RATE_WINDOW_MS`. The key uses the first `X-Forwarded-For` value (falling back to the socket address); deploy behind a proxy that controls this header.
- Chat and model routes wait at most `RELAY_UPSTREAM_TIMEOUT_MS` (default 60000 ms) for upstream response headers, returning 504 on timeout. Once a streaming response has started it continues until completion or client disconnect; this is not a total generation deadline.
- The `/health` response reports only service readiness and does not expose the upstream URL.
- CORS and Host checks are not authentication; rate limits are per process and reset on restart. A public deployment should also use platform-level edge/WAF limits; shared multi-instance limits would need a shared store.
- It forwards the caller's `Authorization` / `x-api-key` header to `https://mintcn.macaron.xin`. It does not store, read, or log API keys.
- It requires Node.js 22+ and listens on `PORT` (default `8080`).
- The current public preview is a Railway free SSH VM (`ssh railway.new`), not a conventional Railway account service. The same local SSH key lands in the same VM; it runs `/app/server.mjs` together with `/app/guard.mjs` and listens on `PORT=8080`. It is associated with a Railway project as a factory VM, so it does not appear in `railway service` listings. Update the provider's `baseUrl` in `assets/models.js` if the relay is moved or replaced.
- Free Railway VMs start unclaimed: while unclaimed, the preview URL only answers the creating IP, and unclaimed VMs can be reclaimed. For durable hosting, use a normal Node host, set `RELAY_ALLOWED_HOSTS` to its public hostname, and update `assets/models.js`. To update the current preview VM, upload both `relay/guard.mjs` and `relay/server.mjs` to `/app`, syntax-check a candidate `.mjs`, test it on a spare loopback port, back up and swap `/app/server.mjs`, restart the `node /app/server.mjs` process, and verify `/health` reports only readiness.

Run locally:

```bash
PORT=8080 node relay/server.mjs
```

The relay is intentionally a tiny, dependency-free forwarding layer; all UI and conversation state remain in the static page.

Run the dependency-free guard and local relay integration tests with the project's `npm test` (the tests start temporary mock upstream and relay processes on loopback ports).

The search, weather, and route endpoints are best-effort conveniences built on public services, not official commercial APIs. They can be rate-limited or change format at any time; Wikipedia fallback is encyclopedia reference, weather is a short forecast, and routes are estimates. Failures are reported to the page. They do not provide real-time ticket prices, availability, or booking.
