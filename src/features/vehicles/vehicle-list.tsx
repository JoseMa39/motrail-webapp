import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Badge, Button, Card } from '../../components/ui/primitives'
import {
  latestMileage,
  matchesVehicle,
  operationalStatuses,
  registration,
  vehicleName,
} from './domain'
import type { VehicleRecord } from './domain'
import { Field, Input, Select } from '../../components/ui/form'
import {
  Mileage,
  OperationalBadge,
  TemporaryStorageNotice,
  useVehicles,
  VehicleLoadState,
} from './vehicle-ui'

function VehicleIdentity({ record }: { record: VehicleRecord }) {
  const { t } = useTranslation()
  const { make, model } = vehicleName(record.vehicle)
  return (
    <div className="space-y-1">
      <Link
        to={`/vehicles/${record.vehicle.id}`}
        className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-border underline-offset-4 hover:decoration-current"
      >
        <span className="break-words">
          {make} {model}
        </span>
        <span className="sr-only"> {registration(record)?.value}</span>
      </Link>
      {record.workshop.archivedAt && (
        <div>
          <Badge>{t('archivedVehicle')}</Badge>
        </div>
      )}
    </div>
  )
}

function Plate({ record }: { record: VehicleRecord }) {
  return (
    <span className="inline-block max-w-full rounded border border-border bg-neutral-surface px-2 py-1 text-sm font-bold tracking-wider break-all text-neutral">
      {registration(record)?.value}
    </span>
  )
}

function VehicleResults({ rows }: { rows: VehicleRecord[] }) {
  const { t } = useTranslation()
  return (
    <>
      <ul className="grid gap-3 md:hidden">
        {rows.map((record) => (
          <li key={record.vehicle.id}>
            <Card className="space-y-2 p-4">
              <VehicleIdentity record={record} />
              <Plate record={record} />
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">
                    {t('manufactureYear')}
                  </dt>
                  <dd>{record.vehicle.manufactureYear ?? t('notRecorded')}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {t('latestMileage')}
                  </dt>
                  <dd>
                    <Mileage value={latestMileage(record)?.mileageKm} />
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="mb-1 text-muted-foreground">
                    {t('operationalStatus')}
                  </dt>
                  <dd>
                    <OperationalBadge status={record.demoStatus} />
                  </dd>
                </div>
              </dl>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="hidden md:block">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">{t('vehicles')}</caption>
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="w-[28%] px-3 py-3">
                {t('vehicleName')}
              </th>
              <th scope="col" className="w-[18%] px-3 py-3">
                {t('plate')}
              </th>
              <th scope="col" className="w-[16%] px-3 py-3">
                {t('manufactureYear')}
              </th>
              <th scope="col" className="w-[18%] px-3 py-3">
                {t('latestMileage')}
              </th>
              <th scope="col" className="px-3 py-3">
                {t('operationalStatus')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((record) => (
              <tr key={record.vehicle.id}>
                <th scope="row" className="px-3 py-2">
                  <VehicleIdentity record={record} />
                </th>
                <td className="px-3 py-2">
                  <Plate record={record} />
                </td>
                <td className="px-3 py-2">
                  {record.vehicle.manufactureYear ?? t('notRecorded')}
                </td>
                <td className="px-3 py-2">
                  <Mileage value={latestMileage(record)?.mileageKm} />
                </td>
                <td className="px-3 py-2">
                  <OperationalBadge status={record.demoStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}

export function VehicleList() {
  const { t } = useTranslation()
  const { state, reload } = useVehicles()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [availability, setAvailability] = useState('active')
  const inventory =
    state.kind === 'ready'
      ? state.records.filter(
          ({ workshop }) =>
            availability === 'all' ||
            Boolean(workshop.archivedAt) === (availability === 'archived'),
        )
      : []
  const rows = inventory.filter(
    (record) =>
      (!status ||
        record.demoStatus === status ||
        (status === 'none' && !record.demoStatus)) &&
      matchesVehicle(record, search),
  )

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('vehicles')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('vehicleListDescription')}
          </p>
        </div>
        <Button asChild>
          <Link to="/vehicles/new">
            <Plus size={19} aria-hidden="true" />
            {t('registerVehicle')}
          </Link>
        </Button>
      </header>
      {state.kind !== 'ready' ? (
        <VehicleLoadState state={state} retry={reload} />
      ) : (
        <>
          <TemporaryStorageNotice show={state.temporary} />
          <Card className="grid gap-3 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
            <Field id="vehicle-search" label={t('vehicleSearch')}>
              <Input
                id="vehicle-search"
                type="search"
                value={search}
                placeholder={t('vehicleSearchPlaceholder')}
                onChange={(event) => setSearch(event.currentTarget.value)}
              />
            </Field>
            <Field id="vehicle-status" label={t('operationalStatus')}>
              <Select
                id="vehicle-status"
                value={status}
                onChange={(event) => setStatus(event.currentTarget.value)}
              >
                <option value="">{t('allStatuses')}</option>
                {operationalStatuses.map((item) => (
                  <option value={item} key={item}>
                    {t(item)}
                  </option>
                ))}
                <option value="none">{t('noOperationalStatus')}</option>
              </Select>
            </Field>
            <Field id="vehicle-availability" label={t('vehicleAvailability')}>
              <Select
                id="vehicle-availability"
                value={availability}
                onChange={(event) => setAvailability(event.currentTarget.value)}
              >
                <option value="active">{t('activeInventory')}</option>
                <option value="archived">{t('archivedInventory')}</option>
                <option value="all">{t('allVehicles')}</option>
              </Select>
            </Field>
          </Card>
          {rows.length ? (
            <VehicleResults rows={rows} />
          ) : (
            <Card className="space-y-3 p-4">
              <p role="status">
                {t(
                  inventory.length || status || search.trim()
                    ? 'noVehicleResults'
                    : availability === 'archived'
                      ? 'noArchivedVehicles'
                      : 'noVehicles',
                )}
              </p>
              {(search || status) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatus('')
                  }}
                >
                  {t('clearVehicleFilters')}
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  )
}
