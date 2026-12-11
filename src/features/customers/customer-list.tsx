import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Field, Input, Select } from '../../components/ui/form'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { formatNumber } from '../../localization'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import { customerTypes, linkedVehicles, matchesCustomer } from './domain'
import type { Customer } from './domain'
import type { VehicleRecord } from '../vehicles/domain'
import {
  CustomerLoadState,
  CustomerTypeBadge,
  sortCustomers,
  useCustomers,
  vehicleLabel,
} from './customer-ui'

type Row = { customer: Customer; vehicles: VehicleRecord[] }

function CustomerIdentity({ customer }: { customer: Customer }) {
  const { t } = useTranslation()
  return (
    <div>
      <Link
        to={`/customers/${customer.id}`}
        className="inline-flex min-h-11 items-center break-words font-semibold underline decoration-border underline-offset-4 hover:decoration-current"
      >
        {customer.name}
      </Link>
      {customer.archivedAt && (
        <div>
          <Badge>{t('archivedVehicle')}</Badge>
        </div>
      )}
    </div>
  )
}

function VehicleSummary({ vehicles }: { vehicles: VehicleRecord[] }) {
  return (
    <div className="space-y-1 text-sm">
      <p className="font-semibold">{formatNumber(vehicles.length)}</p>
      {vehicles.length > 0 && (
        <ul className="space-y-1 text-muted-foreground">
          {vehicles.map((vehicle) => (
            <li className="break-words" key={vehicle.workshop.id}>
              {vehicleLabel(vehicle)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CustomerResults({ rows }: { rows: Row[] }) {
  const { t } = useTranslation()
  return (
    <>
      <ul className="grid gap-3 md:hidden">
        {rows.map(({ customer, vehicles }) => (
          <li key={customer.id}>
            <Card className="space-y-2 p-4">
              <CustomerIdentity customer={customer} />
              <CustomerTypeBadge customer={customer} />
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="min-w-0">
                  <dt className="text-muted-foreground">
                    {t('customerPhone')}
                  </dt>
                  <dd className="mt-1 break-words">
                    {customer.phone || t('notRecorded')}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground">
                    {t('associatedVehicles')}
                  </dt>
                  <dd className="mt-1">
                    <VehicleSummary vehicles={vehicles} />
                  </dd>
                </div>
              </dl>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="hidden md:block">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">{t('customers')}</caption>
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="w-[30%] px-3 py-3">
                {t('customerName')}
              </th>
              <th scope="col" className="w-[17%] px-3 py-3">
                {t('customerType')}
              </th>
              <th scope="col" className="w-[23%] px-3 py-3">
                {t('customerPhone')}
              </th>
              <th scope="col" className="px-3 py-3">
                {t('associatedVehicles')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ customer, vehicles }) => (
              <tr key={customer.id}>
                <th scope="row" className="px-3 py-2">
                  <CustomerIdentity customer={customer} />
                </th>
                <td className="px-3 py-2">
                  <CustomerTypeBadge customer={customer} />
                </td>
                <td className="px-3 py-2 break-words">
                  {customer.phone || t('notRecorded')}
                </td>
                <td className="px-3 py-2">
                  <VehicleSummary vehicles={vehicles} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}

export function CustomerList() {
  const { t } = useTranslation()
  const { state, reload } = useCustomers()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [availability, setAvailability] = useState('active')
  const inventory =
    state.kind === 'ready'
      ? sortCustomers(state.customers).filter(
          ({ archivedAt }) =>
            availability === 'all' ||
            Boolean(archivedAt) === (availability === 'archived'),
        )
      : []
  const rows =
    state.kind === 'ready'
      ? inventory.flatMap((customer) => {
          const vehicles = linkedVehicles(
            customer.id,
            state.links,
            state.vehicles,
          ).map(({ vehicle }) => vehicle)
          return (!type || type === customer.type) &&
            matchesCustomer(customer, vehicles, search)
            ? [{ customer, vehicles }]
            : []
        })
      : []

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('customers')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('customerListDescription')}
          </p>
        </div>
        <Button asChild>
          <Link to="/customers/new">
            <Plus size={19} aria-hidden="true" />
            {t('newCustomer')}
          </Link>
        </Button>
      </header>
      {state.kind !== 'ready' ? (
        <CustomerLoadState state={state} retry={reload} />
      ) : (
        <>
          <TemporaryStorageNotice show={state.temporary} />
          <Card className="grid gap-3 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Field id="customer-search" label={t('customerSearch')}>
              <Input
                id="customer-search"
                type="search"
                placeholder={t('customerSearchPlaceholder')}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
              />
            </Field>
            <Field id="customer-type-filter" label={t('customerType')}>
              <Select
                id="customer-type-filter"
                value={type}
                onChange={(event) => setType(event.currentTarget.value)}
              >
                <option value="">{t('allCustomerTypes')}</option>
                {customerTypes.map((option) => (
                  <option key={option} value={option}>
                    {t(option)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="customer-availability" label={t('customerAvailability')}>
              <Select
                id="customer-availability"
                value={availability}
                onChange={(event) => setAvailability(event.currentTarget.value)}
              >
                <option value="active">{t('activeInventory')}</option>
                <option value="archived">{t('archivedInventory')}</option>
                <option value="all">{t('allCustomers')}</option>
              </Select>
            </Field>
          </Card>
          {rows.length ? (
            <CustomerResults rows={rows} />
          ) : (
            <Card className="space-y-3 p-4">
              <p role="status">
                {t(
                  search.trim() || type || inventory.length
                    ? 'noCustomerResults'
                    : availability === 'archived'
                      ? 'noArchivedCustomers'
                      : 'noCustomers',
                )}
              </p>
              {(search || type) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setType('')
                  }}
                >
                  {t('clearCustomerFilters')}
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  )
}
