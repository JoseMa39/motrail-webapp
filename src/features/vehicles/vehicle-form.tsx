import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { CustomerLoadState, useCustomers } from '../customers/customer-ui'
import type { Customer } from '../customers/domain'
import { customerRepository } from '../customers/repository'
import { draftEditorPath, returnedDraftPath } from '../quotations/context'
import { Button, Card } from '../../components/ui/primitives'
import {
  normalizeSearch,
  registrationCountries,
  vehicleMakes,
  vehicleModels,
} from './catalogue'
import {
  emptyVehicleInput,
  fuelTypes,
  inputFromVehicle,
  manualEntry,
  transmissionTypes,
} from './domain'
import type { VehicleErrors, VehicleInput, VehicleRecord } from './domain'
import { vehicleRepository } from './repository'
import { Field, fieldStyle, Input, Select } from '../../components/ui/form'
import {
  TemporaryStorageNotice,
  useVehicles,
  VehicleLoadState,
  VehicleMissing,
} from './vehicle-ui'

type CatalogueOption = { id: string; name: string }

function CatalogueSelector({
  id,
  label,
  searchLabel,
  placeholder,
  manualLabel,
  options,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string
  label: string
  searchLabel: string
  placeholder: string
  manualLabel: string
  options: CatalogueOption[]
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const term = normalizeSearch(query)
  const matching = options.filter(({ name }) =>
    normalizeSearch(name).includes(term),
  )
  const visible = options.filter(
    (option) => option.id === value || matching.includes(option),
  )
  return (
    <div className="space-y-2">
      <Field id={`${id}-search`} label={searchLabel}>
        <Input
          id={`${id}-search`}
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </Field>
      <Field id={id} label={label} error={error}>
        <Select
          id={id}
          name={id}
          required
          disabled={disabled}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.currentTarget.value)}
        >
          <option value="">{placeholder}</option>
          {visible.map(({ id: key, name }) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
          <option value={manualEntry}>{manualLabel}</option>
        </Select>
      </Field>
      {!disabled && matching.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {t('noCatalogueMatches')}
        </p>
      )}
    </div>
  )
}

const inputFields = {
  plate: { maxLength: 24, required: true, autoCapitalize: 'characters' },
  fallbackMake: { maxLength: 80, required: true },
  fallbackModel: { maxLength: 80, required: true },
  manufactureYear: { maxLength: 4, inputMode: 'numeric' },
  vin: { maxLength: 17, autoCapitalize: 'characters', spellCheck: false },
  mileageKm: { maxLength: 7, inputMode: 'numeric' },
  color: { maxLength: 60 },
} as const

