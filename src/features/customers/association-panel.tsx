import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ConfirmAction } from '../../components/ui/confirm-action'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import type { VehicleRecord } from '../vehicles/domain'
import { linkedVehicles, matchesCustomer } from './domain'
import type { WorkshopVehicleCustomer } from './domain'
import {
  AssociationPicker,
  customerOption,
  CustomerLoadState,
  useCustomers,
  vehicleLabel,
  vehicleOption,
} from './customer-ui'
import { customerRepository } from './repository'
import type { LinkResult } from './repository'

type Context =
  | { kind: 'customer'; id: string; parentTemporary: boolean }
  | { kind: 'vehicle'; record: VehicleRecord }
type Message =
  | 'associationDuplicate'
  | 'associationUnavailable'
  | 'associationSaved'
  | 'associationRemoved'
  | 'primaryContactSaved'
type AssociationRow = {
  link: WorkshopVehicleCustomer
  label: string
  path: string
  relatedArchived: boolean
}

export function AssociationPanel({ context }: { context: Context }) {
  const { t } = useTranslation()
  const { state, reload } = useCustomers()
  const [selected, setSelected] = useState('')
  const [message, setMessage] = useState<{ key: Message; error: boolean }>()
  const [busy, setBusy] = useState(false)
  const forCustomer = context.kind === 'customer'
  const title = forCustomer ? 'associatedVehicles' : 'associatedCustomers'
  let rows: AssociationRow[] = []
  let options: ReturnType<typeof vehicleOption>[] = []
  let archived = true

  if (state.kind === 'ready') {
    if (context.kind === 'customer') {
      const customer = state.customers.find(({ id }) => id === context.id)
      archived = !customer || Boolean(customer.archivedAt)
      rows = linkedVehicles(context.id, state.links, state.vehicles).map(
        ({ link, vehicle }) => ({
          link,
          label: vehicleLabel(vehicle),
          path: `/vehicles/${vehicle.vehicle.id}`,
          relatedArchived: Boolean(vehicle.workshop.archivedAt),
        }),
      )
      const linked = new Set(rows.map(({ link }) => link.workshopVehicleId))
      options = state.vehicles
        .filter(
          ({ workshop }) => !workshop.archivedAt && !linked.has(workshop.id),
        )
        .map(vehicleOption)
    } else {
      const current = state.vehicles.find(
        ({ workshop }) => workshop.id === context.record.workshop.id,
      )
      archived = !current || Boolean(current.workshop.archivedAt)
      const id = context.record.workshop.id
      rows = state.links.flatMap((link) => {
        if (link.removedAt || link.workshopVehicleId !== id) return []
        const customer = state.customers.find(
          (item) => item.id === link.customerId,
        )
        return customer
          ? [
              {
                link,
                label: customer.name,
                path: `/customers/${customer.id}`,
                relatedArchived: Boolean(customer.archivedAt),
              },
            ]
          : []
      })
      const linked = new Set(rows.map(({ link }) => link.customerId))
      options = state.customers
        .filter((customer) => !customer.archivedAt && !linked.has(customer.id))
        .map((customer) =>
          customerOption(customer, (query) =>
            matchesCustomer(customer, [], query),
          ),
        )
    }
  }

  async function run(action: () => Promise<LinkResult>, success: Message) {
    if (busy) return
    setBusy(true)
    try {
      const result = await action()
      setMessage({
        key:
          result === 'saved'
            ? success
            : result === 'duplicate'
              ? 'associationDuplicate'
              : 'associationUnavailable',
        error: result !== 'saved',
      })
      if (result === 'saved' && success === 'associationSaved') setSelected('')
      reload()
    } catch {
      setMessage({ key: 'associationUnavailable', error: true })
    } finally {
      setBusy(false)
    }
  }

  function associate() {
    if (!selected) return
    void run(
      () =>
        context.kind === 'customer'
          ? customerRepository.associate(context.id, selected)
          : customerRepository.associate(selected, context.record.workshop.id),
      'associationSaved',
    )
  }

  const newPath =
    context.kind === 'customer'
      ? `/vehicles/new?customerId=${encodeURIComponent(context.id)}`
      : `/customers/new?vehicleId=${encodeURIComponent(context.record.vehicle.id)}`

  return (
    <Card>
      <section
        aria-labelledby="customer-vehicle-associations"
        className="space-y-3 p-4 sm:p-5"
      >
        <h2 id="customer-vehicle-associations" className="font-semibold">
          {t(title)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('associationOwnershipNote')}
        </p>
        {state.kind !== 'ready' ? (
          <CustomerLoadState state={state} retry={reload} associations />
        ) : (
          <>
            <TemporaryStorageNotice
              show={
                state.temporary &&
                (context.kind === 'vehicle' || !context.parentTemporary)
              }
            />
            {message && (
              <p
                role={message.error ? 'alert' : 'status'}
                className={message.error ? 'text-destructive' : 'text-success'}
              >
                {t(message.key)}
              </p>
            )}
            {rows.length ? (
              <ul className="divide-y divide-border">
                {rows.map(({ link, label, path, relatedArchived }) => (
                  <li
                    key={link.id}
                    className="flex flex-wrap items-start justify-between gap-2 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        to={path}
                        className="inline-flex min-h-11 items-center break-words font-semibold underline decoration-border underline-offset-4"
                      >
                        {label}
                      </Link>
                      <div className="flex flex-wrap gap-2">
                        {relatedArchived && (
                          <Badge>{t('archivedVehicle')}</Badge>
                        )}
                        {!archived &&
                          !relatedArchived &&
                          link.isPrimaryContact && (
                            <Badge tone="success">{t('primaryContact')}</Badge>
                          )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!archived &&
                        !relatedArchived &&
                        !link.isPrimaryContact && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void run(
                                () => customerRepository.setPrimary(link.id),
                                'primaryContactSaved',
                              )
                            }
                          >
                            {t('makePrimary')}
                          </Button>
                        )}
                      <ConfirmAction
                        label={t('removeAssociation')}
                        description={t('removeAssociationDescription')}
                        confirm={t('removeAssociation')}
                        disabled={busy}
                        onConfirm={() =>
                          void run(
                            () => customerRepository.removeLink(link.id),
                            'associationRemoved',
                          )
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t(
                  forCustomer
                    ? 'noAssociatedVehicles'
                    : 'noAssociatedCustomers',
                )}
              </p>
            )}
            {!archived && (
              <div className="space-y-3 border-t border-border pt-3">
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    associate()
                  }}
                >
                  <AssociationPicker
                    options={options}
                    kind={forCustomer ? 'vehicle' : 'customer'}
                    value={selected}
                    onChange={setSelected}
                    disabled={busy}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy || !selected}>
                      {t(
                        forCustomer ? 'associateVehicle' : 'associateCustomer',
                      )}
                    </Button>
                    <Button asChild variant="outline">
                      <Link to={newPath}>
                        {t(
                          forCustomer
                            ? 'registerAssociatedVehicle'
                            : 'registerAssociatedCustomer',
                        )}
                      </Link>
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </section>
    </Card>
  )
}
