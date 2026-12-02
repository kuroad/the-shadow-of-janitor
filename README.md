# The Shadow of Janitor

A **lossless, cache-friendly OpenAI-compatible Shadow History Proxy** built to overcome client-side context truncation (such as the 128k cap in JanitorAI) when using large-context LLMs (up to 1M+ tokens) or custom LLM routers.

> **Open to Guidance & Contributions**
> Anyone is welcome to use, fork, and adapt this project for their own setup. If you notice edge cases, have architectural suggestions, or want to help improve compatibility with more clients and providers, your guidance, feedback, issues, and pull requests are warmly appreciated!

---

## Why This Exists

When a roleplay or long-form chat grows past JanitorAI's client-side context limit (e.g. 128k tokens), the client truncates older messages before sending requests—even if your backend model or router supports 200k–1M+ tokens.

**The Shadow of Janitor** sits between your client and your upstream LLM (or router) as a stateful OpenAI-compatible proxy:
- **Lossless Shadow History:** Persists the full conversation history in local SQLite (`bun:sqlite`) without destructive auto-summarization.
- **Smart Alignment:** Uses multi-anchor window matching to recover truncated prefixes, handle JanitorAI's pinned `"."` greeting placeholder, and cleanly soft-delete old branches on *swipe / regenerate / edit / delete*.
- **Cache-Friendly by Design:** Preserves verbatim message prefixes and uses **Sticky Block-Aligned FIFO Eviction** so upstream prefix caches (such as DeepSeek Context Caching) stay warm instead of invalidating on every turn.
- **Flexible Routing & Auth:** Works directly with DeepSeek, OpenAI-compatible endpoints, or in front of your own LLM router (`Janitor -> Shadow -> Router -> Endpoint`).
- **Local Web Dashboard (`/ui`):** Built-in session inspector with per-chat KPIs (`Active Messages`, `Estimated Tokens`), swipe/branch recovery, JSON export, an interactive **API Key Builder**, **Quick Setup Guide**, and optional **Cloudflared Tunnel** controls—strictly locked to `localhost` (`403 Forbidden` over external tunnels).

---

## Tech Stack

This project is built with:
- **[Bun](https://bun.sh/)** (`v1.4+`) — TypeScript runtime, native `bun:sqlite` driver, and built-in test runner
- **[TypeScript](https://www.typescriptlang.org/)** — Strict mode (`noImplicitAny`, `noUncheckedIndexedAccess`)
- **[Hono](https://hono.dev/)** — Lightweight web framework with CORS and SSE streaming support
- **[Zod](https://zod.dev/)** — Runtime schema validation for environment config and OpenAI payloads
- **SQLite (`bun:sqlite` in WAL mode)** — Single-file local persistence for sessions and message history

---

## How It Works

```mermaid
flowchart LR
    J["JanitorAI (128k cap)"] -->|"Truncated messages[]"| S["The Shadow of Janitor"]
    S <-->|"Multi-Anchor Sync"| DB[("SQLite shadow.db")]
    S -->|"Full Context (up to 1M) + Prefix Cache"| R["Upstream LLM / Router"]
```

1. **Auth Namespace Isolation:** Reads `Authorization: Bearer <token>` and hashes the session namespace with SHA-256.
2. **Multi-Anchor Alignment:** Matches incoming turns against active `sub_sessions` under that namespace, automatically branching on new chats or recovering from client truncation, swipes, and mid-history edits.
3. **Dynamic System & Lorebook Preservation:** Always uses the latest `system` messages from the client so dynamic Lorebook entries stay up to date.
4. **Sticky Block-Aligned Budgeting:** Only evicts oldest turns in chunks (`EVICTION_BLOCK_TOKENS`) when exceeding `MODEL_MAX_CONTEXT`, keeping the prefix identical across subsequent turns.
5. **Real-Time SSE Passthrough:** Streams chunks directly to the client and commits the assistant's reply asynchronously after `[DONE]`.

---

## Quick Start

### Prerequisites
- [Bun](https://bun.sh/) `>= 1.4.0`

### 1. Install & Configure
```bash
git clone https://github.com/kuroad/the-shadow-of-janitor.git
cd the-shadow-of-janitor
bun install
cp .env.example .env
```

Edit `.env` according to your upstream:
```env
PORT=8787
UPSTREAM_BASE_URL=https://api.deepseek.com/v1
UPSTREAM_API_KEY=sk-your-upstream-api-key
MODEL_MAX_CONTEXT=1000000
EVICTION_BLOCK_TOKENS=16000
SAFETY_MARGIN_TOKENS=2000
DB_PATH=./data/shadow.db
```

### 2. Run the Proxy
```bash
# Development (watch mode)
bun run dev

# Production
bun run start
```

Verify health and open the local dashboard:
```bash
curl http://localhost:8787/health
```
- **Landing Page:** `http://localhost:8787/`
- **Local Dashboard UI:** `http://localhost:8787/ui`

*(If JanitorAI is accessed from the browser, expose `http://localhost:8787` over HTTPS using the **Cloudflared Tunnel** tab in `/ui`, `cloudflared tunnel --url http://localhost:8787`, or a reverse proxy like Caddy/Nginx. The `/ui` dashboard and `/api/*` endpoints automatically return `403 Forbidden` when accessed through external tunnel headers.)*

---

## JanitorAI Setup

In JanitorAI **Proxy Settings**:
- **Proxy URL:** `https://<your-tunnel-or-domain>/v1/chat/completions`
- **Model Name:** Your upstream model ID (e.g. `deepseek-chat`)
- **API Key:** Choose either mode:
  1. **Virtual Key:** Enter any session label (e.g. `miyuki-rp`). The proxy uses `UPSTREAM_API_KEY` from `.env`.
  2. **Compound Key:** Enter `<session-label>::<upstream-api-key>` (e.g. `miyuki-rp::sk-your-key`). The proxy uses the left side for Shadow History isolation and forwards the right side to your upstream.

---

## Testing & Verification

```bash
# Typecheck
bun run typecheck

# Run unit & integration tests with coverage
bun run test:coverage

# Run typecheck + full test suite together
bun run check
```

---

## Contributing

Contributions, bug reports, and architectural feedback are very welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on setting up your environment, running tests, and submitting pull requests.

## License

This project is open-source and available under the [MIT License](LICENSE).