function VehicleFormFields({
  record,
  temporary,
  contextCustomer,
  requestedCustomer,
  quotationId,
}: {
  record?: VehicleRecord
  temporary: boolean
  contextCustomer?: Customer
  requestedCustomer?: string
  quotationId?: string | null
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [input, setInput] = useState(() =>
    record ? inputFromVehicle(record) : emptyVehicleInput,
  )
  const [errors, setErrors] = useState<VehicleErrors>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const summary = useRef<HTMLParagraphElement>(null)
  const optionalDetails = useRef<HTMLDetailsElement>(null)
  const isManualMake = input.makeId === manualEntry
  const path = quotationId
    ? draftEditorPath(quotationId)
    : contextCustomer
      ? `/customers/${contextCustomer.id}`
      : record
        ? `/vehicles/${record.vehicle.id}`
        : '/vehicles'

  function change(field: keyof VehicleInput, value: string) {
    setInput((previous) =>
      field === 'makeId'
        ? {
            ...previous,
            makeId: value,
            modelId: '',
            fallbackMake: '',
            fallbackModel: '',
          }
        : { ...previous, [field]: value },
    )
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === 'makeId' && {
        modelId: undefined,
        fallbackMake: undefined,
        fallbackModel: undefined,
      }),
    }))
  }

  function errorFor(field: keyof VehicleInput) {
    const message = errors[field]
    return message ? t(message) : undefined
  }

  function fieldBinding(field: keyof VehicleInput) {
    return {
      id: field,
      name: field,
      value: input[field],
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? `${field}-error` : undefined,
    }
  }

  function textField(field: keyof typeof inputFields, label: string) {
    return (
      <Field id={field} label={label} error={errorFor(field)}>
        <Input
          {...fieldBinding(field)}
          {...inputFields[field]}
          onChange={(event) => change(field, event.currentTarget.value)}
        />
      </Field>
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setFailed(false)
    try {
      const result = await vehicleRepository.save(input, record?.vehicle.id)
      if (result.kind === 'saved') {
        let associationFailed = Boolean(requestedCustomer)
        if (contextCustomer) {
          try {
            const { records } = await vehicleRepository.load()
            const created = records.find(
              ({ vehicle }) => vehicle.id === result.id,
            )
            if (created)
              associationFailed =
                (await customerRepository.associate(
                  contextCustomer.id,
                  created.workshop.id,
                )) !== 'saved'
          } catch {
            associationFailed = true
          }
        }
        const quotePath = await returnedDraftPath(
          quotationId,
          'vehicleId',
          result.id,
        )
        void navigate(
          quotePath ?? (contextCustomer ? path : `/vehicles/${result.id}`),
          {
            replace: true,
            state: {
              vehicleNotice: record ? 'vehicleSaved' : 'vehicleRegistered',
              associationFailed,
            },
          },
        )
        return
      }
      if (result.kind === 'invalid') {
        setErrors(result.errors)
        if (
          optionalDetails.current &&
          [
            'manufactureYear',
            'vin',
            'mileageKm',
            'fuelType',
            'transmissionType',
            'color',
            'notes',
          ].some((field) => result.errors[field as keyof VehicleInput])
        )
          optionalDetails.current.open = true
      } else setFailed(true)
      requestAnimationFrame(() => summary.current?.focus())
    } catch {
      setFailed(true)
      requestAnimationFrame(() => summary.current?.focus())
    } finally {
      setSaving(false)
    }
  }

  const invalid = Object.values(errors).some(Boolean)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">
        {t(record ? 'editVehicle' : 'registerVehicle')}
      </h1>
      <p className="text-sm text-muted-foreground">{t('vehicleDemoNotice')}</p>
      <TemporaryStorageNotice show={temporary} />
      {contextCustomer && (
        <Card className="p-4">
          <h2 className="font-semibold">{t('linkedCustomerContext')}</h2>
          <p className="mt-1 break-words text-sm">{contextCustomer.name}</p>
        </Card>
      )}
      {requestedCustomer &&
        (!contextCustomer || contextCustomer.archivedAt) && (
          <p
            role="status"
            className="rounded-lg bg-warning-surface p-3 text-warning"
          >
            {t('associationUnavailable')}
          </p>
        )}

      <form
        className="space-y-4"
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        {(invalid || failed) && (
          <p
            ref={summary}
            tabIndex={-1}
            role="alert"
            className="rounded-lg border border-border p-3 text-destructive"
          >
            {t(failed ? 'saveVehicleError' : 'vehicleValidationSummary')}
          </p>
        )}
        <Card className="p-4 sm:p-5">
          <fieldset className="min-w-0 space-y-3" disabled={saving}>
            <legend className="mb-2 font-semibold">
              {t('vehicleBasicInfo')}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {textField('plate', t('plate'))}
              <Field
                id="countryCode"
                label={t('registrationCountry')}
                error={errorFor('countryCode')}
              >
                <Select
                  {...fieldBinding('countryCode')}
                  onChange={(event) =>
                    change('countryCode', event.currentTarget.value)
                  }
                >
                  {registrationCountries.map(({ code, name }) => (
                    <option value={code} key={code}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <CatalogueSelector
                id="makeId"
                label={t('make')}
                searchLabel={t('searchMake')}
                placeholder={t('selectMake')}
                manualLabel={t('enterMakeManually')}
                options={vehicleMakes}
                value={input.makeId}
                onChange={(value) => change('makeId', value)}
                error={errorFor('makeId')}
              />
              {!isManualMake && (
                <CatalogueSelector
                  key={input.makeId}
                  id="modelId"
                  label={t('model')}
                  searchLabel={t('searchModel')}
                  placeholder={t('selectModel')}
                  manualLabel={t('enterModelManually')}
                  options={vehicleModels.filter(
                    ({ makeId }) => makeId === input.makeId,
                  )}
                  value={input.modelId}
                  onChange={(value) => change('modelId', value)}
                  error={errorFor('modelId')}
                  disabled={!input.makeId}
                />
              )}
              {isManualMake && textField('fallbackMake', t('customMake'))}
              {(isManualMake || input.modelId === manualEntry) &&
                textField('fallbackModel', t('customModel'))}
            </div>
          </fieldset>
        </Card>
        <Card className="p-4 sm:p-5">
          <details ref={optionalDetails}>
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">
              {t('optionalVehicleFields')}
            </summary>
            <fieldset className="mt-2 min-w-0 space-y-3" disabled={saving}>
              <legend className="sr-only">{t('optionalVehicleFields')}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {textField('manufactureYear', t('manufactureYear'))}
                {textField('vin', t('vin'))}
                {!record && textField('mileageKm', t('mileageKm'))}
                <Field
                  id="fuelType"
                  label={t('fuelType')}
                  error={errorFor('fuelType')}
                >
                  <Select
                    {...fieldBinding('fuelType')}
                    onChange={(event) =>
                      change('fuelType', event.currentTarget.value)
                    }
                  >
                    <option value="">{t('notRecorded')}</option>
                    {fuelTypes.map((option) => (
                      <option key={option} value={option}>
                        {t(option)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  id="transmissionType"
                  label={t('transmissionType')}
                  error={errorFor('transmissionType')}
                >
                  <Select
                    {...fieldBinding('transmissionType')}
                    onChange={(event) =>
                      change('transmissionType', event.currentTarget.value)
                    }
                  >
                    <option value="">{t('notRecorded')}</option>
                    {transmissionTypes.map((option) => (
                      <option key={option} value={option}>
                        {t(option)}
                      </option>
                    ))}
                  </Select>
                </Field>
                {textField('color', t('color'))}
              </div>
              <Field id="notes" label={t('notes')} error={errorFor('notes')}>
                <textarea
                  {...fieldBinding('notes')}
                  rows={3}
                  maxLength={1500}
                  className={fieldStyle}
                  onChange={(event) =>
                    change('notes', event.currentTarget.value)
                  }
                />
              </Field>
            </fieldset>
          </details>
        </Card>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            {t('saveVehicle')}
          </Button>
          <Button asChild variant="outline">
            <Link to={path}>{t('cancel')}</Link>
          </Button>
        </div>
      </form>
    </div>
  )
}

function CustomerVehicleForm({
  id,
  temporary,
}: {
  id: string
  temporary: boolean
}) {
  const { state, reload } = useCustomers()
  if (state.kind !== 'ready')
    return <CustomerLoadState state={state} retry={reload} />
  return (
    <VehicleFormFields
      key={id}
      temporary={temporary || state.temporary}
      requestedCustomer={id}
      contextCustomer={state.customers.find((customer) => customer.id === id)}
    />
  )
}

export function VehicleForm({ editing = false }: { editing?: boolean }) {
  const { vehicleId } = useParams()
  const [query] = useSearchParams()
  const { state, reload } = useVehicles()
  if (state.kind !== 'ready')
    return <VehicleLoadState state={state} retry={reload} />
  const record = editing
    ? state.records.find(({ vehicle }) => vehicle.id === vehicleId)
    : undefined
  if (editing && !record) return <VehicleMissing />
  const customerId = editing ? null : query.get('customerId')
  if (customerId)
    return <CustomerVehicleForm id={customerId} temporary={state.temporary} />

  return (
    <VehicleFormFields
      key={record?.vehicle.id ?? 'new'}
      record={record}
      quotationId={editing ? null : query.get('quotationId')}
      temporary={state.temporary}
    />
  )
}
