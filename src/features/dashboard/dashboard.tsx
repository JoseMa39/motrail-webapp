import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  CarFront,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mic,
  Plus,
  Send,
  Wrench,
} from 'lucide-react'
import { Badge, Button, Card } from '../../components/ui/primitives'
import {
  formatCurrency,
  formatNumber,
  formatTimestamp,
} from '../../localization'
import { newestFirst } from './demo-data'
import type { DashboardData, DashboardSource } from './demo-data'

const activityStyles = {
  vehicleReady: {
    Icon: CheckCircle2,
    color: 'bg-success-surface text-success',
  },
  quotationSent: { Icon: Send, color: 'bg-warning-surface text-warning' },
  repairStarted: { Icon: Wrench, color: 'bg-progress-surface text-progress' },
  CHANGES_REQUESTED: {
    Icon: ClipboardList,
    color: 'bg-warning-surface text-warning',
  },
  quotationApproved: {
    Icon: ClipboardList,
    color: 'bg-success-surface text-success',
  },
} as const

const quickActions = [
  { path: '/quotations/new', label: 'newQuotation', Icon: Plus },
  { path: '/vehicles/new', label: 'registerVehicle', Icon: CarFront },
  { path: '/quotations/new/voice', label: 'voiceQuotation', Icon: Mic },
] as const

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: DashboardData }

function Timestamp({ value }: { value: string }) {
  return (
    <time className="text-xs text-muted-foreground" dateTime={value}>
      {formatTimestamp(new Date(value))}
    </time>
  )
}

type QueueItem = {
  id: string
  vehicle: { model: string; reference: string }
  timestamp: string
  reference?: string
  amount?: number
  status?: 'PENDING' | 'CHANGES_REQUESTED' | 'ACCEPTED'
}

function WorkQueue({
  label,
  status,
  empty,
  items,
  limit,
  grouped = false,
}: {
  label: 'quotationAwaitingApproval' | 'readyVehicles' | 'approvedQuotations'
  status: 'PENDING' | 'readyForCollection' | 'ACCEPTED'
  empty: 'emptyAwaitingApproval' | 'emptyReady' | 'emptyApproved'
  items: QueueItem[]
  limit?: number
  grouped?: boolean
}) {
  const { t } = useTranslation()

  return (
    <section aria-labelledby={label}>
      <h2
        id={label}
        className={
          grouped
            ? 'sr-only'
            : 'border-b border-border px-3 py-3 text-sm font-bold md:px-4 md:py-4'
        }
      >
        {t(label)}
      </h2>
      {items.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground sm:p-5">{t(empty)}</p>
      ) : (
        <ul className="divide-y divide-border">
          {newestFirst(items)
            .slice(0, limit)
            .map((item) => (
              <li
                key={item.id}
                className="mx-3 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2 gap-y-1 py-3 md:mx-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-3"
              >
                <span className="grid size-7 place-items-center rounded-lg bg-background text-muted-foreground md:size-9">
                  <CarFront size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">
                    {item.vehicle.model}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{item.vehicle.reference}</span>
                    {item.reference && (
                      <Link
                        className="inline-flex min-h-11 items-center underline"
                        to={`/quotations/${item.id}`}
                      >
                        {item.reference}
                      </Link>
                    )}
                  </p>
                  <Badge
                    className="mt-1"
                    tone={
                      (item.status ?? status) === 'PENDING' ||
                      item.status === 'CHANGES_REQUESTED'
                        ? 'warning'
                        : 'success'
                    }
                  >
                    {t(item.status ?? status)}
                  </Badge>
                </div>
                <div className="col-start-2 flex flex-wrap items-baseline gap-x-3 md:col-start-3 md:grid md:justify-items-end md:gap-y-1">
                  {item.amount !== undefined && (
                    <p className="text-sm font-semibold tabular-nums">
                      {formatCurrency(item.amount)}
                    </p>
                  )}
                  <Timestamp value={item.timestamp} />
                </div>
              </li>
            ))}
        </ul>
      )}
    </section>
  )
}

