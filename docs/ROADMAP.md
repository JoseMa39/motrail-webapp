# Roadmap — incremental proposal
F00 is the first task; the remaining features have not been approved in detail. All statuses: pending.

| ID | Feature | Observable outcome |
|---|---|---|
| F00 | Foundation | Responsive shell, theme, navigation and demo dashboard |
| F01 | Dashboard | Activity and operational statuses with fixtures and UX states |
| F02 | Vehicles | Manual registration and search; camera later |
| F03 | Customers | Contacts and authorized vehicle associations |
| F04 | Quotations | Create/edit line items, totals and versions |
| F05 | AI-assisted quotation | Dictation/photos, mandatory human review |
| F06 | Customer approval | Limited public view, version approval/rejection, separate consent |
| F07 | WhatsApp | Share link; official automation after onboarding and cost validation |
| F08 | Repairs | Track and close completed work |
| F09 | History | Authorized records with provenance and evidence levels |
| F10 | Owner portal | Private access and owner authorization |
| F11 | Passport | Share report, explicit coverage and validated monetization |

## Workflow
Define feature and acceptance criteria → design UX → frontend with mocks → visual review → API contract → backend and persistence → integration and tests → demo. Do not implement all features simultaneously. When real data is introduced, authentication, tenant isolation and security are blockers, not optional later tasks. Each feature has a specification and a small PR. Validate early with workshops, even using a mock demo; do not confuse a demo with commercial traction.
