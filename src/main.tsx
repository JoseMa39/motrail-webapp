import { useTranslation } from 'react-i18next'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { AppShell, destinations } from './components/app-shell'
import { Button, Card } from './components/ui/primitives'
import { Dashboard } from './features/dashboard/dashboard'
import { demoDashboard, demoWorkshop } from './features/dashboard/demo-data'
import './i18n'
import './styles.css'

function Placeholder({
  titleKey,
  missing = false,
}: {
  titleKey:
    | (typeof destinations)[number]['label']
    | 'newQuotation'
    | 'registerVehicle'
    | 'voiceQuotation'
    | 'notFound'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell workshop={demoWorkshop} />}>
          <Route index element={<Dashboard source={demoDashboard} />} />
          {destinations
            .filter(({ path }) => path !== '/')
            .map(({ path, label }) => (
              <Route
                key={path}
                path={path}
                element={<Placeholder titleKey={label} />}
              />
            ))}
          <Route
            path="/presupuestos/nuevo"
            element={<Placeholder titleKey="newQuotation" />}
          />
          <Route
            path="/vehiculos/nuevo"
            element={<Placeholder titleKey="registerVehicle" />}
          />
          <Route
            path="/presupuestos/nuevo/voz"
            element={<Placeholder titleKey="voiceQuotation" />}
          />
          <Route
            path="*"
            element={<Placeholder titleKey="notFound" missing />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
