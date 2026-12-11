import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Plus,
  Wrench,
} from 'lucide-react'
import { Badge, Button, Card } from '../../components/ui/primitives'
import {
  formatCurrency,
  formatDate,
  formatNumber,
  messages,
} from '../../localization'
import type { DashboardData, DashboardSource } from './demo-data'

const counters = [
  { key: 'pending', Icon: ClipboardList, color: 'text-warning' },
  { key: 'inRepair', Icon: Wrench, color: 'text-muted-foreground' },
  { key: 'ready', Icon: CheckCircle2, color: 'text-success' },
] as const

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: DashboardData }

export function Dashboard({ source }: { source: DashboardSource }) {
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

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge className="mb-3 bg-card text-muted-foreground">
            <FlaskConical size={14} aria-hidden="true" />
            {messages.demo}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {messages.overview}
          </h1>
          <p className="mt-2 text-muted-foreground">{messages.greeting}</p>
        </div>
        <Button asChild>
          <Link to="/presupuestos/nuevo">
            <Plus size={19} aria-hidden="true" />
            {messages.newQuotation}
          </Link>
        </Button>
      </header>

      {state.status === 'loading' && <p role="status">{messages.loading}</p>}
      {state.status === 'error' && (
        <Card className="space-y-3 p-5">
          <p role="alert">{messages.loadError}</p>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt(attempt + 1)
            }}
          >
            {messages.retry}
          </Button>
        </Card>
      )}
      {state.status === 'ready' && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {counters.map(({ key, Icon, color }) => (
              <Card
                key={key}
                className="flex min-w-0 items-center gap-3 p-4 lg:p-5"
              >
                <span
                  className={`shrink-0 rounded-lg bg-background p-3 ${color}`}
                >
                  <Icon size={22} aria-hidden="true" />
                </span>
                <dl>
                  <dt className="text-sm font-medium text-muted-foreground">
                    {messages[key]}
                  </dt>
                  <dd className="text-2xl font-bold tabular-nums">
                    {formatNumber(state.data.counts[key])}
                  </dd>
                </dl>
              </Card>
            ))}
          </div>

          <Card>
            <section aria-labelledby="activity-heading">
              <h2
                id="activity-heading"
                className="border-b border-border p-5 text-lg font-semibold"
              >
                {messages.recentActivity}
              </h2>
              {state.data.activity.length === 0 ? (
                <p className="p-5 text-muted-foreground">
                  {messages.emptyActivity}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {state.data.activity.map((activity) => (
                    <li
                      key={activity.id}
                      className="grid gap-2 p-5 sm:grid-cols-[1fr_auto] sm:items-center"
                    >
                      <div>
                        <p className="font-semibold">
                          {messages[activity.event]}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {messages[activity.vehicle]}
                        </p>
                      </div>
                      <div className="text-sm sm:text-right">
                        {activity.amount !== undefined && (
                          <p className="font-semibold tabular-nums">
                            {formatCurrency(activity.amount)}
                          </p>
                        )}
                        <time
                          className="text-muted-foreground"
                          dateTime={activity.date}
                        >
                          {formatDate(new Date(activity.date))}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Card>
        </>
      )}
    </div>
  )
}
