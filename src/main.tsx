import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { AppShell, destinations } from './components/app-shell'
import { Button, Card } from './components/ui/primitives'
import { Dashboard } from './features/dashboard/dashboard'
import { demoDashboard } from './features/dashboard/demo-data'
import { messages } from './localization'
import './styles.css'

function Placeholder({
  title,
  missing = false,
}: {
  title: string
  missing?: boolean
}) {
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <Card className="space-y-4 p-5">
        {!missing && (
          <h2 className="text-lg font-semibold">{messages.comingSoon}</h2>
        )}
        <p className="text-muted-foreground">
          {missing ? messages.notFoundDescription : messages.unavailable}
        </p>
        <Button asChild variant="outline">
          <Link to="/">{messages.backHome}</Link>
        </Button>
      </Card>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard source={demoDashboard} />} />
          {destinations
            .filter(({ path }) => path !== '/')
            .map(({ path, label }) => (
              <Route
                key={path}
                path={path}
                element={<Placeholder title={messages[label]} />}
              />
            ))}
          <Route
            path="/presupuestos/nuevo"
            element={<Placeholder title={messages.newQuotation} />}
          />
          <Route
            path="*"
            element={<Placeholder title={messages.notFound} missing />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
