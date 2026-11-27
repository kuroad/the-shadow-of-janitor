# Contributing to The Shadow of Janitor

Thank you for considering contributing to **The Shadow of Janitor**! Whether you are fixing an edge case in history alignment, improving compatibility with another LLM router/client, or offering architectural guidance, your help is genuinely appreciated.

## Ways to Contribute
- **Report Bugs / Edge Cases:** Open an issue with a minimal reproduction (e.g., payload structure or truncation scenario).
- **Suggest Improvements:** Share ideas for better prefix caching, tokenizer accuracy, or client compatibility.
- **Submit Pull Requests:** Implement bug fixes or new features with tests.

## Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/kuroad/the-shadow-of-janitor.git
   cd the-shadow-of-janitor
   bun install
   ```

2. Run typecheck and the test suite:
   ```bash
   bun run typecheck
   bun run test:coverage
   ```

## Coding & Testing Guidelines
- **Layered Architecture:** Keep HTTP routes/middleware separate from pure business services (`src/services/`) and SQLite repositories (`src/repositories/`).
- **Strict TypeScript:** Avoid `any`; validate external inputs with `zod`.
- **Immutability:** Prefer pure functions and returning new objects/arrays in service logic.
- **Test-Driven Changes:** Add unit tests (`tests/unit/`) or integration tests (`tests/integration/`) for any new behavior or bug fix, and aim to keep coverage above 80%.
- **Security:** Never log or commit raw API keys or `.env` / `data/*.db` files.

## Pull Request Checklist
- [ ] `bun run typecheck` passes with zero errors
- [ ] `bun run test:coverage` passes all tests
- [ ] New edge cases are covered by tests
- [ ] Documentation (`README.md` / `.env.example`) is updated if configuration changed
