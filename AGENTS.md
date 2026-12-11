# MotRail — permanent agent instructions (frontend)
Read `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and `docs/ROADMAP.md` before changing code. Implement only the requested feature. Accepted decisions take precedence; report conflicts rather than changing the stack. Proposals are not mandates. Disclose assumptions, risks and deviations. Do not introduce paid services, large dependencies, secrets, real data or infrastructure changes without authorization.

## Language policy
Write all source code, identifiers, comments, technical documentation, tests, API contracts, commit messages, pull requests and technical communication in English. Use English browser routes, entity fields, stored status codes and API endpoints.

Use Spanish (Spain, `es-ES`) for all user-facing content, including navigation, labels, buttons, forms, validation messages, notifications, errors and accessibility text. Use terminology familiar to automotive repair workshops in Spain. Spanish is the only supported locale initially. Keep localized messages separate from application logic and use shared locale-aware formatting for dates, numbers and EUR currency so additional languages can be added without significant refactoring. See ADR 010 and the frontend localization section in `docs/ARCHITECTURE.md`.

Preserve approved brand artwork and use the supplied tagline-free assets in the application.

## Workflow
Inspect the repository and existing tools; present a concise plan; implement small changes; run available checks; report commands, actual results, changed files, limitations and reproduction steps. Do not fabricate tests, backend behavior, integration or deployment. Do not push, make destructive commits or perform external changes without permission. Document decisions and update status only when verified.

The user runs MotRail from their own terminal. Start the web app only when the user explicitly asks, including for checks that launch it automatically.

## Repository-specific rules
React/TS strict/Vite/Tailwind/shadcn. Read `docs/design/brand/DESIGN.md` and `docs/design/brand/CODEX.md` for shared guidance, and the relevant feature specification for scope. For the shared shell and workshop dashboard, use the approved visual direction in `docs/design/mockups/F01/DESIGN.md`. Use original kit assets, do not redraw the logo. Use `src/styles/tokens.css` as the source of truth for shared semantic color values. Use accessible components, mobile-first, visible focus, keyboard navigation and loading/empty/error states. Synthetic fixtures behind adapters; do not call nonexistent endpoints. Do not store credentials or private data in localStorage.
