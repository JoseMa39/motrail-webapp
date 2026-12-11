import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'
import { ConfirmAction } from '../../components/ui/confirm-action'
import { RelatedQuotations } from '../quotations/quotation-ui'
import { AssociationPanel } from '../customers/association-panel'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { formatTimestamp } from '../../localization'
import { latestMileage, registration, vehicleName } from './domain'
import type { VehicleRecord } from './domain'
import { registrationCountries } from './catalogue'
import { vehicleRepository } from './repository'
import { Field, Input } from '../../components/ui/form'
import {
  BackToVehicles,
  Mileage,
  OperationalBadge,
  TemporaryStorageNotice,
  useVehicles,
  VehicleLoadState,
  VehicleMissing,
} from './vehicle-ui'

type Notice =
  | 'vehicleSaved'
  | 'vehicleRegistered'
  | 'vehicleWasArchived'
  | 'vehicleWasRestored'
  | 'mileageSaved'
type MileageNotice = 'invalidMileage' | 'lowerMileage' | 'saveVehicleError'

function Section({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <Card>
      <section aria-labelledby={id} className="space-y-3 p-4 sm:p-5">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        {children}
      </section>
    </Card>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">{children}</dd>
    </div>
  )
}

function MileagePanel({
  record,
  onSaved,
}: {
  record: VehicleRecord
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [feedback, setFeedback] = useState<MileageNotice>()
  const [saving, setSaving] = useState(false)
  const history = [...record.mileage]
    .reverse()
    .sort(
      (a, b) =>
        b.recordedAt.localeCompare(a.recordedAt) ||
        b.createdAt.localeCompare(a.createdAt),
    )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const result = await vehicleRepository.addMileage(
        record.vehicle.id,
        value,
        feedback === 'lowerMileage',
      )
      if (result === 'saved') {
        setValue('')
        setFeedback(undefined)
        onSaved()
      } else {
        setFeedback(
          result === 'lower'
            ? 'lowerMileage'
            : result === 'invalid'
              ? 'invalidMileage'
              : 'saveVehicleError',
        )
      }
    } catch {
      setFeedback('saveVehicleError')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section id="mileage-history" title={t('mileageHistory')}>
      {!record.workshop.archivedAt && (
        <form
          className="space-y-2"
          noValidate
          onSubmit={(event) => void submit(event)}
        >
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Field
              id="mileage-reading"
              label={t('mileageKm')}
              error={feedback === 'invalidMileage' ? t(feedback) : undefined}
            >
              <Input
                id="mileage-reading"
                inputMode="numeric"
                value={value}
                maxLength={7}
                required
                aria-invalid={feedback === 'invalidMileage'}
                aria-describedby={
                  feedback === 'invalidMileage'
                    ? 'mileage-reading-error'
                    : feedback
                      ? 'reading-feedback'
                      : undefined
                }
                onChange={(event) => {
                  setValue(event.currentTarget.value)
                  setFeedback(undefined)
                }}
              />
            </Field>
            <Button type="submit" disabled={saving}>
              {t(
                feedback === 'lowerMileage'
                  ? 'confirmMileage'
                  : 'recordMileage',
              )}
            </Button>
          </div>
          {feedback && feedback !== 'invalidMileage' && (
            <p
              id="reading-feedback"
              role="alert"
              className={
                feedback === 'lowerMileage'
                  ? 'rounded-lg bg-warning-surface p-3 text-warning'
                  : 'text-destructive'
              }
            >
              {t(feedback)}
            </p>
          )}
        </form>
      )}
      {history.length ? (
        <ol className="divide-y divide-border">
          {history.map((reading) => (
            <li
              key={reading.id}
              className="flex flex-wrap justify-between gap-2 py-3 text-sm"
            >
              <strong>
                <Mileage value={reading.mileageKm} />
              </strong>
              <time
                className="text-muted-foreground"
                dateTime={reading.recordedAt}
              >
                {formatTimestamp(new Date(reading.recordedAt))}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t('noMileage')}</p>
      )}
    </Section>
  )
}

function VehicleDetailContent({
  record,
  temporary,
  reload,
}: {
  record: VehicleRecord
  temporary: boolean
  reload: () => void
}) {
  const { t } = useTranslation()
  const location = useLocation()
  const [notice, setNotice] = useState<Notice | undefined>(() => {
    const message = location.state?.vehicleNotice
    return message === 'vehicleRegistered' || message === 'vehicleSaved'
      ? message
      : undefined
  })
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const { vehicle, workshop } = record
  const { make, model } = vehicleName(vehicle)
  const plate = registration(record)
  const vin = record.identifiers.find(({ type }) => type === 'VIN')
  const archived = Boolean(workshop.archivedAt)

  async function setArchived(next: boolean) {
    if (saving) return
    setSaving(true)
    setFailed(false)
    try {
      if (await vehicleRepository.setArchived(vehicle.id, next)) {
        setNotice(next ? 'vehicleWasArchived' : 'vehicleWasRestored')
        reload()
      } else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <BackToVehicles />
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{t('vehicleDetails')}</p>
        <h1 className="text-3xl font-bold break-words">
          {make} {model}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="rounded-md bg-neutral-surface text-neutral">
            {plate?.value}
          </Badge>
          <OperationalBadge status={record.demoStatus} />
          <Badge>{t(archived ? 'archivedVehicle' : 'activeVehicle')}</Badge>
        </div>
      </header>
      <TemporaryStorageNotice show={temporary} />
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-surface p-3 text-sm text-success"
        >
          {t(notice)}
        </p>
      )}
      {location.state?.customerNotice === 'customerRegistered' && (
        <p role="status" className="text-success">
          {t('customerRegistered')}
        </p>
      )}
      {location.state?.associationFailed === true && (
        <p
          role="alert"
          className="rounded-lg bg-warning-surface p-3 text-warning"
        >
          {t('associationFailedAfterSave')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-destructive">
          {t('saveVehicleError')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/vehicles/${vehicle.id}/edit`}>{t('editVehicle')}</Link>
        </Button>
        {archived ? (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void setArchived(false)}
          >
            {t('restoreVehicle')}
          </Button>
        ) : (
          <ConfirmAction
            label={t('archiveVehicle')}
            description={t('archiveDescription')}
            confirm={t('confirmArchive')}
            disabled={saving}
            onConfirm={() => void setArchived(true)}
          />
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section id="vehicle-basics" title={t('vehicleBasicInfo')}>
          <dl className="grid grid-cols-2 gap-3">
            <Fact label={t('plate')}>{plate?.value ?? t('notRecorded')}</Fact>
            <Fact label={t('registrationCountry')}>
              {registrationCountries.find(
                ({ code }) => code === plate?.countryCode,
              )?.name ?? t('notRecorded')}
            </Fact>
            <Fact label={t('manufactureYear')}>
              {vehicle.manufactureYear ?? t('notRecorded')}
            </Fact>
            <Fact label={t('latestMileage')}>
              <Mileage value={latestMileage(record)?.mileageKm} />
            </Fact>
          </dl>
        </Section>
        <Section id="vehicle-technical" title={t('technicalDetails')}>
          <dl className="grid grid-cols-2 gap-3">
            <Fact label={t('vin')}>{vin?.value ?? t('notRecorded')}</Fact>
            <Fact label={t('fuelType')}>
              {vehicle.fuelType ? t(vehicle.fuelType) : t('notRecorded')}
            </Fact>
            <Fact label={t('transmissionType')}>
              {vehicle.transmissionType
                ? t(vehicle.transmissionType)
                : t('notRecorded')}
            </Fact>
            <Fact label={t('color')}>{vehicle.color ?? t('notRecorded')}</Fact>
          </dl>
        </Section>
      </div>
      <MileagePanel
        record={record}
        onSaved={() => {
          setNotice('mileageSaved')
          reload()
        }}
      />
      <Section id="vehicle-notes" title={t('notes')}>
        <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
          {workshop.notes || t('notRecorded')}
        </p>
      </Section>
      <AssociationPanel
        key={workshop.archivedAt ?? 'active'}
        context={{ kind: 'vehicle', record }}
      />
      <RelatedQuotations vehicleId={workshop.id} available={!archived} />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(['repairs', 'maintenanceHistory'] as const).map((label) => (
          <Card className="p-3" key={label}>
            <dt className="text-sm font-semibold">{t(label)}</dt>
            <dd className="text-xs text-muted-foreground">{t('comingSoon')}</dd>
          </Card>
        ))}
      </dl>
    </div>
  )
}

export function VehicleDetails() {
  const { vehicleId } = useParams()
  const { state, reload } = useVehicles()
  if (state.kind !== 'ready')
    return <VehicleLoadState state={state} retry={reload} />
  const record = state.records.find(({ vehicle }) => vehicle.id === vehicleId)
  if (!record) return <VehicleMissing />
  return (
    <VehicleDetailContent
      key={record.vehicle.id}
      record={record}
      temporary={state.temporary}
      reload={reload}
    />
  )
}
