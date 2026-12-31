# MintCN browser relay

The `Macaron / MintCN（内置中转）` preset in `assets/models.js` points to a small Node.js relay that allows the public GitHub Pages site to call MintCN, which blocks cross-origin browser requests.

- It only forwards `POST /v1/chat/completions`, `POST /v1/messages`, `GET /v1/models`, and `GET /health`.
- It adds CORS headers only for `https://zhangxw374.github.io` and local development origins.
- It forwards the caller's `Authorization` / `x-api-key` header to `https://mintcn.macaron.xin`. It does not store, read, or log API keys.
- It requires Node.js 22+ and listens on `PORT` (default `8080`).
- The public deployment is a separate Railway service managed by the site owner. Update the provider's `baseUrl` in `assets/models.js` if the relay is moved or replaced.

Run locally:

```bash
PORT=8080 node relay/server.mjs
```

The relay is intentionally a tiny, dependency-free forwarding layer; all UI and conversation state remain in the static page.
