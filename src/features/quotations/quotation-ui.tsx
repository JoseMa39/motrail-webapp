import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { formatCurrency, formatDate, formatNumber } from '../../localization'
import { customerRepository } from '../customers/repository'
import { vehicleLabel } from '../customers/customer-ui'
import { draftAmounts, effectiveRevisions } from './domain'
import type { Revision, Status } from './domain'
import type { QuotationTotals } from './money'
import { quotationRepository } from './repository'
import type { QuotationSnapshot } from './repository'

export const euro = (cents: number) => formatCurrency(cents / 100)
export const percentage = (bps: number) => formatNumber(bps / 100)
export const dayLabel = (iso: string) =>
  formatDate(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso))

export type DirectorySnapshot = Awaited<
  ReturnType<typeof customerRepository.load>
>
type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; quotes: QuotationSnapshot; directory: DirectorySnapshot }

export function useQuotations() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    let pending = false
    async function load() {
      if (pending) return
      pending = true
      try {
        const [quotes, directory] = await Promise.all([
          quotationRepository.load(),
          customerRepository.load(),
        ])
        if (active) setState({ kind: 'ready', quotes, directory })
      } catch {
        if (active) setState({ kind: 'error' })
      } finally {
        pending = false
      }
    }
    void load()
    const timer = window.setInterval(() => void load(), 60_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [attempt])
  return { state, reload: () => setAttempt((value) => value + 1) }
}

export function QuotationLoad({
  state,
  retry,
}: {
  state: Exclude<State, { kind: 'ready' }>
  retry: () => void
}) {
  const { t } = useTranslation()
  if (state.kind === 'loading')
    return <p role="status">{t('quotationLoading')}</p>
  return (
    <Card className="space-y-3 p-4">
      <p role="alert">{t('quotationLoadError')}</p>
      <Button type="button" onClick={retry}>
        {t('retry')}
      </Button>
    </Card>
  )
}

export function BackToQuotations() {
  const { t } = useTranslation()
  return (
    <Button asChild variant="outline">
      <Link to="/quotations">{t('backToQuotations')}</Link>
    </Button>
  )
}

export function MissingQuotation() {
  const { t } = useTranslation()
  return (
    <Card className="space-y-3 p-4">
      <h1 className="text-xl font-bold">{t('quotationMissing')}</h1>
      <BackToQuotations />
    </Card>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useTranslation()
  return (
    <Badge
      tone={
        status === 'ACCEPTED'
          ? 'success'
          : status === 'PENDING' || status === 'CHANGES_REQUESTED'
            ? 'warning'
            : undefined
      }
      className={
        status === 'REJECTED' || status === 'CANCELLED'
          ? 'text-destructive'
          : undefined
      }
    >
      {t(status)}
    </Badge>
  )
}

export function quoteIdentity(
  revision: Revision,
  directory: DirectorySnapshot,
) {
  const vehicle = directory.vehicles.find(
    ({ workshop }) => workshop.id === revision.content.workshopVehicleId,
  )
  const customer = directory.customers.find(
    ({ id }) => id === revision.content.customerId,
  )
  const snapshot = revision.snapshot
  return {
    vehicle,
    customer,
    vehicleText: snapshot
      ? `${snapshot.vehicle.name} · ${snapshot.vehicle.plate}`
      : vehicle
        ? vehicleLabel(vehicle)
        : '',
    customerText: snapshot?.customer.name ?? customer?.name ?? '',
    total:
      snapshot?.totals.totalCents ??
      draftAmounts(revision.content)?.totals.totalCents,
    date: snapshot?.issuedAt ?? revision.createdAt,
  }
}

export function Totals({
  totals,
  discountBps,
}: {
  totals?: QuotationTotals
  discountBps?: number
}) {
  const { t } = useTranslation()
  if (!totals)
    return (
      <p className="text-sm text-muted-foreground">{t('amountUnavailable')}</p>
    )
  return (
    <dl className="space-y-2 text-sm tabular-nums">
      <div className="flex justify-between gap-3">
        <dt>{t('subtotal')}</dt>
        <dd>{euro(totals.subtotalCents)}</dd>
      </div>
      {(discountBps ?? 0) > 0 && (
        <div className="flex justify-between gap-3">
          <dt>
            {t('quotationDiscount')} ({percentage(discountBps ?? 0)} %)
          </dt>
          <dd>−{euro(totals.discountCents)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-3">
        <dt>{t('taxableBase')}</dt>
        <dd>{euro(totals.baseCents)}</dd>
      </div>
      {totals.taxes.map(({ rateBps, baseCents, taxCents }) => (
        <div className="flex justify-between gap-3" key={rateBps}>
          <dt>
            {t('vatLabel', { rate: percentage(rateBps) })}{' '}
            <span className="text-muted-foreground">({euro(baseCents)})</span>
          </dt>
          <dd>{euro(taxCents)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-border pt-3 font-bold">
        <dt>{t('quotationTotal')}</dt>
        <dd>{euro(totals.totalCents)}</dd>
      </div>
    </dl>
  )
}

export function RelatedQuotations({
  customerId,
  vehicleId,
  available = true,
}: {
  customerId?: string
  vehicleId?: string
  available?: boolean
}) {
  const { t } = useTranslation()
  const { state, reload } = useQuotations()
  const query = customerId
    ? `customerId=${encodeURIComponent(customerId)}`
    : `vehicleId=${encodeURIComponent(vehicleId ?? '')}`
  const rows =
    state.kind === 'ready'
      ? effectiveRevisions(state.quotes.revisions).filter((revision) =>
          customerId
            ? revision.content.customerId === customerId
            : revision.content.workshopVehicleId === vehicleId,
        )
      : []
  return (
    <Card>
      <section aria-labelledby="related-quotations" className="space-y-3 p-4">
        <h2 id="related-quotations" className="font-semibold">
          {t('relatedQuotations')}
        </h2>
        {available && (
          <Button asChild>
            <Link to={`/quotations/new?${query}`}>{t('newQuotation')}</Link>
          </Button>
        )}
        {state.kind !== 'ready' ? (
          <QuotationLoad state={state} retry={reload} />
        ) : rows.length ? (
          <ul className="divide-y divide-border">
            {rows.map((revision) => (
              <li
                key={revision.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
              >
                <Link
                  to={`/quotations/${revision.id}`}
                  className="inline-flex min-h-11 items-center gap-2 font-semibold underline"
                >
                  {revision.reference ??
                    revision.content.title ??
                    t('draftReference')}{' '}
                  · {t('revisionNumber', { number: revision.revisionNumber })}
                </Link>
                <StatusBadge status={revision.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t('noQuotations')}</p>
        )}
      </section>
    </Card>
  )
}
