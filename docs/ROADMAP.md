# Roadmap — incremental proposal
F00, F01 and F01.1 are complete. F02, F03 and F04 are implemented and verified for the local demo. F05 onward remains proposed.

| ID | Feature | Observable outcome |
|---|---|---|
| F00 | Foundation | Responsive shell, theme, navigation and demo dashboard |
| F01 | Dashboard | Activity and operational statuses with fixtures and UX states |
| F01.1 | Visual refinement | Shared navigation, theme tokens and dashboard refinements |
| [F02](features/F02.md) | Vehicles | Search, manual registration, editing, mileage history, archive and restore with local demo persistence |
| [F03](features/F03.md) | Customers | Search, registration, editing, archive and restore, and shared customer–vehicle associations with one primary contact |
| [F04](features/F04.md) | Quotations | Drafts, deterministic totals, immutable revisions, manual responses and change requests, and downloadable PDFs |
| F05 | AI-assisted quotation | Dictation/photos, mandatory human review |
| F06 | Customer approval | Limited public view, version approval/rejection, separate consent |
| F07 | WhatsApp | Share link; official automation after onboarding and cost validation |
| F08 | Repairs | Track and close completed work |
| F09 | History | Authorized records with provenance and evidence levels |
| F10 | Owner portal | Private access and owner authorization |
| F11 | Passport | Share report, explicit coverage and validated monetization |

## Workflow
Define feature and acceptance criteria → design UX → frontend with mocks → visual review → API contract → backend and persistence → integration and tests → demo. Do not implement all features simultaneously. When real data is introduced, authentication, tenant isolation and security are blockers, not optional later tasks. Each feature has a specification and a small PR. Validate early with workshops, even using a mock demo; do not confuse a demo with commercial traction.
