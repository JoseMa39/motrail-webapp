# Codex instructions

Implement only the approved car and sound wave identity. Use the supplied SVGs without redrawing. For headers without a tagline, use `wordmark-light.svg` or `wordmark-dark.svg`; for compact icons use `symbol-light.svg` or `symbol-dark.svg`. Read [the brand guidelines](DESIGN.md) and the [approved F01.1 visual direction](../mockups/F01/DESIGN.md). Accepted stack: React + TypeScript strict + Vite + Tailwind CSS + shadcn/ui. Independent Go/Gin backend, modular monolith with Clean Architecture, PostgreSQL. Do not modify backend in this task. Use the relevant feature specification to determine implementation scope.

1. Copy selected assets to `public/brand/`; configure favicon, apple-touch-icon and manifest without claiming offline support. Use the dark-background wordmark on the navy sidebar, the compact symbol on the tablet rail, and the theme-appropriate wordmark in the mobile header.
2. Use [the runtime tokens](../../../src/styles/tokens.css) imported by [the global stylesheet](../../../src/styles.css). Adapt shadcn roles to the installed Tailwind version; define aliases for background, foreground, card, muted, border, primary, primary-foreground, destructive and ring. Use the shared orange primary action with dark text and a navy sidebar, following the F01.1 visual direction. Avoid hardcoded component colors.
3. Reuse the responsive AppShell, existing UI primitives and Lucide icons. Add accessible feature-specific components and loading, empty and error states where required.
4. Keep synthetic fixtures behind adapters and use existing placeholder routes for unavailable workflows.
5. Add interaction states, focus-visible and keyboard navigation. Respect prefers-reduced-motion.
6. Run lint, typecheck, build and existing tests; add navigation and responsive checks at 390/768/1440 px, light/dark themes and axe if available. Report actual results and limitations, never fabricate execution.

Criteria: no horizontal scroll at 390 px, visible CTA, keyboard-accessible navigation, clear states, readable logo, token-derived styles, no paid services or unnecessary dependencies. Deliver incremental changes and document decisions. Follow ADR 010: technical text is in English and all demo UI copy is in Spanish (Spain, `es-ES`), using workshop terminology and regional formatting for dates, numbers and EUR currency. Do not alter original artwork.
