import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Link,
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { Field, Input, Select, fieldStyle } from '../../components/ui/form'
import { Badge, Button, Card } from '../../components/ui/primitives'
import {
  customerOption,
  AssociationPicker,
  vehicleOption,
} from '../customers/customer-ui'
import { matchesCustomer } from '../customers/domain'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import {
  draftAmounts,
  itemTypes,
  newDraft,
  newItem,
  priorities,
} from './domain'
import type { DraftContent, DraftItem, Revision } from './domain'
import { maxItems, priceUnits, quantityUnits, taxRates } from './money'
import {
  BackToQuotations,
  euro,
  MissingQuotation,
  percentage,
  QuotationLoad,
  Totals,
  useQuotations,
} from './quotation-ui'
import type { DirectorySnapshot } from './quotation-ui'
import { quotationRepository } from './repository'
import type { QuotationResult, QuotationSnapshot } from './repository'

type ErrorKey = Extract<QuotationResult, { ok: false }>['error']

function ItemEditor({
  item,
  index,
  total,
  excluded,
  finalCheck,
  last,
  onChange,
  onRemove,
  onMove,
}: {
  item: DraftItem
  index: number
  total?: number
  excluded: boolean
  finalCheck: boolean
  last: boolean
  onChange: (item: DraftItem) => void
  onRemove: () => void
  onMove: (direction: -1 | 1) => void
}) {
  const { t } = useTranslation()
  const id = `quotation-item-${item.id}`
  const badQuantity =
    !quantityUnits(item.quantity) && (finalCheck || item.quantity.trim() !== '')
  const badPrice =
    priceUnits(item.unitPrice) === undefined &&
    (finalCheck || item.unitPrice.trim() !== '')
  const badDescription = finalCheck && !item.description.trim()
  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-bold">
        {t('itemIndex', { number: index + 1 })}
      </legend>
      {excluded && <Badge tone="warning">{t('requestedItem')}</Badge>}
      <Field
        id={`${id}-description`}
        label={t('itemDescription')}
        error={badDescription ? t('requiredField') : undefined}
      >
        <Input
          id={`${id}-description`}
          maxLength={500}
          value={item.description}
          aria-invalid={badDescription}
          aria-describedby={
            badDescription ? `${id}-description-error` : undefined
          }
          onChange={(event) =>
            onChange({ ...item, description: event.currentTarget.value })
          }
        />
      </Field>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Field id={`${id}-type`} label={t('itemType')}>
          <Select
            id={`${id}-type`}
            value={item.type}
            onChange={(event) => {
              const type = itemTypes.find(
                (entry) => entry === event.currentTarget.value,
              )
              if (type) onChange({ ...item, type })
            }}
          >
            {itemTypes.map((type) => (
              <option key={type} value={type}>
                {t(type)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={`${id}-priority`} label={t('itemPriority')}>
          <Select
            id={`${id}-priority`}
            value={item.priority}
            onChange={(event) => {
              const priority = priorities.find(
                (entry) => entry === event.currentTarget.value,
              )
              if (priority) onChange({ ...item, priority })
            }}
          >
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {t(priority)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          id={`${id}-quantity`}
          label={t('itemQuantity')}
          error={badQuantity ? t('invalidQuotationItems') : undefined}
        >
          <Input
            id={`${id}-quantity`}
            inputMode="decimal"
            maxLength={12}
            value={item.quantity}
            aria-invalid={badQuantity}
            aria-describedby={badQuantity ? `${id}-quantity-error` : undefined}
            onChange={(event) =>
              onChange({ ...item, quantity: event.currentTarget.value })
            }
          />
        </Field>
        <Field
          id={`${id}-price`}
          label={t('unitPrice')}
          error={badPrice ? t('invalidQuotationItems') : undefined}
        >
          <Input
            id={`${id}-price`}
            inputMode="decimal"
            maxLength={12}
            value={item.unitPrice}
            aria-invalid={badPrice}
            aria-describedby={badPrice ? `${id}-price-error` : undefined}
            onChange={(event) =>
              onChange({ ...item, unitPrice: event.currentTarget.value })
            }
          />
        </Field>
        <Field id={`${id}-vat`} label={t('taxRate')}>
          <Select
            id={`${id}-vat`}
            value={item.taxRateBps}
            onChange={(event) =>
              onChange({
                ...item,
                taxRateBps: Number(event.currentTarget.value),
              })
            }
          >
            {taxRates.map((rate) => (
              <option key={rate} value={rate}>
                {percentage(rate)} %
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {t('itemAmount')} ·{' '}
          {total === undefined ? t('notRecorded') : euro(total)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            {t('moveItemUp')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={last}
            onClick={() => onMove(1)}
          >
            {t('moveItemDown')}
          </Button>
          <Button type="button" variant="outline" onClick={onRemove}>
            {t('removeItem')}
          </Button>
        </div>
      </div>
    </fieldset>
  )
}

function Editor({
  revision,
  directory,
  quotes,
  vehicleContext,
  customerContext,
}: {
  revision?: Revision
  directory: DirectorySnapshot
  quotes: QuotationSnapshot
  vehicleContext: string | null
  customerContext: string | null
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [basis] = useState(() => revision?.content ?? newDraft())
  const [content, setContent] = useState(() => {
    const vehicle = directory.vehicles.find(
      ({ vehicle, workshop }) =>
        !workshop.archivedAt &&
        vehicleContext &&
        (vehicle.id === vehicleContext || workshop.id === vehicleContext),
    )
    const primary =
      vehicle &&
      directory.links.find(
        (link) =>
          link.workshopVehicleId === vehicle.workshop.id &&
          !link.removedAt &&
          link.isPrimaryContact,
      )
    const customer = directory.customers.find(
      ({ id, archivedAt }) =>
        !archivedAt &&
        id === (customerContext ?? (basis.customerId || primary?.customerId)),
    )
    return {
      ...basis,
      workshopVehicleId: vehicle?.workshop.id ?? basis.workshopVehicleId,
      customerId: customer?.id ?? basis.customerId,
    }
  })
  const [review, setReview] = useState({
    resolutionNotes: revision?.resolutionNotes ?? '',
    reviewedChanges: revision?.reviewedChanges ?? false,
  })
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify([basis, review]),
  )
  const [message, setMessage] = useState<ErrorKey | 'draftSaved' | undefined>(
    () => location.state?.quotationError,
  )
  const [saving, setSaving] = useState(false)
  const [finalCheck, setFinalCheck] = useState(
    Boolean(location.state?.quotationError),
  )
  const [suggested, setSuggested] = useState(false)
  const bypass = useRef(false)
  const dirty = JSON.stringify([content, review]) !== baseline
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !bypass.current && currentLocation.key !== nextLocation.key,
  )
  const linkedRequest = quotes.requests.find(
    ({ id }) => id === revision?.linkedRequestId,
  )
  const amounts = draftAmounts(content)
  const vehicles = directory.vehicles.filter(
    ({ workshop }) => !workshop.archivedAt,
  )
  const customers = directory.customers.filter(({ archivedAt }) => !archivedAt)
  const activeLinks = directory.links.filter(
    (link) =>
      !link.removedAt && link.workshopVehicleId === content.workshopVehicleId,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t('unsavedQuotation'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, t])

  useEffect(() => {
    if (!dirty) return
    function beforeUnload(event: BeforeUnloadEvent) {
      if (bypass.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty])

  function change<K extends keyof DraftContent>(
    key: K,
    value: DraftContent[K],
  ) {
    setContent((previous) => ({ ...previous, [key]: value }))
  }

  function selectVehicle(id: string) {
    const primary = directory.links.find(
      (link) =>
        link.workshopVehicleId === id &&
        !link.removedAt &&
        link.isPrimaryContact &&
        customers.some((customer) => customer.id === link.customerId),
    )
    const useSuggestion = Boolean(primary && (!content.customerId || suggested))
    setSuggested(useSuggestion)
    setContent((previous) => ({
      ...previous,
      workshopVehicleId: id,
      customerId: useSuggestion
        ? (primary?.customerId ?? '')
        : previous.customerId,
    }))
  }

  function moveItem(index: number, direction: -1 | 1) {
    const next = index + direction
    if (next < 0 || next >= content.items.length) return
    const items = [...content.items]
    ;[items[index], items[next]] = [items[next], items[index]]
    change('items', items)
  }

  async function save(
    action: 'draft' | 'finalize' | 'preview' | 'vehicle' | 'customer',
  ) {
    if (saving) return
    setSaving(true)
    setMessage(undefined)
    setFinalCheck(action === 'finalize')
    try {
      const result = await quotationRepository.saveDraft(
        content,
        revision?.id,
        review,
      )
      if (!result.ok) {
        setMessage(result.error)
        return
      }
      const id = result.id
      setBaseline(JSON.stringify([content, review]))
      if (action === 'finalize') {
        const final = await quotationRepository.finalize(id)
        if (!final.ok) {
          if (!revision) {
            bypass.current = true
            void navigate(`/quotations/${id}/edit`, {
              replace: true,
              state: { quotationError: final.error },
            })
          } else setMessage(final.error)
          return
        }
      }
      if (action === 'draft' && revision) {
        setMessage('draftSaved')
        return
      }
      const paths = {
        draft: `/quotations/${id}/edit`,
        finalize: `/quotations/${id}`,
        preview: `/quotations/${id}/preview`,
        vehicle: `/vehicles/new?quotationId=${encodeURIComponent(id)}`,
        customer: `/customers/new?quotationId=${encodeURIComponent(id)}`,
      }
      bypass.current = true
      void navigate(paths[action], {
        replace: action === 'draft' || action === 'finalize',
      })
    } catch {
      setMessage('quotationActionUnavailable')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <BackToQuotations />
      <header>
        <h1 className="text-3xl font-bold">
          {t(revision ? 'editDraft' : 'newQuotation')}
        </h1>
        {revision?.reference && (
          <p className="mt-1 text-muted-foreground">
            {revision.reference} ·{' '}
            {t('revisionNumber', { number: revision.revisionNumber })}
          </p>
        )}
      </header>
      <p className="text-sm text-muted-foreground">{t('vehicleDemoNotice')}</p>
      <TemporaryStorageNotice show={quotes.temporary || directory.temporary} />
      {message && (
        <p
          role={message === 'draftSaved' ? 'status' : 'alert'}
          className={
            message === 'draftSaved' ? 'text-success' : 'text-destructive'
          }
        >
          {t(message)}
        </p>
      )}
      <form
        className="space-y-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void save('draft')
        }}
      >
        <fieldset className="min-w-0 space-y-4" disabled={saving}>
          <Card className="space-y-3 p-4">
            <h2 className="font-semibold">{t('quotationContext')}</h2>
            <AssociationPicker
              kind="vehicle"
              options={vehicles.map(vehicleOption)}
              value={content.workshopVehicleId}
              onChange={selectVehicle}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void save('vehicle')}
            >
              {t('registerVehicle')}
            </Button>
            <AssociationPicker
              kind="customer"
              options={customers.map((entry) => {
                const option = customerOption(entry, (query) =>
                  matchesCustomer(entry, [], query),
                )
                return {
                  ...option,
                  label: `${option.label} · ${t(activeLinks.some(({ customerId }) => customerId === entry.id) ? 'associatedCustomer' : 'otherWorkshopCustomer')}`,
                }
              })}
              value={content.customerId}
              onChange={(id) => {
                setSuggested(false)
                change('customerId', id)
              }}
            />
            {suggested && (
              <p role="status" className="text-sm text-muted-foreground">
                {t('primarySuggestion')}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => void save('customer')}
            >
              {t('newCustomer')}
            </Button>
            <Field id="quotation-title" label={t('quotationTitle')}>
              <Input
                id="quotation-title"
                maxLength={150}
                value={content.title}
                onChange={(event) => change('title', event.currentTarget.value)}
              />
            </Field>
          </Card>
          {linkedRequest?.status === 'open' && (
            <Card className="space-y-3 p-4">
              <h2 className="font-semibold">{t('requestReview')}</h2>
              {linkedRequest.comments && (
                <p className="text-sm break-words whitespace-pre-wrap">
                  {linkedRequest.comments}
                </p>
              )}
              {linkedRequest.excludedItemIds.length > 0 && (
                <ul className="list-disc ps-5 text-sm">
                  {quotes.revisions
                    .find((item) => item.id === linkedRequest.revisionId)
                    ?.snapshot?.items.filter((item) =>
                      linkedRequest.excludedItemIds.includes(item.id),
                    )
                    .map((item) => (
                      <li key={item.id}>{item.description}</li>
                    ))}
                </ul>
              )}
              <Field id="quotation-resolution" label={t('resolutionNotes')}>
                <textarea
                  id="quotation-resolution"
                  className={fieldStyle}
                  maxLength={2000}
                  value={review.resolutionNotes}
                  onChange={(event) =>
                    setReview({
                      ...review,
                      resolutionNotes: event.currentTarget.value,
                    })
                  }
                />
              </Field>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={review.reviewedChanges}
                  onChange={(event) =>
                    setReview({
                      ...review,
                      reviewedChanges: event.currentTarget.checked,
                    })
                  }
                />
                {t('reviewedChanges')}
              </label>
            </Card>
          )}
          <Card className="space-y-3 p-4">
            <h2 className="font-semibold">{t('quotationItems')}</h2>
            {content.items.map((item, index) => (
              <ItemEditor
                key={item.id}
                item={item}
                index={index}
                last={index === content.items.length - 1}
                finalCheck={finalCheck}
                total={amounts?.totals.lines[index]?.amountCents}
                excluded={Boolean(
                  linkedRequest?.excludedItemIds.includes(item.id),
                )}
                onChange={(value) =>
                  change(
                    'items',
                    content.items.map((entry) =>
                      entry.id === item.id ? value : entry,
                    ),
                  )
                }
                onRemove={() =>
                  change(
                    'items',
                    content.items.filter((entry) => entry.id !== item.id),
                  )
                }
                onMove={(direction) => moveItem(index, direction)}
              />
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={content.items.length >= maxItems}
              onClick={() => change('items', [...content.items, newItem()])}
            >
              {t('addItem')}
            </Button>
          </Card>
          <div className="grid gap-3 md:grid-cols-2">
            <Card className="space-y-3 p-4">
              <Field
                id="quotation-discount"
                label={t('discountPercent')}
                error={
                  message === 'invalidQuotationDiscount'
                    ? t(message)
                    : undefined
                }
              >
                <Input
                  id="quotation-discount"
                  inputMode="decimal"
                  maxLength={7}
                  value={content.discount}
                  onChange={(event) =>
                    change('discount', event.currentTarget.value)
                  }
                />
              </Field>
              <Field
                id="quotation-validity"
                label={t('quotationValidityDays')}
                error={
                  message === 'invalidQuotationValidity'
                    ? t(message)
                    : undefined
                }
              >
                <Input
                  id="quotation-validity"
                  inputMode="numeric"
                  maxLength={3}
                  value={content.validityDays}
                  onChange={(event) =>
                    change('validityDays', event.currentTarget.value)
                  }
                />
              </Field>
              <Totals
                totals={amounts?.totals}
                discountBps={amounts?.discountBps}
              />
            </Card>
            <Card className="space-y-3 p-4">
              <Field
                id="quotation-customer-notes"
                label={t('customerObservations')}
              >
                <textarea
                  id="quotation-customer-notes"
                  className={fieldStyle}
                  rows={3}
                  maxLength={2000}
                  value={content.customerNotes}
                  onChange={(event) =>
                    change('customerNotes', event.currentTarget.value)
                  }
                />
              </Field>
              <Field id="quotation-private-notes" label={t('internalNotes')}>
                <textarea
                  id="quotation-private-notes"
                  className={fieldStyle}
                  rows={3}
                  maxLength={2000}
                  value={content.internalNotes}
                  onChange={(event) =>
                    change('internalNotes', event.currentTarget.value)
                  }
                />
              </Field>
            </Card>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="outline">
              {t('saveDraft')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void save('preview')}
            >
              {t('quotationPreview')}
            </Button>
            <Button type="button" onClick={() => void save('finalize')}>
              {t('finalizeQuotation')}
            </Button>
            {revision && (
              <Button asChild variant="outline">
                <Link to={`/quotations/${revision.id}`}>{t('cancel')}</Link>
              </Button>
            )}
          </div>
        </fieldset>
      </form>
    </div>
  )
}

export function QuotationEditor() {
  const { revisionId } = useParams()
  const [query] = useSearchParams()
  const { state, reload } = useQuotations()
  if (state.kind !== 'ready')
    return <QuotationLoad state={state} retry={reload} />
  const revision = state.quotes.revisions.find(({ id }) => id === revisionId)
  if (revisionId && !revision) return <MissingQuotation />
  if (revision && revision.status !== 'DRAFT')
    return (
      <Card className="space-y-3 p-4">
        <BackToQuotations />
        <StatusLink revision={revision} />
      </Card>
    )
  return (
    <Editor
      key={`${revisionId ?? 'new'}:${query.toString()}`}
      revision={revision}
      directory={state.directory}
      quotes={state.quotes}
      vehicleContext={query.get('vehicleId')}
      customerContext={query.get('customerId')}
    />
  )
}

function StatusLink({ revision }: { revision: Revision }) {
  const { t } = useTranslation()
  return (
    <Button asChild variant="outline">
      <Link to={`/quotations/${revision.id}`}>{t('backToQuotation')}</Link>
    </Button>
  )
}
