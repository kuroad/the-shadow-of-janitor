# Changelog

All notable changes to **The Shadow of Janitor** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-12-02

### Added
- **Local Web Dashboard (`/ui`) & Landing Page (`/`):**
  - Session & Timeline inspector with per-chat KPIs (`Active Messages`, `Estimated Tokens`), message search, soft-deleted/swiped message recovery, JSON export, and session deletion.
  - Interactive **API Key Builder** supporting both Virtual Keys (`<session>`) and Compound Keys (`<session>::<upstream-api-key>`).
  - **Quick Setup Guide** and **System / Light / Dark** theme support.
  - Optional **Cloudflared Tunnel** management panel (`/api/tunnel/{status,start,stop}`).
- **Session Label Tracking:** Non-destructive `session_label` migration in SQLite (`sub_sessions`) to display human-readable session labels in `/ui` without storing upstream API secrets.
- **Local-Only Access Guard:** Middleware (`createLocalOnlyMiddleware`) that blocks `/ui`, `/assets/*`, and `/api/*` with `403 Forbidden` when accessed through Cloudflare Tunnel or forwarded proxy headers (`cf-connecting-ip`, `x-forwarded-host`).
- **Verification:** Added integration tests for dashboard routes, local-only tunnel blocking, static asset delivery, and tunnel endpoints (`bun run check`: 29 tests passing).

## [0.1.0] - 2026-11-27

### Added
- OpenAI-compatible `/v1/chat/completions` proxy with real-time SSE passthrough and asynchronous post-stream persistence.
- SQLite (`bun:sqlite` WAL mode) Shadow History storage with SHA-256 auth namespace isolation (`Virtual Key` and `Compound Key`).
- Multi-Anchor Window Alignment to recover truncated prefixes, handle JanitorAI's pinned `"."` greeting placeholder, and soft-delete old branches on swipe/regenerate/edit.
- Sticky Block-Aligned FIFO Eviction (`EVICTION_BLOCK_TOKENS`) to preserve upstream prefix cache hits up to `MODEL_MAX_CONTEXT`.
- CORS preflight support, Zod config/payload validation, and CI workflow.
