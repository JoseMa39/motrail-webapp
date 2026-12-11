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

Accepted decisions originate in the project conversation. Proposals do not authorize purchases or irreversible changes. New ADRs should include context, decision, alternatives, consequences, status and date. Do not change accepted decisions without explicit approval.
