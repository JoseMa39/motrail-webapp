# MotRail frontend

The Spanish (`es-ES`) workshop demo includes a responsive shell, theme selector and the F01 operational dashboard. The dashboard shows workshop counters, work queues, and a timeline. F02 adds vehicle management. F03 adds customer management and shared customer–vehicle associations. F04 adds quotation drafts, revisions, change requests, and downloadable PDFs. User-facing content is in Spanish, and browser routes use English.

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

The [F04 validation notes](docs/features/F04.md#verification) record the latest suite results. The GitHub Actions workflow defines PR checks.

## Structure

- `src/app/` holds the Redux Toolkit store, typed hooks, and theme preference.
- `src/components/` holds the shell, theme control, and adapted shadcn/ui primitives.
- `src/features/dashboard/` holds the dashboard and demo quotation and activity projections.
- `src/features/vehicles/` holds the vehicle UI, domain rules, local catalogue, and demo repository.
- `src/features/customers/` holds the customer UI, demo repository, and shared association panel.
- `src/i18n.ts` configures react-i18next with typed keys from `src/locales/es-ES.ts`. Use `useTranslation()` for product copy.
- `src/localization.ts` holds the default locale and shared regional formatters.
- `public/brand/` contains the supplied Brand Kit v2 assets used by the app.
- `src/features/quotations/` holds quotation screens, revision rules, monetary calculations, local persistence, and PDF output.
- `tests/` contains the Chromium acceptance checks.

## Design references

- [Brand Kit and shared design guidance](docs/design/brand/README.md) cover the original assets and semantic tokens. [Runtime semantic tokens](src/styles/tokens.css) live in source and are imported by `src/styles.css`.
- [Approved app shell and dashboard reference](docs/design/mockups/F01/DESIGN.md) shows how to apply the shared identity. See [F01.1](docs/features/F01.1.md) for the implementation and visual review results.

## Scope

All dashboard data is synthetic. Voice-assisted quotations, digital approval and repairs remain future features. The browser stores theme preference and fictional vehicle, customer, association, and quotation changes locally. F00 includes a web manifest and icons. Offline use and installability have not been verified. See [F00](docs/features/F00.md), [F01](docs/features/F01.md), [F02](docs/features/F02.md), [F03](docs/features/F03.md), [F04](docs/features/F04.md), and [the decision register](docs/DECISIONS.md).