function WorkshopOverview({
  data,
  actions,
}: {
  data: DashboardData
  actions: ReactNode
}) {
  const { t } = useTranslation()
  const pending = data.quotations.filter(
    ({ status }) => status === 'PENDING' || status === 'CHANGES_REQUESTED',
  )
  const approved = data.quotations.filter(({ status }) => status === 'ACCEPTED')
  const ready = data.activeVehicles.filter(({ status }) => status === 'ready')
  const inRepair = data.activeVehicles.filter(
    ({ status }) => status === 'inRepair',
  )
  const counters = [
    {
      label: 'approvalMetric',
      count: pending.length,
      Icon: Clock3,
      color: 'bg-warning-surface text-warning',
    },
    {
      label: 'inRepair',
      count: inRepair.length,
      Icon: Wrench,
      color: 'bg-progress-surface text-progress',
    },
    {
      label: 'ready',
      count: ready.length,
      Icon: CheckCircle2,
      color: 'bg-success-surface text-success',
    },
    {
      label: 'activeVehicles',
      count: data.activeVehicles.length,
      Icon: CarFront,
      color: 'bg-neutral-surface text-neutral',
    },
  ] as const

  return (
    <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        {counters.map(({ label, count, Icon, color }) => (
          <Card
            key={label}
            className="min-h-19 min-w-0 p-2.5 lg:min-h-25 lg:px-4 lg:py-3.5"
          >
            <dl className="flex min-w-0 flex-col-reverse gap-1.5">
              <dt className="break-words text-xs font-medium text-muted-foreground lg:text-sm">
                {t(label)}
              </dt>
              <dd className="flex items-center gap-2 text-2xl leading-none font-bold tabular-nums lg:text-[1.75rem]">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-lg lg:size-9 ${color}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                {formatNumber(count)}
              </dd>
            </dl>
          </Card>
        ))}
      </div>
      {actions}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-4">
        <div className="grid min-w-0 gap-3 xl:gap-4">
          <Card>
            <section aria-labelledby="attention-heading">
              <h2
                id="attention-heading"
                className="border-b border-border px-3 py-3 text-sm font-bold md:px-4 md:py-4"
              >
                {t('needsAttention')}
              </h2>
              <WorkQueue
                label="quotationAwaitingApproval"
                status="PENDING"
                empty="emptyAwaitingApproval"
                items={pending}
                grouped
              />
              <div className="mx-3 border-t border-border md:mx-4" />
              <WorkQueue
                label="readyVehicles"
                status="readyForCollection"
                empty="emptyReady"
                items={ready.map((item) => ({ ...item, status: undefined }))}
                grouped
              />
            </section>
          </Card>
          <Card>
            <WorkQueue
              label="approvedQuotations"
              status="ACCEPTED"
              empty="emptyApproved"
              items={approved}
              limit={3}
            />
          </Card>
        </div>
        <Card>
          <section aria-labelledby="activity-heading">
            <h2
              id="activity-heading"
              className="border-b border-border px-3 py-3 text-sm font-bold md:px-4 md:py-4"
            >
              {t('recentActivity')}
            </h2>
            {data.activity.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground sm:p-5">
                {t('emptyActivity')}
              </p>
            ) : (
              <ol className="divide-y divide-border">
                {newestFirst(data.activity).map((event) => {
                  const { Icon, color } = activityStyles[event.event]
                  return (
                    <li
                      key={event.id}
                      className="mx-3 flex gap-3 py-3 md:mx-4 md:py-4"
                    >
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-lg ${color}`}
                      >
                        <Icon aria-hidden="true" size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {event.quotationId ? (
                            <Link
                              className="underline"
                              to={`/quotations/${event.quotationId}`}
                            >
                              {t(event.event)}
                            </Link>
                          ) : (
                            t(event.event)
                          )}
                        </p>
                        <p className="my-1 break-words text-sm text-muted-foreground">
                          {event.vehicle.model} · {event.vehicle.reference}
                        </p>
                        <Timestamp value={event.timestamp} />
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        </Card>
      </div>
    </>
  )
}

export function Dashboard({ source }: { source: DashboardSource }) {
  const { t } = useTranslation()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await source.load()
        if (active) setState({ status: 'ready', data })
      } catch {
        if (active) setState({ status: 'error' })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [source, attempt])

  const actions = (
    <section aria-labelledby="quick-actions">
      <h2 id="quick-actions" className="sr-only">
        {t('quickActions')}
      </h2>
      <ul className="grid grid-cols-2 gap-2">
        {quickActions.map(({ path, label, Icon }, index) => (
          <li
            key={path}
            className={index === 0 ? 'col-span-2 min-w-0' : 'min-w-0'}
          >
            <Button
              asChild
              variant={index === 0 ? 'primary' : 'outline'}
              className="w-full px-2 py-2 text-left text-xs whitespace-normal [overflow-wrap:anywhere] sm:text-sm"
            >
              <Link to={path}>
                <Icon
                  size={18}
                  className={
                    label === 'voiceQuotation'
                      ? 'shrink-0 text-voice'
                      : 'shrink-0'
                  }
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block leading-tight">{t(label)}</span>
                  {label === 'voiceQuotation' && (
                    <span className="block text-xs font-normal">
                      {t('comingSoon')}
                    </span>
                  )}
                </span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <div className="space-y-3 md:space-y-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {state.status === 'ready' && (
            <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
              {state.data.workshop.name}
            </p>
          )}
          <h1 className="mt-1 text-[1.5625rem] leading-tight font-bold tracking-tight lg:text-[2rem]">
            {state.status === 'ready'
              ? t('greeting', { name: state.data.workshop.operator })
              : t('overview')}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground md:text-sm">
            {t('dashboardIntro')}
          </p>
        </div>
        <Badge
          className="shrink-0 text-muted-foreground md:hidden"
          aria-label={t('demo')}
        >
          {t('shortDemo')}
        </Badge>
      </header>
      {state.status !== 'ready' && actions}
      {state.status === 'loading' && <p role="status">{t('loading')}</p>}
      {state.status === 'error' && (
        <Card className="space-y-3 p-5">
          <p role="alert">{t('loadError')}</p>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((previous) => previous + 1)
            }}
          >
            {t('retry')}
          </Button>
        </Card>
      )}
      {state.status === 'ready' && (
        <WorkshopOverview data={state.data} actions={actions} />
      )}
    </div>
  )
}
