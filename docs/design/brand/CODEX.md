# Codex instructions

Implement only the approved car and sound wave identity. Use the supplied SVGs without redrawing. For headers without a tagline, use `wordmark-light.svg` or `wordmark-dark.svg`; for compact icons use `symbol-light.svg` or `symbol-dark.svg`. Read DESIGN.md and tokens.json. Accepted stack: React + TypeScript strict + Vite + Tailwind CSS + shadcn/ui. Independent Go/Gin backend, modular monolith with Clean Architecture, PostgreSQL. Do not modify backend in this task. F00 takes precedence over wider design guidance.

1. Copy selected assets to `public/brand/`; configure favicon, apple-touch-icon and manifest without claiming offline support. Use theme-appropriate tagline-free wordmarks and compact mobile symbol.
2. Import tokens.css in global styles. Adapt shadcn roles to the installed Tailwind version; define aliases for background, foreground, card, muted, border, primary, primary-foreground, destructive and ring. Use orange as an accent, not small text on white. Avoid hardcoded component colors.
3. Create responsive AppShell with desktop sidebar, mobile navigation, header, PageHeader, Button, Card, StatusBadge, TextField, EmptyState, ErrorState and LoadingState where in scope. Reuse shadcn primitives and Lucide.
4. Implement workshop dashboard with synthetic fixtures and quotation CTA without inventing a backend. Keep mocks behind an interface for future OpenAPI client replacement.
5. Add interaction states, focus-visible and keyboard navigation. Respect prefers-reduced-motion.
6. Run lint, typecheck, build and existing tests; add navigation and responsive checks at 390/768/1440 px, light/dark themes and axe if available. Report actual results and limitations, never fabricate execution.

Criteria: no horizontal scroll at 390 px, visible CTA, keyboard-accessible navigation, clear states, readable logo, token-derived styles, no paid services or unnecessary dependencies. Deliver incremental changes and document decisions. Follow ADR 010: technical text is in English and all demo UI copy is in Spanish (Spain, `es-ES`), using workshop terminology and regional formatting for dates, numbers and EUR currency. Do not alter original artwork.
