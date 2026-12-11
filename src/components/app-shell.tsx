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

function Brand({ sidebar = false }: { sidebar?: boolean }) {
  return (
    <Link
      to="/"
      className="inline-flex min-h-11 min-w-0 items-center rounded-md"
    >
      {sidebar ? (
        <picture>
          <source media="(max-width: 1023px)" srcSet="/brand/symbol-dark.svg" />
          <img
            className="w-12 max-w-full lg:w-full"
            src="/brand/wordmark-dark.svg"
            alt="MotRail"
          />
        </picture>
      ) : (
        <>
          <img
            className="brand-light w-36 max-w-full"
            src="/brand/wordmark-light.svg"
            alt="MotRail"
          />
          <img
            className="brand-dark w-36 max-w-full"
            src="/brand/wordmark-dark.svg"
            alt="MotRail"
          />
        </>
      )}
    </Link>
  )
}

function Avatar({ operator }: { operator: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-surface font-bold text-neutral"
    >
      {Array.from(operator)[0]}
    </span>
  )
}

function NavigationLink({
  destination,
  sidebar = false,
}: {
  destination: (typeof destinations)[number]
  sidebar?: boolean
}) {
  const { t } = useTranslation()
  const { path, label, Icon } = destination
  return (
    <NavLink
      to={path}
      end={path === '/'}
      className="nav-link"
      title={sidebar ? t(label) : undefined}
    >
      <Icon size={20} aria-hidden="true" />
      <span className={sidebar ? 'sr-only lg:not-sr-only' : undefined}>
        {t(label)}
      </span>
    </NavLink>
  )
}

export function AppShell({
  workshop,
}: {
  workshop: { name: string; operator: string }
}) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const currentDestination = destinations.find(
    ({ path }) =>
      path === pathname || (path !== '/' && pathname.startsWith(path + '/')),
  )
  const settings = destinations[destinations.length - 1]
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
    <div className="min-h-dvh md:grid md:grid-cols-[72px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)]">
      <a href="#main-content" className="skip-link">
        {t('skipNavigation')}
      </a>
      <aside className="desktop-sidebar sticky top-0 hidden h-dvh flex-col gap-3 overflow-y-auto bg-sidebar p-2 text-sidebar-text md:flex lg:px-4 lg:py-5">
        <div className="px-1 lg:px-2">
          <Brand sidebar />
        </div>
        <p className="hidden px-3 pb-2 text-sm text-sidebar-muted lg:block">
          {workshop.name}
        </p>
        <nav
          className="flex min-h-0 flex-1 flex-col gap-1"
          aria-label={t('primaryNavigation')}
        >
          {destinations.slice(0, -1).map((destination) => (
            <NavigationLink
              key={destination.path}
              destination={destination}
              sidebar
            />
          ))}
          <div className="mt-auto pt-3">
            <NavigationLink destination={settings} sidebar />
          </div>
        </nav>
        <div className="flex items-center justify-center gap-3 border-t border-sidebar-border py-3 lg:justify-start lg:px-3">
          <Avatar operator={workshop.operator} />
          <div className="sr-only text-sm lg:not-sr-only">
            <p className="font-semibold">{workshop.operator}</p>
            <p className="text-sidebar-muted">{t('myWorkshop')}</p>
          </div>
        </div>
      </aside>

      <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="sticky top-0 z-10 flex min-h-15 items-center justify-between gap-2 border-b border-border bg-card px-4 md:static md:min-h-16 md:px-6 lg:px-8">
          <div className="min-w-0 md:hidden">
            <Brand />
          </div>
          <p className="hidden min-w-0 text-sm text-muted-foreground md:block">
            {t('myWorkshop')}
            {currentDestination && (
              <>
                {' '}
                <span aria-hidden="true">/</span> {t(currentDestination.label)}
              </>
            )}
          </p>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground md:inline">
              {t('demo')}
            </span>
            <ThemeControl />
            <span className="inline-flex" title={workshop.operator}>
              <Avatar operator={workshop.operator} />
              <span className="sr-only">{workshop.operator}</span>
            </span>
          </div>
        </header>
        <main
          className="mx-auto max-w-[1264px] scroll-mt-16 px-4 pt-4.5 pb-6 md:p-6 lg:p-8"
          ref={main}
          id="main-content"
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>

      <nav
        className="mobile-nav fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-border bg-card md:hidden"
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
