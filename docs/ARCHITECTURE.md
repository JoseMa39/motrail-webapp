# Architecture
## Accepted
Independent web application: React, TypeScript, Vite, Tailwind CSS, shadcn/ui. Mobile-first; PWA as a direction, future mobile app framework undecided. Backend: Go + Gin, modular monolith with Clean Architecture and independently deployable workers. PostgreSQL + JSONB, pgx/pgxpool, sqlc, no ORM. VS Code, Codex and GitHub.

## Frontend localization
ADR 010 sets Spanish (Spain, `es-ES`) as the only initial product locale. Set the document language to `es-ES`. Maintain locale-specific messages separately from application logic, with English message keys and technical identifiers. Use automotive workshop terminology from Spain across visible and assistive UI text, including validation, notifications and errors. Keep test descriptions in English and assert Spanish output where relevant.

Use i18next with react-i18next for typed message lookup in React. Bundle the `es-ES` catalog with the frontend and initialize it before rendering. Add future locales as resources in the i18next configuration.

Keep dates, numbers, amounts and status codes in their underlying data representations. Format dates, numbers and EUR currency at the UI boundary through shared locale-aware formatters. Map status and error codes to localized messages while keeping API contracts in English. When introducing another locale, connect the document language and the shared formatters to the selected locale.

## Frontend state

Redux Toolkit and React Redux manage shared client-side state. The app store and typed React hooks live in `src/app/`. The theme preference is the initial slice and retains the existing `motrail-theme` browser preference. Keep screen-specific inputs and filters in local React state. Persisted vehicle, customer and quotation records and their business rules belong to the feature repositories. See ADR 015.

## Vehicle demo data

F02 uses a feature-scoped repository for a single fictional workshop. Vehicle identity, identifiers, workshop association and mileage history are separate fields in a versioned local snapshot. Dashboard projections consume the same repository. The repository interface is the replacement point for a future HTTP adapter. See ADR 011 and [F02](features/F02.md).

## Customer demo data

F03 uses a separate versioned workshop snapshot for fictional customers and their F02 workshop-vehicle associations. Both details screens use the same customer repository to change links and primary contacts. Vehicle fields remain in the vehicle repository. See ADR 012 and [F03](features/F03.md).

## Quotation demo data

F04 keeps draft content, finalized snapshots, lifecycle events and change requests in a versioned workshop snapshot. The quotation repository owns revision numbering and multi-record lifecycle writes. The calculator uses integer cents and exact decimal quantities. Document renderers consume the finalized snapshot and customer-facing presentation model. See [F04](features/F04.md) and ADR 013.

## Proposed design
Organize the frontend by feature; share components only when justified. Put mock data behind feature interfaces; do not invent a live API. REST/OpenAPI is proposed; version contracts and generate a client when the backend exists. Backend modules: domain, usecases, infra, controllers; main as composition root, manual dependency injection. Domain must not import Gin, SQL or providers; use cases accept context.Context and interfaces; infrastructure implements ports; controllers translate HTTP. Modules own their data; avoid cross-module writes and dependency cycles. Initially use one PostgreSQL instance; columns for invariants and indexes, versioned JSONB for variable data. Introduce workers for slow tasks when needed, with retries, idempotency and limits; no broker yet. Consider a PostgreSQL job queue and transactional outbox later.

## Pending
Routing, forms, test runners, exact versions, migrations (Goose is a candidate), queue, authentication, tenancy, object storage, hosting, observability, OpenAPI tooling and mobile strategy. Do not purchase services. Provider decisions require an ADR and cost review.

## Security by design
The backend verifies identity, tenant, permissions and ownership/authorization; never trust client-provided IDs. Private access by default; limited, revocable and expiring approval links; separate evidence of version acceptance and consent. Encryption in transit, secrets outside Git, logs without PII, backups and tested restoration before production. No real identifiers in fixtures, logs or prompts. Do not cache private documents in service workers. Validate input and file limits; review threats before the pilot.
