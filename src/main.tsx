import { useTranslation } from 'react-i18next'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createBrowserRouter,
  createRoutesFromElements,
  Link,
  Outlet,
  Route,
  RouterProvider,
} from 'react-router'
import { Provider } from 'react-redux'
import { store } from './app/store'
import { connectThemePreference } from './app/theme-preference'
import { LegacyRoute, legacySections } from './components/legacy-route'
import { AppShell, destinations } from './components/app-shell'
import { Button, Card } from './components/ui/primitives'
import { demoWorkshop } from './demo-workshop'
import './i18n'
import './styles.css'

const DashboardRoute = lazy(async () => {
  const [{ Dashboard }, { demoDashboard }] = await Promise.all([
    import('./features/dashboard/dashboard'),
    import('./features/dashboard/demo-data'),
  ])
  return { default: () => <Dashboard source={demoDashboard} /> }
})

const VehicleList = lazy(async () => ({
  default: (await import('./features/vehicles/vehicle-list')).VehicleList,
}))
const VehicleForm = lazy(async () => ({
  default: (await import('./features/vehicles/vehicle-form')).VehicleForm,
}))
const VehicleDetails = lazy(async () => ({
  default: (await import('./features/vehicles/vehicle-details')).VehicleDetails,
}))

const CustomerList = lazy(async () => ({
  default: (await import('./features/customers/customer-list')).CustomerList,
}))
const CustomerForm = lazy(async () => ({
  default: (await import('./features/customers/customer-form')).CustomerForm,
}))
const CustomerDetails = lazy(async () => ({
  default: (await import('./features/customers/customer-details'))
    .CustomerDetails,
}))

const QuotationList = lazy(async () => ({
  default: (await import('./features/quotations/quotation-list')).QuotationList,
}))
const QuotationEditor = lazy(async () => ({
  default: (await import('./features/quotations/quotation-editor'))
    .QuotationEditor,
}))
const QuotationDetails = lazy(async () => ({
  default: (await import('./features/quotations/quotation-details'))
    .QuotationDetails,
}))
const QuotationPreview = lazy(async () => ({
  default: (await import('./features/quotations/quotation-preview'))
    .QuotationPreview,
}))

function DashboardLoading() {
  const { t } = useTranslation()
  return <p role="status">{t('loading')}</p>
}

function DirectoryRouteBoundary({
  directory,
}: {
  directory: 'vehicles' | 'customers' | 'quotations'
}) {
  const { t } = useTranslation()
  return (
    <Suspense
      fallback={
        <p role="status">
          {t(
            directory === 'vehicles'
              ? 'vehiclesLoading'
              : directory === 'customers'
                ? 'customersLoading'
                : 'quotationLoading',
          )}
        </p>
      }
    >
      <Outlet />
    </Suspense>
  )
}

function Placeholder({
  titleKey,
  missing = false,
}: {
  titleKey:
    (typeof destinations)[number]['label'] | 'voiceQuotation' | 'notFound'
  missing?: boolean
}) {
  const { t } = useTranslation()

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">{t(titleKey)}</h1>
      <Card className="space-y-4 p-5">
        {!missing && (
          <h2 className="text-lg font-semibold">{t('comingSoon')}</h2>
        )}
        <p className="text-muted-foreground">
          {missing ? t('notFoundDescription') : t('unavailable')}
        </p>
        <Button asChild variant="outline">
          <Link to="/">{t('backHome')}</Link>
        </Button>
      </Card>
    </div>
  )
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppShell workshop={demoWorkshop} />}>
      <Route
        index
        element={
          <Suspense fallback={<DashboardLoading />}>
            <DashboardRoute />
          </Suspense>
        }
      />
      {destinations
        .filter(
          ({ path }) =>
            path !== '/' &&
            path !== '/vehicles' &&
            path !== '/customers' &&
            path !== '/quotations',
        )
        .map(({ path, label }) => (
          <Route
            key={path}
            path={path}
            element={<Placeholder titleKey={label} />}
          />
        ))}
      {legacySections.map((section) => (
        <Route
          key={section}
          path={`/${section}/*`}
          element={<LegacyRoute section={section} />}
        />
      ))}
      <Route element={<DirectoryRouteBoundary directory="quotations" />}>
        <Route path="/quotations" element={<QuotationList />} />
        <Route path="/quotations/new" element={<QuotationEditor />} />
        <Route path="/quotations/:revisionId" element={<QuotationDetails />} />
        <Route
          path="/quotations/:revisionId/edit"
          element={<QuotationEditor />}
        />
        <Route
          path="/quotations/:revisionId/preview"
          element={<QuotationPreview />}
        />
      </Route>
      <Route element={<DirectoryRouteBoundary directory="vehicles" />}>
        <Route path="/vehicles" element={<VehicleList />} />
        <Route path="/vehicles/new" element={<VehicleForm />} />
        <Route path="/vehicles/:vehicleId" element={<VehicleDetails />} />
        <Route
          path="/vehicles/:vehicleId/edit"
          element={<VehicleForm editing />}
        />
      </Route>
      <Route element={<DirectoryRouteBoundary directory="customers" />}>
        <Route path="/customers" element={<CustomerList />} />
        <Route path="/customers/new" element={<CustomerForm />} />
        <Route path="/customers/:customerId" element={<CustomerDetails />} />
        <Route
          path="/customers/:customerId/edit"
          element={<CustomerForm editing />}
        />
      </Route>
      <Route
        path="/quotations/new/voice"
        element={<Placeholder titleKey="voiceQuotation" />}
      />
      <Route path="*" element={<Placeholder titleKey="notFound" missing />} />
    </Route>,
  ),
)
const disconnectThemePreference = connectThemePreference(store)
if (import.meta.hot) import.meta.hot.dispose(disconnectThemePreference)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
