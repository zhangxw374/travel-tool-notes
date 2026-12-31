# MintCN browser relay

The `Macaron / MintCN（内置中转）` preset in `assets/models.js` points to a small Node.js relay that allows the public GitHub Pages site to call MintCN, which blocks cross-origin browser requests.

- It forwards `POST /v1/chat/completions`, `POST /v1/messages`, `GET /v1/models`, and `GET /health`.
- It streams upstream responses chunk by chunk so SSE output (including tool calls) is not buffered by the relay.
- It also exposes `GET /api/search?q=...`, which tries DuckDuckGo Lite first and falls back to Wikipedia search when the primary search is blocked or unparseable. It returns up to 6 title/link/snippet results and the source name. Search queries are sent to DuckDuckGo and/or Wikipedia; the relay does not send trip data.
- `GET /api/weather?location=...&days=1..7` returns current weather and a short forecast from Open-Meteo (geocoding + forecast). It is not an official weather warning service.
- `GET /api/map/route?from=...&to=...&mode=walk|drive` geocodes place names with Nominatim (falling back to Open-Meteo city geocoding) and asks OSRM for walking or driving distance/time. It does not provide transit, ferry schedules, live traffic, or safety-critical navigation.
- `POST /api/github/device/start` and `POST /api/github/device/poll` proxy GitHub's OAuth device flow. The client supplies the public OAuth App Client ID; GitHub's device flow requires a server-side caller, so the browser cannot call GitHub directly. The relay returns the access token to the page for Gist access and does not store or log tokens.
- The request body limit is 8 MB so image-bearing chat requests can pass through the MintCN preset. Images are forwarded to the configured model provider; the relay does not store them.
- It adds CORS headers only for `https://zhangxw374.github.io` and local development origins.
- It forwards the caller's `Authorization` / `x-api-key` header to `https://mintcn.macaron.xin`. It does not store, read, or log API keys.
- It requires Node.js 22+ and listens on `PORT` (default `8080`).
- The public deployment is a separate Railway service managed by the site owner. Update the provider's `baseUrl` in `assets/models.js` if the relay is moved or replaced.

Run locally:

```bash
PORT=8080 node relay/server.mjs
```

The relay is intentionally a tiny, dependency-free forwarding layer; all UI and conversation state remain in the static page.

The search, weather, and route endpoints are best-effort conveniences built on public services, not official commercial APIs. They can be rate-limited or change format at any time; Wikipedia fallback is encyclopedia reference, weather is a short forecast, and routes are estimates. Failures are reported to the page. They do not provide real-time ticket prices, availability, or booking.
