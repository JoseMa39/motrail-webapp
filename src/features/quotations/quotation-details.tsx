import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { ConfirmAction } from '../../components/ui/confirm-action'
import { Field, Select, fieldStyle } from '../../components/ui/form'
import { Badge, Button, Card } from '../../components/ui/primitives'
import { formatNumber, formatTimestamp } from '../../localization'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import {
  draftAmounts,
  effectiveRevisions,
  replaceable,
  requestChannels,
} from './domain'
import type { ChangeRequest, RequestChannel, Revision } from './domain'
import { PdfButton } from './quotation-preview'
import {
  BackToQuotations,
  dayLabel,
  euro,
  MissingQuotation,
  percentage,
  QuotationLoad,
  quoteIdentity,
  StatusBadge,
  Totals,
  useQuotations,
} from './quotation-ui'
import type { DirectorySnapshot } from './quotation-ui'
import { quotationRepository } from './repository'
import type { QuotationResult, QuotationSnapshot } from './repository'

type ErrorKey = Extract<QuotationResult, { ok: false }>['error']
type Run = (
  action: () => Promise<QuotationResult>,
  destination?: (id: string) => string,
) => Promise<boolean>

function ChangeRequestForm({
  revision,
  run,
  saving,
}: {
  revision: Revision
  run: Run
  saving: boolean
}) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<string[]>([])
  const [comments, setComments] = useState('')
  const [channel, setChannel] = useState<RequestChannel>('phone')
  return (
    <details className="rounded-lg border border-border p-3">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">
        {t('recordChangeRequest')}
      </summary>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          void run(() =>
            quotationRepository.request(revision.id, {
              excludedItemIds: selected,
              comments,
              channel,
            }),
          ).then((saved) => {
            if (saved) {
              setSelected([])
              setComments('')
            }
          })
        }}
      >
        <fieldset className="space-y-1">
          <legend className="text-sm font-semibold">
            {t('excludedItems')}
          </legend>
          {revision.snapshot?.items.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked
                  setSelected((previous) =>
                    checked
                      ? [...previous, item.id]
                      : previous.filter((id) => id !== item.id),
                  )
                }}
              />
              <span className="min-w-0 break-words">
                {item.description} · {t(item.priority)}
              </span>
            </label>
          ))}
        </fieldset>
        <Field id="change-source" label={t('requestSource')}>
          <Select
            id="change-source"
            value={channel}
            onChange={(event) => {
              const value = requestChannels.find(
                (entry) => entry === event.currentTarget.value,
              )
              if (value) setChannel(value)
            }}
          >
            {requestChannels.map((entry) => (
              <option value={entry} key={entry}>
                {t(entry)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="change-comments" label={t('requestComments')}>
          <textarea
            id="change-comments"
            className={fieldStyle}
            maxLength={2000}
            value={comments}
            onChange={(event) => setComments(event.currentTarget.value)}
          />
        </Field>
        <Button type="submit" disabled={saving}>
          {t('saveChangeRequest')}
        </Button>
      </form>
    </details>
  )
}

function RequestRow({
  request,
  revision,
  canReplace,
  run,
  saving,
}: {
  request: ChangeRequest
  revision: Revision
  canReplace: boolean
  run: Run
  saving: boolean
}) {
  const { t } = useTranslation()
  const [notes, setNotes] = useState('')
  const status =
    request.status === 'open'
      ? 'requestOpen'
      : request.status === 'resolved'
        ? 'requestResolved'
        : 'requestDeclined'
  const excluded =
    revision.snapshot?.items.filter(({ id }) =>
      request.excludedItemIds.includes(id),
    ) ?? []
  const id = `request-${request.id}-resolution`
  return (
    <li className="space-y-2 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={request.status === 'open' ? 'warning' : undefined}>
          {t(status)}
        </Badge>
        <span>{t(request.channel)}</span>
        <time className="text-muted-foreground" dateTime={request.createdAt}>
          {formatTimestamp(new Date(request.createdAt))}
        </time>
      </div>
      {excluded.length > 0 && (
        <div>
          <p className="font-semibold">{t('excludedItems')}</p>
          <ul className="list-disc ps-5">
            {excluded.map((item) => (
              <li className="break-words" key={item.id}>
                {item.description} · {t(item.priority)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {request.comments && (
        <p className="break-words whitespace-pre-wrap">{request.comments}</p>
      )}
      {request.resolutionNotes && (
        <p className="break-words">
          <span className="font-semibold">{t('resolutionNotes')}: </span>
          {request.resolutionNotes}
        </p>
      )}
      {request.resultingRevisionId && (
        <Link
          className="inline-flex min-h-11 items-center underline"
          to={`/quotations/${request.resultingRevisionId}`}
        >
          {t('resultingRevision')}
        </Link>
      )}
      {request.status === 'open' && (
        <div className="space-y-2">
          {canReplace && (
            <Button
              variant="outline"
              type="button"
              disabled={saving}
              onClick={() =>
                void run(
                  () => quotationRepository.replace(revision.id, request.id),
                  (draft) => `/quotations/${draft}/edit`,
                )
              }
            >
              {t('createRevision')}
            </Button>
          )}
          <Field id={id} label={t('resolutionNotes')}>
            <textarea
              id={id}
              className={fieldStyle}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.currentTarget.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              type="button"
              disabled={saving}
              onClick={() =>
                void run(() =>
                  quotationRepository.closeRequest(
                    request.id,
                    'resolved',
                    notes,
                  ),
                )
              }
            >
              {t('resolveRequest')}
            </Button>
            <Button
              variant="outline"
              type="button"
              disabled={saving}
              onClick={() =>
                void run(() =>
                  quotationRepository.closeRequest(
                    request.id,
                    'declined',
                    notes,
                  ),
                )
              }
            >
              {t('declineRequest')}
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}

function Details({
  revision,
  data,
  directory,
  reload,
}: {
  revision: Revision
  data: QuotationSnapshot
  directory: DirectorySnapshot
  reload: () => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [error, setError] = useState<ErrorKey>()
  const [notice, setNotice] = useState(false)
  const [saving, setSaving] = useState(false)
  const identity = quoteIdentity(revision, directory)
  const current = effectiveRevisions(data.revisions).find(
    ({ groupId }) => groupId === revision.groupId,
  )
  const effective = current?.id === revision.id
  const group = data.revisions
    .filter(({ groupId }) => groupId === revision.groupId)
    .sort((a, b) => b.revisionNumber - a.revisionNumber)
  const replacement = group.find(
    ({ id, status }) => status === 'DRAFT' && id !== revision.id,
  )
  const canReplace = effective && !replacement && replaceable(revision.status)
  const requests = data.requests.filter(
    ({ revisionId }) => revisionId === revision.id,
  )
  const canRequest =
    effective &&
    (revision.status === 'PENDING' || revision.status === 'CHANGES_REQUESTED')
  const history = data.events
    .filter(({ revisionId }) => revisionId === revision.id)
    .reverse()
  const amounts = revision.snapshot ?? draftAmounts(revision.content)
  const items = revision.snapshot?.items ?? revision.content.items

  const run: Run = async (action, destination) => {
    if (saving) return false
    setSaving(true)
    setError(undefined)
    setNotice(false)
    try {
      const result = await action()
      if (!result.ok) {
        setError(result.error)
        reload()
        return false
      }
      if (destination) void navigate(destination(result.id))
      else {
        setNotice(true)
        reload()
      }
      return true
    } catch {
      setError('quotationActionUnavailable')
      return false
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <BackToQuotations />
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{t('quotationDetails')}</p>
        <h1 className="text-3xl font-bold break-words">
          {revision.reference || revision.content.title || t('draftReference')}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={revision.status} />
          <Badge>
            {t('revisionNumber', { number: revision.revisionNumber })}
          </Badge>
          {effective && <Badge>{t('currentRevision')}</Badge>}
        </div>
      </header>
      <TemporaryStorageNotice show={data.temporary || directory.temporary} />
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
      {notice && (
        <p role="status" className="text-success">
          {t('quotationActionDone')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link to={`/quotations/${revision.id}/preview`}>
            {t('quotationPreview')}
          </Link>
        </Button>
        <PdfButton revision={revision} />
        {revision.status === 'DRAFT' && (
          <>
            <Button asChild>
              <Link to={`/quotations/${revision.id}/edit`}>
                {t('editDraft')}
              </Link>
            </Button>
            <ConfirmAction
              label={t('discardDraft')}
              description={t('discardDraftDescription')}
              confirm={t('discardDraft')}
              disabled={saving}
              onConfirm={() =>
                void run(
                  () => quotationRepository.discard(revision.id),
                  () =>
                    revision.previousRevisionId
                      ? `/quotations/${revision.previousRevisionId}`
                      : '/quotations',
                )
              }
            />
          </>
        )}
        <Button
          variant="outline"
          type="button"
          disabled={saving}
          onClick={() =>
            void run(
              () => quotationRepository.duplicate(revision.id),
              (id) => `/quotations/${id}/edit`,
            )
          }
        >
          {t('duplicateQuotation')}
        </Button>
        {canReplace && !requests.some(({ status }) => status === 'open') && (
          <Button
            variant="outline"
            type="button"
            disabled={saving}
            onClick={() =>
              void run(
                () => quotationRepository.replace(revision.id),
                (id) => `/quotations/${id}/edit`,
              )
            }
          >
            {t('createRevision')}
          </Button>
        )}
        {replacement && (
          <Button asChild variant="outline">
            <Link to={`/quotations/${replacement.id}/edit`}>
              {t('openReplacement')}
            </Link>
          </Button>
        )}
        {effective && revision.status === 'FINALIZED' && (
          <Button
            type="button"
            disabled={saving}
            onClick={() =>
              void run(() =>
                quotationRepository.transition(revision.id, 'PENDING'),
              )
            }
          >
            {t('recordDelivery')}
          </Button>
        )}
        {effective && revision.status === 'PENDING' && (
          <>
            <ConfirmAction
              label={t('recordAcceptance')}
              description={t('manualDecision')}
              confirm={t('recordAcceptance')}
              disabled={saving}
              onConfirm={() =>
                void run(() =>
                  quotationRepository.transition(revision.id, 'ACCEPTED'),
                )
              }
            />
            <ConfirmAction
              label={t('recordRejection')}
              description={t('manualDecision')}
              confirm={t('recordRejection')}
              disabled={saving}
              onConfirm={() =>
                void run(() =>
                  quotationRepository.transition(revision.id, 'REJECTED'),
                )
              }
            />
          </>
        )}
        {effective && replaceable(revision.status) && (
          <ConfirmAction
            label={t('cancelQuotation')}
            description={t('cancelQuotationDescription')}
            confirm={t('cancelQuotation')}
            disabled={saving}
            onConfirm={() =>
              void run(() =>
                quotationRepository.transition(revision.id, 'CANCELLED'),
              )
            }
          />
        )}
      </div>
      <Card className="space-y-3 p-4">
        {(revision.snapshot?.title ?? revision.content.title) && (
          <h2 className="font-bold break-words">
            {revision.snapshot?.title ?? revision.content.title}
          </h2>
        )}
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-muted-foreground">{t('vehicleName')}</dt>
            <dd className="break-words">
              {identity.vehicle ? (
                <Link
                  className="inline-flex min-h-11 items-center underline"
                  to={`/vehicles/${identity.vehicle.vehicle.id}`}
                >
                  {identity.vehicleText}
                </Link>
              ) : (
                identity.vehicleText || t('notRecorded')
              )}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">{t('customerName')}</dt>
            <dd className="break-words">
              {identity.customer ? (
                <Link
                  className="inline-flex min-h-11 items-center underline"
                  to={`/customers/${identity.customer.id}`}
                >
                  {identity.customerText}
                </Link>
              ) : (
                identity.customerText || t('notRecorded')
              )}
            </dd>
          </div>
          {revision.snapshot && (
            <>
              <div>
                <dt className="text-muted-foreground">
                  {t('quotationIssuedAt')}
                </dt>
                <dd>{dayLabel(revision.snapshot.issuedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  {t('quotationExpiry')}
                </dt>
                <dd>{dayLabel(revision.snapshot.validUntil)}</dd>
              </div>
            </>
          )}
        </dl>
      </Card>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="space-y-2 p-4">
          <h2 className="font-semibold">{t('quotationItems')}</h2>
          {items.length > 0 ? (
            <ul className="divide-y divide-border">
              {items.map((item, index) => {
                const line = amounts?.totals.lines[index]
                return (
                  <li
                    className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                    key={item.id}
                  >
                    <div className="min-w-0 break-words">
                      <p className="font-semibold">
                        {item.description || t('notRecorded')}
                      </p>
                      <p className="text-muted-foreground">
                        {t(item.type)} · {t(item.priority)}
                      </p>
                      {line && (
                        <p>
                          {formatNumber(line.quantityMilli / 1000)} ×{' '}
                          {euro(line.unitPriceCents)} ·{' '}
                          {t('vatLabel', { rate: percentage(line.taxRateBps) })}
                        </p>
                      )}
                    </div>
                    {line && <strong>{euro(line.amountCents)}</strong>}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t('notRecorded')}</p>
          )}
        </Card>
        <Card className="p-4">
          <Totals totals={amounts?.totals} discountBps={amounts?.discountBps} />
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-2 p-4">
          <h2 className="font-semibold">{t('customerObservations')}</h2>
          <p className="break-words whitespace-pre-wrap text-sm">
            {(revision.snapshot?.customerNotes ??
              revision.content.customerNotes) ||
              t('notRecorded')}
          </p>
        </Card>
        <Card className="space-y-2 p-4">
          <h2 className="font-semibold">{t('internalNotes')}</h2>
          <p className="break-words whitespace-pre-wrap text-sm">
            {revision.content.internalNotes || t('notRecorded')}
          </p>
        </Card>
      </div>
      {(canRequest || requests.length > 0) && (
        <Card>
          <section
            aria-labelledby="quotation-requests"
            className="space-y-3 p-4"
          >
            <h2 id="quotation-requests" className="font-semibold">
              {t('changeRequests')}
            </h2>
            {canRequest && (
              <ChangeRequestForm
                revision={revision}
                run={run}
                saving={saving}
              />
            )}
            {requests.length > 0 && (
              <ul className="divide-y divide-border">
                {requests.map((request) => (
                  <RequestRow
                    key={request.id}
                    request={request}
                    revision={revision}
                    canReplace={canReplace}
                    run={run}
                    saving={saving}
                  />
                ))}
              </ul>
            )}
          </section>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <section aria-labelledby="quote-revisions" className="space-y-2 p-4">
            <h2 id="quote-revisions" className="font-semibold">
              {t('revisionHistory')}
            </h2>
            <ul className="divide-y divide-border">
              {group.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <Link
                    aria-current={item.id === revision.id ? 'page' : undefined}
                    to={`/quotations/${item.id}`}
                    className="inline-flex min-h-11 items-center gap-2 underline"
                  >
                    {t('revisionNumber', { number: item.revisionNumber })}
                  </Link>
                  {item.id === current?.id && (
                    <Badge>{t('currentRevision')}</Badge>
                  )}
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </section>
        </Card>
        <Card>
          <section aria-labelledby="quote-history" className="space-y-2 p-4">
            <h2 id="quote-history" className="font-semibold">
              {t('statusHistory')}
            </h2>
            <ol className="divide-y divide-border">
              {history.map((event) => (
                <li key={event.id} className="py-2 text-sm">
                  <p className="font-semibold">{t(event.newStatus)}</p>
                  <p className="text-muted-foreground">
                    {t(
                      event.source === 'workshopReportedCustomer'
                        ? event.newStatus === 'CHANGES_REQUESTED'
                          ? 'customerRequestRecorded'
                          : 'manualDecision'
                        : event.source === 'system'
                          ? 'systemSource'
                          : 'workshopSource',
                    )}
                  </p>
                  <time
                    className="text-muted-foreground"
                    dateTime={event.createdAt}
                  >
                    {formatTimestamp(new Date(event.createdAt))}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        </Card>
      </div>
    </div>
  )
}

export function QuotationDetails() {
  const { revisionId } = useParams()
  const { state, reload } = useQuotations()
  if (state.kind !== 'ready')
    return <QuotationLoad state={state} retry={reload} />
  const quote = state.quotes.revisions.find(({ id }) => id === revisionId)
  if (!quote) return <MissingQuotation />
  return (
    <Details
      key={quote.id}
      revision={quote}
      data={state.quotes}
      directory={state.directory}
      reload={reload}
    />
  )
}
