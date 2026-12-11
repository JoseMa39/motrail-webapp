# Architecture
## Accepted
Independent web application: React, TypeScript, Vite, Tailwind CSS, shadcn/ui. Mobile-first; PWA as a direction, future mobile app framework undecided. Backend: Go + Gin, modular monolith with Clean Architecture and independently deployable workers. PostgreSQL + JSONB, pgx/pgxpool, sqlc, no ORM. VS Code, Codex and GitHub.

## Frontend localization
ADR 010 sets Spanish (Spain, `es-ES`) as the only initial product locale. Set the document language to `es-ES`. Maintain locale-specific messages separately from application logic, with English message keys and technical identifiers. Use automotive workshop terminology from Spain across visible and assistive UI text, including validation, notifications and errors. Keep test descriptions in English and assert Spanish output where relevant.

Use i18next with react-i18next for typed message lookup in React. Bundle the `es-ES` catalog with the frontend and initialize it before rendering. Add future locales as resources in the i18next configuration.

Keep dates, numbers, amounts and status codes in their underlying data representations. Format dates, numbers and EUR currency at the UI boundary through shared locale-aware formatters. Map status and error codes to localized messages while keeping API contracts in English. When introducing another locale, connect the document language and the shared formatters to the selected locale.

## Proposed design
Organize the frontend by feature; share components only when justified. Put mock data behind feature interfaces; do not invent a live API. REST/OpenAPI is proposed; version contracts and generate a client when the backend exists. Backend modules: domain, usecases, infra, controllers; main as composition root, manual dependency injection. Domain must not import Gin, SQL or providers; use cases accept context.Context and interfaces; infrastructure implements ports; controllers translate HTTP. Modules own their data; avoid cross-module writes and dependency cycles. Initially use one PostgreSQL instance; columns for invariants and indexes, versioned JSONB for variable data. Introduce workers for slow tasks when needed, with retries, idempotency and limits; no broker yet. Consider a PostgreSQL job queue and transactional outbox later.

## Pending
Routing, state management, forms, test runners, exact versions, migrations (Goose is a candidate), queue, authentication, tenancy, object storage, hosting, observability, OpenAPI tooling and mobile strategy. Do not purchase services. Provider decisions require an ADR and cost review.

## Security by design
The backend verifies identity, tenant, permissions and ownership/authorization; never trust client-provided IDs. Private access by default; limited, revocable and expiring approval links; separate evidence of version acceptance and consent. Encryption in transit, secrets outside Git, logs without PII, backups and tested restoration before production. No real identifiers in fixtures, logs or prompts. Do not cache private documents in service workers. Validate input and file limits; review threats before the pilot.
