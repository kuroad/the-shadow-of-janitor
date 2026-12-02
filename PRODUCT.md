# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Everyday **JanitorAI** roleplayers (including non-technical / beginner users) who want long-form stories without losing early context at the 128k client cap, and who need clear step-by-step setup and plain-language status feedback.
- **Secondary users & contributors:** Power users running custom LLM routers (e.g., DeepSeek 1M endpoints, OpenRouter, or self-hosted gateways) and open-source developers contributing via GitHub (`kuroad/the-shadow-of-janitor`).

## Product Purpose

**The Shadow of Janitor** is a lossless, cache-friendly OpenAI-compatible Shadow History Proxy with a local management dashboard (`/ui`). It stores complete conversation histories in local SQLite (`bun:sqlite`), recovers messages truncated by JanitorAI's 128k client limit, cleanly tracks swipes/regenerations/edits, and keeps upstream prefix caches warm.

## Positioning

Unlike RAG/vector memory or destructive auto-summarization, **The Shadow of Janitor** preserves 100% verbatim chronological history with zero embedding latency, handles JanitorAI's real-world quirks (such as pinned `"."` placeholders and dynamic `system`/Lorebook prompts), and uses sticky block-aligned FIFO eviction so upstream context caching (e.g., DeepSeek Context Caching) stays hit across turns.

## Operating Context

- **Primary flow:** `JanitorAI -> Shadow Proxy (localhost:8787 / Cloudflare Tunnel) -> Upstream LLM or Router (DeepSeek / OpenRouter / Custom Router)`.
- **Dev vs Prod separation:** Production runs on port `8787` (`./data/shadow.db` on branch `main`), while UI/feature development runs isolated on port `8790` (`./data/shadow.dev.db` via `.env.dev` on branch `dev`).
- **UI architecture:** Single-file vanilla HTML/CSS/JS served directly by Hono at `/ui` with no separate frontend build step, restricted to `localhost` via `createLocalOnlyMiddleware`.

## Capabilities and Constraints

- **Core proxy:** OpenAI-compatible `/v1/chat/completions` (real-time SSE streaming passthrough + post-stream async commit) and `/v1/models`.
- **Dual auth modes:** Virtual Key (`<session>`) and Compound Key (`<session>::<upstream_api_key>`) with SHA-256 namespace hashing.
- **Local dashboard (`/ui` & `/api/*`):** 3-step quick setup guide, 1-click URL copy, API key format builder, session list with token progress bars, conversation timeline with 128k cutoff marker, swipe version restore, `.md`/`.json` export, session deletion, and dev-only demo seeding.
- **Constraints:** No separate frontend framework or build pipeline; never expose `/ui` or `/api/*` over public tunnels (`cf-connecting-ip` / `x-forwarded-host` blocked with `403`).

## Brand Commitments

- **Product name:** The Shadow of Janitor
- **License:** MIT (open-source for anyone to use and contribute)
- **Language:** Beginner-friendly Indonesian UI copy as primary, with English documentation (`README.md`, `CONTRIBUTING.md`) for open-source contributors.

## Evidence on Hand

- Live proxy, test suite (`26 pass, 0 fail`), and SQLite Shadow History verified against JanitorAI and custom OpenAI-compatible routers (`src/ui/dashboard.html.ts`, `src/services/alignment.service.ts`, `src/services/context-budget.service.ts`).

## Product Principles

1. **Beginner-first clarity:** Explain proxy setup, API key formatting, and token status in plain language with zero jargon overload.
2. **Lossless & cache-friendly by default:** Never alter or summarize past turns; preserve exact prefixes for upstream caching.
3. **Zero-interference separation:** Keep development UI/DB (`8790`, `shadow.dev.db`) strictly isolated from live production (`8787`, `shadow.db`).
4. **Localhost-only privacy:** Never leak chat histories, raw API keys, or local management endpoints to public tunnels.

## Accessibility & Inclusion

- Semantic HTML with native `<dialog>` modals, `:user-invalid` post-interaction form validation, `light-dark()` + `color-scheme: light dark` theming (System / Light / Dark), and `popover="manual"` toast notifications with ARIA live announcements.
