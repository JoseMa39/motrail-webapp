# Decision register
| ADR | Status | Decision / rationale |
|---|---|---|
| 001 | Accepted | VS Code + Codex + GitHub: leverage existing tools |
| 002 | Accepted | React/TS/Vite/Tailwind/shadcn: independent low-cost web SPA |
| 003 | Accepted | Go/Gin: existing experience, operational simplicity |
| 004 | Accepted | Clean Architecture modular monolith + external workers: reduce distributed complexity; supersedes initial microservices proposal |
| 005 | Accepted | PostgreSQL/JSONB/pgx/sqlc without ORM: integrity and flexibility |
| 006 | Accepted | MotRail, car + sound wave; Brand Kit v2 as visual reference |
| 007 | Accepted | Feature-driven development, frontend first, visible increments |
| 008 | Proposed | Two private repositories, backend deferred |
| 009 | Proposed | REST/OpenAPI, pnpm, Goose migrations, Docker Compose |
| 010 | Accepted | English for source code, identifiers, comments, technical documentation, tests, API contracts, commit messages, pull requests and technical communication. Spanish (Spain, `es-ES`) is the only initial product locale. Use workshop terminology from Spain for all user-facing content and Spanish regional formatting for dates, numbers and EUR currency. Keep the frontend extensible for additional locales. |
| 011 | Accepted | Use a versioned local repository for fictional workshop vehicles and share it with dashboard projections. |
| 012 | Accepted | Store fictional customers and their workshop-vehicle links together. Enforce link and primary-contact rules through one repository. |
| 013 | Accepted | Use immutable finalized quotation snapshots, integer monetary calculations and explicit revision transitions in the local demo. Generate downloadable A4 documents locally. |
| 014 | Accepted | Use English browser routes, entity fields, stored statuses and API endpoints. Use Spanish for user-facing content through internationalization. |

| 015 | Accepted | Use Redux Toolkit and React Redux for shared client-side state. Keep persisted domain records in feature repositories. |


### ADR 011 — Vehicle demo persistence

**Date:** 2026-12-11. **Status:** Accepted for F02.

The frontend demo needs vehicle changes to survive reloads and remain consistent with the dashboard. Use an asynchronous vehicle repository backed by one validated browser storage snapshot for the fictional workshop. Keep the vehicle UUID independent of registration and VIN, and keep archiving on the workshop relationship.

In-memory fixtures alone would lose changes on reload. IndexedDB and a backend would add complexity beyond the scope of this small, single-workshop demo. The versioned snapshot is easy to replace with an HTTP adapter. It provides browser-local persistence and has no transactional coordination across tabs. An invalid or unavailable store leaves a visibly temporary session.


### ADR 012 — Customer and workshop-vehicle associations

**Date:** 2026-12-11. **Status:** Accepted for F03.

Customer and vehicle details both manage the same contact relationships. Store customer records and links in one versioned workshop snapshot and reference F02 by workshop relationship ID. Keep association and primary-contact changes in a single repository write. Retain removed links with a timestamp and release a primary designation when archiving a customer.

Embedding contacts in vehicle records would duplicate customer data across screens. Separate customer and link snapshots would complicate a single primary-contact update. The chosen repository validates workshop scope against F02. The local demo has no production authorization or cross-tab transaction coordination. Contextual record creation and association remain separate operations with explicit partial-success feedback.


### ADR 013 — Quotation revisions and documents

**Date:** 2026-12-11. **Status:** Accepted for F04.

Workshops need an exact record of each quotation as issued. A versioned local repository stores drafts, finalized snapshots and lifecycle history. A shared calculator allocates discounts in cents and computes VAT by rate. The A4 PDF is generated client-side with lazy-loaded jsPDF from the saved snapshot. Browser printing alone does not provide the requested direct download. Generic workflow engines and versioning services add no value to this local scope.

### ADR 014 — English technical routes

**Date:** 2026-12-11. **Status:** Accepted for F04.

Use English canonical browser paths and query parameters, alongside English entity fields, statuses and future API endpoints. Spanish remains the product locale through i18next. Redirect the existing Spanish browser URLs, including their contextual query parameters, to retain existing links.

### ADR 015 — Shared client-side state

**Date:** 2026-12-11. **Status:** Accepted.

Provide a typed application store for workflows that need coordination across routes. Redux Toolkit and React Redux supply the store, Provider and typed hooks. The existing theme preference is the initial shared slice. Local React state remains appropriate for forms and filters, and feature repositories continue to own persisted records. A context-only approach could support isolated preferences, but would leave store conventions to later features.

Accepted decisions originate in the project conversation. Proposals do not authorize purchases or irreversible changes. New ADRs should include context, decision, alternatives, consequences, status and date. Do not change accepted decisions without explicit approval.
