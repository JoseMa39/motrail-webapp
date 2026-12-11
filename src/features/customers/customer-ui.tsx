import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Field, Input, Select } from '../../components/ui/form'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { normalizeSearch } from '../vehicles/catalogue'
import { matchesVehicle, registration, vehicleName } from '../vehicles/domain'
import type { VehicleRecord } from '../vehicles/domain'
import { customerRepository } from './repository'
import type { Customer } from './domain'

export type CustomerState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | ({ kind: 'ready' } & Awaited<ReturnType<typeof customerRepository.load>>)

export function useCustomers() {
  const [state, setState] = useState<CustomerState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    customerRepository.load().then(
      (value) => {
        if (active) setState({ kind: 'ready', ...value })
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

export function CustomerLoadState({
  state,
  retry,
  associations,
}: {
  state: Exclude<CustomerState, { kind: 'ready' }>
  retry: () => void
  associations?: boolean
}) {
  const { t } = useTranslation()
  if (state.kind === 'loading')
    return <p role="status">{t('customersLoading')}</p>
  return (
    <div className="space-y-3">
      <p role="alert">
        {t(associations ? 'associationsLoadError' : 'customersLoadError')}
      </p>
      <Button type="button" variant="outline" onClick={retry}>
        {t('retry')}
      </Button>
    </div>
  )
}

export function BackToCustomers() {
  const { t } = useTranslation()
  return (
    <Button asChild variant="outline">
      <Link to="/customers">{t('backToCustomers')}</Link>
    </Button>
  )
}

export function CustomerMissing() {
  const { t } = useTranslation()
  return (
    <Card className="space-y-3 p-4">
      <h1 className="text-2xl font-bold">{t('customerMissing')}</h1>
      <BackToCustomers />
    </Card>
  )
}

export function CustomerTypeBadge({ customer }: { customer: Customer }) {
  const { t } = useTranslation()
  return <Badge>{t(customer.type)}</Badge>
}

export type AssociationOption = {
  id: string
  label: string
  matches: (query: string) => boolean
}

export function vehicleLabel(record: VehicleRecord) {
  const { make, model } = vehicleName(record.vehicle)
  const plate = registration(record)?.value
  return plate ? `${make} ${model} · ${plate}` : `${make} ${model}`
}

export function vehicleOption(record: VehicleRecord): AssociationOption {
  return {
    id: record.workshop.id,
    label: vehicleLabel(record),
    matches: (query) => matchesVehicle(record, query),
  }
}

const alphabetical = new Intl.Collator('es-ES', { sensitivity: 'base' })
export function sortCustomers(customers: Customer[]) {
  return [...customers].sort((a, b) => alphabetical.compare(a.name, b.name))
}

export function AssociationPicker({
  options,
  kind,
  value,
  onChange,
  disabled,
}: {
  options: AssociationOption[]
  kind: 'vehicle' | 'customer'
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const id = useId()
  const [query, setQuery] = useState('')
  const visible = options
    .filter((option) => option.matches(query) || option.id === value)
    .sort((a, b) => alphabetical.compare(a.label, b.label))
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field
        id={`${id}-search`}
        label={t(kind === 'customer' ? 'customerSearch' : 'vehicleSearch')}
      >
        <Input
          id={`${id}-search`}
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </Field>
      <Field
        id={id}
        label={t(kind === 'customer' ? 'customerName' : 'vehicleName')}
      >
        <Select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.value)}
        >
          <option value="">
            {t(kind === 'customer' ? 'chooseCustomer' : 'chooseVehicle')}
          </option>
          {visible.map((option) => (
            <option value={option.id} key={option.id}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
      {!disabled && visible.length === 0 && (
        <p
          role="status"
          className="text-sm text-muted-foreground sm:col-span-2"
        >
          {t('noAssociationMatches')}
        </p>
      )}
    </div>
  )
}

export function customerOption(
  customer: Customer,
  matches?: (query: string) => boolean,
): AssociationOption {
  return {
    id: customer.id,
    label: customer.phone
      ? `${customer.name} · ${customer.phone}`
      : customer.name,
    matches:
      matches ??
      ((query) =>
        normalizeSearch(customer.name).includes(normalizeSearch(query))),
  }
}
