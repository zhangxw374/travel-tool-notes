# MintCN browser relay

The `Macaron / MintCN（内置中转）` preset in `assets/models.js` points to a small Node.js relay that allows the public GitHub Pages site to call MintCN, which blocks cross-origin browser requests.

- It forwards `POST /v1/chat/completions`, `POST /v1/messages`, `GET /v1/models`, and `GET /health`.
- It streams upstream responses chunk by chunk so SSE output (including tool calls) is not buffered by the relay.
- It also exposes `GET /api/search?q=...`, which tries DuckDuckGo Lite first and falls back to Wikipedia search when the primary search is blocked or unparseable. It returns up to 6 title/link/snippet results and the source name. Search queries are sent to DuckDuckGo and/or Wikipedia; the relay does not send trip data.
- It adds CORS headers only for `https://zhangxw374.github.io` and local development origins.
- It forwards the caller's `Authorization` / `x-api-key` header to `https://mintcn.macaron.xin`. It does not store, read, or log API keys.
- It requires Node.js 22+ and listens on `PORT` (default `8080`).
- The public deployment is a separate Railway service managed by the site owner. Update the provider's `baseUrl` in `assets/models.js` if the relay is moved or replaced.

Run locally:

```bash
PORT=8080 node relay/server.mjs
```

The relay is intentionally a tiny, dependency-free forwarding layer; all UI and conversation state remain in the static page.

The search endpoint is a best-effort convenience, not an official search API. It can be blocked or change format at any time; Wikipedia fallback is encyclopedia reference, not live information. Failures are reported to the page as search errors. It does not provide real-time ticket prices, availability, or booking.
