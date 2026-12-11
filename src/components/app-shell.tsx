import { useTranslation } from 'react-i18next'
import { useEffect, useRef } from 'react'
import {
  CarFront,
  Ellipsis,
  FileText,
  History,
  LayoutDashboard,
  Settings,
  Users,
  Wrench,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { DropdownMenu } from 'radix-ui'
import { ThemeControl } from './theme'

export const destinations = [
  { path: '/', label: 'home', Icon: LayoutDashboard },
  { path: '/vehiculos', label: 'vehicles', Icon: CarFront },
  { path: '/presupuestos', label: 'quotations', Icon: FileText },
  { path: '/clientes', label: 'customers', Icon: Users },
  { path: '/reparaciones', label: 'repairs', Icon: Wrench },
  { path: '/historial', label: 'history', Icon: History },
  { path: '/ajustes', label: 'settings', Icon: Settings },
] as const

const mobilePrimary = destinations.slice(0, 3)
const mobileAdditional = destinations.slice(3)

function Brand({ compact = false }: { compact?: boolean }) {
  const name = compact ? 'symbol' : 'wordmark'
  return (
    <Link to="/" className="inline-flex min-h-11 items-center rounded-md">
      <img
        className="brand-light"
        src={`/brand/${name}-light.svg`}
        alt="MotRail"
      />
      <img
        className="brand-dark"
        src={`/brand/${name}-dark.svg`}
        alt="MotRail"
      />
    </Link>
  )
}

function NavigationLink({
  destination,
}: {
  destination: (typeof destinations)[number]
}) {
  const { t } = useTranslation()
  const { path, label, Icon } = destination
  return (
    <NavLink to={path} end={path === '/'} className="nav-link">
      <Icon size={20} aria-hidden="true" />
      <span>{t(label)}</span>
    </NavLink>
  )
}

export function AppShell() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)
  const moreActive = mobileAdditional.some(({ path }) => pathname === path)

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      main.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [pathname])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <a href="#main-content" className="skip-link">
        {t('skipNavigation')}
      </a>
      <aside className="desktop-sidebar sticky top-0 hidden h-dvh flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-2">
          <Brand />
        </div>
        <nav className="space-y-1 p-3" aria-label={t('primaryNavigation')}>
          {destinations.map((destination) => (
            <NavigationLink key={destination.path} destination={destination} />
          ))}
        </nav>
      </aside>

      <div className="min-w-0 pb-20 lg:pb-0">
        <header className="flex min-h-14 items-center justify-between border-b border-border bg-card px-4 lg:min-h-16 lg:justify-end lg:px-8">
          <div className="mobile-brand lg:hidden">
            <Brand compact />
          </div>
          <ThemeControl />
        </header>
        <main
          className="mx-auto max-w-[1440px] px-4 py-6 lg:p-8"
          ref={main}
          id="main-content"
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>

      <nav
        className="mobile-nav fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-border bg-card lg:hidden"
        aria-label={t('primaryNavigation')}
      >
        {mobilePrimary.map((destination) => (
          <NavigationLink key={destination.path} destination={destination} />
        ))}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            className="nav-link"
            data-current={moreActive || undefined}
          >
            <Ellipsis size={20} aria-hidden="true" />
            <span>{t('more')}</span>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="top"
              align="end"
              sideOffset={8}
              collisionPadding={12}
              aria-label={t('additionalNavigation')}
              onCloseAutoFocus={(event) => {
                if (document.activeElement === main.current)
                  event.preventDefault()
              }}
              className="z-20 min-w-48 rounded-lg border border-border bg-card p-1 shadow-lg"
            >
              {mobileAdditional.map(({ path, label, Icon }) => (
                <DropdownMenu.Item key={path} asChild>
                  <NavLink to={path} className="menu-link">
                    <Icon size={19} aria-hidden="true" />
                    {t(label)}
                  </NavLink>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </nav>
    </div>
  )
}
