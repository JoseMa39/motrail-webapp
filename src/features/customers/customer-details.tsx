import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'
import { ConfirmAction } from '../../components/ui/confirm-action'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import { RelatedQuotations } from '../quotations/quotation-ui'
import { AssociationPanel } from './association-panel'
import {
  BackToCustomers,
  CustomerLoadState,
  CustomerMissing,
  CustomerTypeBadge,
  useCustomers,
} from './customer-ui'
import type { Customer } from './domain'
import { customerRepository } from './repository'

type SaveNotice =
  | 'customerSaved'
  | 'customerRegistered'
  | 'customerArchivedNotice'
  | 'customerRestoredNotice'
  | 'vehicleRegistered'

function CustomerDetailContent({
  customer,
  temporary,
  reload,
}: {
  customer: Customer
  temporary: boolean
  reload: () => void
}) {
  const { t } = useTranslation()
  const location = useLocation()
  const [notice, setNotice] = useState<SaveNotice | undefined>(() => {
    const value = location.state?.customerNotice
    if (value === 'customerSaved' || value === 'customerRegistered')
      return value
    return location.state?.vehicleNotice === 'vehicleRegistered'
      ? 'vehicleRegistered'
      : undefined
  })
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const archived = Boolean(customer.archivedAt)
  const fields = [
    { label: 'customerPhone', value: customer.phone },
    { label: 'customerEmail', value: customer.email },
    { label: 'customerTaxId', value: customer.taxId },
    ...(customer.type === 'business'
      ? [{ label: 'contactPerson' as const, value: customer.contactName }]
      : []),
  ] as const

  async function setArchived(next: boolean) {
    if (saving) return
    setSaving(true)
    setFailed(false)
    try {
      if (await customerRepository.setArchived(customer.id, next)) {
        setNotice(next ? 'customerArchivedNotice' : 'customerRestoredNotice')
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
      <BackToCustomers />
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{t('customerDetails')}</p>
        <h1 className="text-3xl font-bold break-words">{customer.name}</h1>
        <div className="flex flex-wrap gap-2">
          <CustomerTypeBadge customer={customer} />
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
      {location.state?.associationFailed === true && (
        <p
          role="alert"
          className="rounded-lg bg-warning-surface p-3 text-sm text-warning"
        >
          {t('associationFailedAfterSave')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-destructive">
          {t('customerSaveError')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/customers/${customer.id}/edit`}>{t('editCustomer')}</Link>
        </Button>
        {archived ? (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void setArchived(false)}
          >
            {t('restoreCustomer')}
          </Button>
        ) : (
          <ConfirmAction
            label={t('archiveCustomer')}
            description={t('archiveCustomerDescription')}
            confirm={t('confirmArchive')}
            disabled={saving}
            onConfirm={() => void setArchived(true)}
          />
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <section
            aria-labelledby="customer-contact"
            className="space-y-3 p-4 sm:p-5"
          >
            <h2 id="customer-contact" className="font-semibold">
              {t('contactDetails')}
            </h2>
            <dl className="grid grid-cols-2 gap-3">
              {fields.map(({ label, value }) => (
                <div className="min-w-0" key={label}>
                  <dt className="text-sm text-muted-foreground">{t(label)}</dt>
                  <dd className="mt-1 break-words text-sm font-medium">
                    {value || t('notRecorded')}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </Card>
        <Card>
          <section
            aria-labelledby="customer-notes-heading"
            className="space-y-3 p-4 sm:p-5"
          >
            <h2 id="customer-notes-heading" className="font-semibold">
              {t('notes')}
            </h2>
            <p className="break-words whitespace-pre-wrap text-sm text-muted-foreground">
              {customer.notes || t('notRecorded')}
            </p>
          </section>
        </Card>
      </div>
      <AssociationPanel
        key={customer.archivedAt ?? 'active'}
        context={{
          kind: 'customer',
          id: customer.id,
          parentTemporary: temporary,
        }}
      />
      <RelatedQuotations customerId={customer.id} available={!archived} />
      <Card className="p-3">
        <h2 className="text-sm font-semibold">{t('repairs')}</h2>
        <p className="text-xs text-muted-foreground">{t('comingSoon')}</p>
      </Card>
    </div>
  )
}

export function CustomerDetails() {
  const { customerId } = useParams()
  const { state, reload } = useCustomers()
  if (state.kind !== 'ready')
    return <CustomerLoadState state={state} retry={reload} />
  const customer = state.customers.find(({ id }) => id === customerId)
  if (!customer) return <CustomerMissing />
  return (
    <CustomerDetailContent
      key={customer.id}
      customer={customer}
      temporary={state.temporary}
      reload={reload}
    />
  )
}
