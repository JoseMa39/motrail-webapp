import { effectiveRevisions } from '../quotations/domain'
import { vehicleOperationalStatus } from '../quotations/projections'
import { quotationRepository } from '../quotations/repository'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { formatNumber } from '../../localization'
import type { OperationalStatus } from './domain'
import { vehicleRepository } from './repository'

export function OperationalBadge({ status }: { status?: OperationalStatus }) {
  const { t } = useTranslation()
  if (!status)
    return (
      <span className="text-sm text-muted-foreground">
        {t('noOperationalStatus')}
      </span>
    )
  return (
    <Badge
      tone={
        status === 'awaitingApproval' || status === 'CHANGES_REQUESTED'
          ? 'warning'
          : status === 'readyForCollection'
            ? 'success'
            : undefined
      }
      className={
        status === 'inRepair'
          ? 'border-transparent bg-progress-surface text-progress'
          : undefined
      }
    >
      {t(status)}
    </Badge>
  )
}

export function Mileage({ value }: { value?: number }) {
  const { t } = useTranslation()
  return value === undefined
    ? t('notRecorded')
    : t('kilometers', { value: formatNumber(value) })
}

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | ({ kind: 'ready' } & Awaited<ReturnType<typeof vehicleRepository.load>>)

export function useVehicles() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([vehicleRepository.load(), quotationRepository.load()]).then(
      ([snapshot, quotations]) => {
        const effective = effectiveRevisions(quotations.revisions)
        if (active)
          setState({
            kind: 'ready',
            temporary: snapshot.temporary || quotations.temporary,
            records: snapshot.records.map((record) => ({
              ...record,
              demoStatus: vehicleOperationalStatus(record, effective),
            })),
          })
      },
      () => {
        if (active) setState({ kind: 'error' })
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  return { state, reload: () => setAttempt((value) => value + 1) }
}

export function VehicleLoadState({
  state,
  retry,
}: {
  state: Exclude<State, { kind: 'ready' }>
  retry: () => void
}) {
  const { t } = useTranslation()
  if (state.kind === 'loading')
    return <p role="status">{t('vehiclesLoading')}</p>
  return (
    <Card className="space-y-3 p-4">
      <p role="alert">{t('vehiclesLoadError')}</p>
      <Button type="button" variant="outline" onClick={retry}>
        {t('retry')}
      </Button>
    </Card>
  )
}

export function VehicleMissing() {
  const { t } = useTranslation()
  return (
    <Card className="space-y-3 p-4">
      <h1 className="text-2xl font-bold">{t('vehicleMissing')}</h1>
      <BackToVehicles />
    </Card>
  )
}

export function BackToVehicles() {
  const { t } = useTranslation()
  return (
    <Button asChild variant="outline">
      <Link to="/vehicles">{t('backToVehicles')}</Link>
    </Button>
  )
}

export function TemporaryStorageNotice({ show }: { show: boolean }) {
  const { t } = useTranslation()
  return (
    show && (
      <p
        role="status"
        className="rounded-lg bg-warning-surface p-3 text-sm text-warning"
      >
        {t('temporaryVehicles')}
      </p>
    )
  )
}
