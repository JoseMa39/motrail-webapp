# MotRail frontend

The Spanish (`es-ES`) workshop demo includes a responsive shell, theme selector and the F01 operational dashboard. The dashboard shows workshop counters, work queues, a timeline and quick actions for upcoming features.

## Run locally

Use Node.js 26.15.0 LTS and npm 11.21.3 (bundled with Node). The repository pins Node in `.nvmrc` and uses `package-lock.json` for installs.

```sh
nvm install
nvm use
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). To review navigation, select **Nuevo presupuesto**, go back to **Inicio**, and open **Más** on a narrow screen. Try **Claro**, **Oscuro**, and **Del sistema** in the **Tema** selector.

## Checks

```sh
npm run lint
npm run format:check
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

The locked install, lint, formatting, strict type checking, and production build passed locally on Node 26.15.0. All seven Chromium tests passed. They cover 390, 768, and 1440 px layouts, Spanish date and EUR display, navigation and keyboard operation, theme behavior, and automated accessibility checks in light and dark modes. The GitHub Actions workflow defines PR checks. It has not been run remotely.

## Structure

- `src/components/` holds the shell, theme control, and adapted shadcn/ui primitives.
- `src/features/dashboard/` holds the dashboard and its synthetic data adapter.
- `src/i18n.ts` configures react-i18next with typed keys from `src/locales/es-ES.ts`. Use `useTranslation()` for product copy.
- `src/localization.ts` holds the default locale and shared regional formatters.
- `public/brand/` contains the supplied Brand Kit v2 assets used by the app.
- `tests/` contains the Chromium acceptance checks.

## Design references

- [Brand Kit and shared design guidance](docs/design/brand/README.md) cover the original assets and semantic tokens. [Runtime semantic tokens](src/styles/tokens.css) live in source and are imported by `src/styles.css`.
- [Approved app shell and dashboard reference](docs/design/mockups/F01/DESIGN.md) shows how to apply the shared identity. See [F01.1](docs/features/F01.1.md) for the implementation and visual review results.

## Scope

All dashboard data is synthetic. The quotation action and future sections are placeholders. Theme preference is the only persisted data. F00 includes a web manifest and icons. Offline use and installability have not been verified. See [F00](docs/features/F00.md), [F01](docs/features/F01.md) and [the decision register](docs/DECISIONS.md).
