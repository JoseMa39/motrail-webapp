import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Field, fieldStyle, Input, Select } from '../../components/ui/form'
import { draftEditorPath, returnedDraftPath } from '../quotations/context'
import { Button, Card } from '../../components/ui/primitives'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import { customerTypes, newCustomer } from './domain'
import type { Customer, CustomerErrors, CustomerInput } from './domain'
import {
  AssociationPicker,
  CustomerLoadState,
  CustomerMissing,
  useCustomers,
  vehicleLabel,
  vehicleOption,
} from './customer-ui'
import type { CustomerState } from './customer-ui'
import { customerRepository } from './repository'

const optionalFields = {
  phone: { type: 'tel', maxLength: 40 },
  email: { type: 'email', maxLength: 254 },
  taxId: { maxLength: 50, autoCapitalize: 'characters' },
  contactName: { maxLength: 120 },
} as const

function CustomerFormFields({
  customer,
  state,
  contextVehicleId,
  quotationId,
}: {
  customer?: Customer
  state: Extract<CustomerState, { kind: 'ready' }>
  contextVehicleId: string | null
  quotationId: string | null
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const contextVehicle = state.vehicles.find(
    ({ vehicle }) => vehicle.id === contextVehicleId,
  )
  const [input, setInput] = useState<CustomerInput>(customer ?? newCustomer)
  const [vehicleId, setVehicleId] = useState(contextVehicle?.workshop.id ?? '')
  const [errors, setErrors] = useState<CustomerErrors>({})
  const [duplicates, setDuplicates] = useState<Customer[]>([])
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const summary = useRef<HTMLDivElement>(null)
  const activeVehicles = state.vehicles.filter(
    ({ workshop }) => !workshop.archivedAt,
  )
  const returnPath = quotationId
    ? draftEditorPath(quotationId)
    : contextVehicle
      ? `/vehicles/${contextVehicle.vehicle.id}`
      : customer
        ? `/customers/${customer.id}`
        : '/customers'

  function change<K extends keyof CustomerInput>(
    field: K,
    value: CustomerInput[K],
  ) {
    setInput((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setDuplicates([])
  }

  function errorFor(field: keyof CustomerInput) {
    const message = errors[field]
    return message ? t(message) : undefined
  }

  function binding(field: keyof CustomerInput) {
    const id = `customer-${field}`
    return {
      id,
      name: field,
      value: input[field],
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? `${id}-error` : undefined,
    }
  }

  function textField(
    field: keyof typeof optionalFields | 'name',
    label: string,
  ) {
    const props = binding(field)
    return (
      <Field id={props.id} label={label} error={errorFor(field)}>
        <Input
          {...props}
          {...(field === 'name'
            ? { required: true, maxLength: 120 }
            : optionalFields[field])}
          onChange={(event) => change(field, event.currentTarget.value)}
        />
      </Field>
    )
  }

  async function save(acceptDuplicates = false) {
    if (saving) return
    setSaving(true)
    setFailed(false)
    try {
      const result = await customerRepository.save(
        input,
        customer?.id,
        acceptDuplicates,
      )
      if (result.kind === 'saved') {
        let associationFailed = Boolean(contextVehicleId && !contextVehicle)
        if (!customer && vehicleId) {
          try {
            associationFailed =
              (await customerRepository.associate(
                result.customer.id,
                vehicleId,
              )) !== 'saved'
          } catch {
            associationFailed = true
          }
        }
        const quotePath = await returnedDraftPath(
          quotationId,
          'customerId',
          result.customer.id,
        )
        void navigate(
          quotePath ??
            (contextVehicle ? returnPath : `/customers/${result.customer.id}`),
          {
            replace: true,
            state: {
              customerNotice: customer ? 'customerSaved' : 'customerRegistered',
              associationFailed,
            },
          },
        )
        return
      }
      if (result.kind === 'invalid') setErrors(result.errors)
      else if (result.kind === 'duplicates') setDuplicates(result.customers)
      else setFailed(true)
      requestAnimationFrame(() => summary.current?.focus())
    } catch {
      setFailed(true)
      requestAnimationFrame(() => summary.current?.focus())
    } finally {
      setSaving(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save()
  }

  const invalid = Object.values(errors).some(Boolean)
  const unavailableContext =
    contextVehicleId && (!contextVehicle || contextVehicle.workshop.archivedAt)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">
        {t(customer ? 'editCustomer' : 'newCustomer')}
      </h1>
      <p className="text-sm text-muted-foreground">{t('vehicleDemoNotice')}</p>
      <TemporaryStorageNotice show={state.temporary} />
      {unavailableContext && (
        <p
          role="status"
          className="rounded-lg bg-warning-surface p-3 text-warning"
        >
          {t('associationUnavailable')}
        </p>
      )}
      <form className="space-y-4" noValidate onSubmit={submit}>
        {(invalid || failed || duplicates.length > 0) && (
          <div
            ref={summary}
            tabIndex={-1}
            role="alert"
            className={
              duplicates.length
                ? 'space-y-2 rounded-lg bg-warning-surface p-3 text-warning'
                : 'rounded-lg border border-border p-3 text-destructive'
            }
          >
            <p>
              {t(
                failed
                  ? 'customerSaveError'
                  : duplicates.length
                    ? 'duplicateCustomerWarning'
                    : 'vehicleValidationSummary',
              )}
            </p>
            {duplicates.length > 0 && (
              <ul className="space-y-1">
                {duplicates.map((match) => (
                  <li key={match.id}>
                    <Link
                      to={`/customers/${match.id}`}
                      className="inline-flex min-h-11 items-center gap-2 underline"
                    >
                      {match.name}
                      {match.archivedAt && (
                        <span>· {t('archivedVehicle')}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <Card className="p-4 sm:p-5">
          <fieldset className="min-w-0 space-y-3" disabled={saving}>
            <legend className="mb-2 font-semibold">
              {t('vehicleBasicInfo')}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                id="customer-type"
                label={t('customerType')}
                error={errorFor('type')}
              >
                <Select
                  {...binding('type')}
                  onChange={(event) =>
                    change(
                      'type',
                      event.currentTarget.value === 'business'
                        ? 'business'
                        : 'individual',
                    )
                  }
                >
                  {customerTypes.map((option) => (
                    <option value={option} key={option}>
                      {t(option)}
                    </option>
                  ))}
                </Select>
              </Field>
              {textField(
                'name',
                t(input.type === 'business' ? 'companyName' : 'individualName'),
              )}
              {textField('phone', t('customerPhone'))}
              {textField('email', t('customerEmail'))}
              {textField('taxId', t('customerTaxId'))}
              {input.type === 'business' &&
                textField('contactName', t('contactPerson'))}
            </div>
            <Field
              id="customer-notes"
              label={t('notes')}
              error={errorFor('notes')}
            >
              <textarea
                {...binding('notes')}
                rows={3}
                maxLength={1500}
                className={fieldStyle}
                onChange={(event) => change('notes', event.currentTarget.value)}
              />
            </Field>
          </fieldset>
        </Card>
        {!customer && (
          <Card className="p-4 sm:p-5">
            {contextVehicle ? (
              <div>
                <h2 className="font-semibold">{t('linkedVehicleContext')}</h2>
                <p className="mt-1 break-words text-sm">
                  {vehicleLabel(contextVehicle)}
                </p>
              </div>
            ) : (
              <details>
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                  {t('associateVehicle')}
                </summary>
                <AssociationPicker
                  kind="vehicle"
                  options={activeVehicles.map(vehicleOption)}
                  value={vehicleId}
                  onChange={setVehicleId}
                  disabled={saving}
                />
              </details>
            )}
          </Card>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            {t('saveCustomer')}
          </Button>
          {duplicates.length > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => void save(true)}
            >
              {t('saveCustomerAnyway')}
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to={returnPath}>{t('cancel')}</Link>
          </Button>
        </div>
      </form>
    </div>
  )
}

export function CustomerForm({ editing = false }: { editing?: boolean }) {
  const { customerId } = useParams()
  const [query] = useSearchParams()
  const { state, reload } = useCustomers()
  if (state.kind !== 'ready')
    return <CustomerLoadState state={state} retry={reload} />
  const customer = editing
    ? state.customers.find(({ id }) => id === customerId)
    : undefined
  if (editing && !customer) return <CustomerMissing />
  const contextVehicleId = editing ? null : query.get('vehicleId')
  return (
    <CustomerFormFields
      key={customer?.id ?? contextVehicleId ?? 'new'}
      customer={customer}
      state={state}
      contextVehicleId={contextVehicleId}
      quotationId={editing ? null : query.get('quotationId')}
    />
  )
}
