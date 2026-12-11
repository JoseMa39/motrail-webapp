import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Field, Input, Select } from '../../components/ui/form'
import { Button, Card } from '../../components/ui/primitives'
import { formatNumber } from '../../localization'
import { normalizeSearch } from '../vehicles/catalogue'
import { normalizePlate } from '../vehicles/domain'
import { TemporaryStorageNotice } from '../vehicles/vehicle-ui'
import { effectiveRevisions, statuses } from './domain'
import {
  dayLabel,
  euro,
  QuotationLoad,
  quoteIdentity,
  StatusBadge,
  useQuotations,
} from './quotation-ui'

const counterStatuses = [
  'DRAFT',
  'FINALIZED',
  'PENDING',
  'CHANGES_REQUESTED',
  'ACCEPTED',
] as const
const sorts = [
  'newestFirst',
  'oldestFirst',
  'highestAmount',
  'lowestAmount',
] as const

export function QuotationList() {
  const { t } = useTranslation()
  const { state, reload } = useQuotations()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState<(typeof sorts)[number]>('newestFirst')
  const rows =
    state.kind === 'ready'
      ? effectiveRevisions(state.quotes.revisions).map((revision) => ({
          revision,
          ...quoteIdentity(revision, state.directory),
        }))
      : []
  const query = normalizeSearch(search)
  const plateQuery = normalizePlate(search)
  const filtered = rows
    .filter(
      ({ revision, vehicleText, customerText, vehicle }) =>
        (!status || revision.status === status) &&
        (normalizeSearch(
          `${revision.reference ?? ''} ${vehicleText} ${customerText}`,
        ).includes(query) ||
          Boolean(
            plateQuery &&
            normalizePlate(
              revision.snapshot?.vehicle.plate ?? vehicleText,
            ).includes(plateQuery) &&
            (vehicle || revision.snapshot),
          )),
    )
    .sort((a, b) => {
      if (sort === 'highestAmount' || sort === 'lowestAmount') {
        if (a.total === undefined) return b.total === undefined ? 0 : 1
        if (b.total === undefined) return -1
        return sort === 'highestAmount' ? b.total - a.total : a.total - b.total
      }
      return sort === 'oldestFirst'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date)
    })
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{t('quotations')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('quotationListDescription')}
          </p>
        </div>
        <Button asChild>
          <Link to="/quotations/new">
            <Plus size={19} aria-hidden="true" />
            {t('newQuotation')}
          </Link>
        </Button>
      </header>
      {state.kind !== 'ready' ? (
        <QuotationLoad state={state} retry={reload} />
      ) : (
        <>
          <TemporaryStorageNotice
            show={state.quotes.temporary || state.directory.temporary}
          />
          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            {counterStatuses.map((item) => (
              <Card className="p-3" key={item}>
                <dt className="text-sm text-muted-foreground">{t(item)}</dt>
                <dd className="text-xl font-bold">
                  {formatNumber(
                    rows.filter(({ revision }) => revision.status === item)
                      .length,
                  )}
                </dd>
              </Card>
            ))}
          </dl>
          <Card className="grid gap-3 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Field id="quotation-search" label={t('quotationSearch')}>
              <Input
                id="quotation-search"
                type="search"
                value={search}
                placeholder={t('quotationSearchPlaceholder')}
                onChange={(event) => setSearch(event.currentTarget.value)}
              />
            </Field>
            <Field id="quotation-status-filter" label={t('quotationStatus')}>
              <Select
                id="quotation-status-filter"
                value={status}
                onChange={(event) => setStatus(event.currentTarget.value)}
              >
                <option value="">{t('allStatuses')}</option>
                {statuses.map((item) => (
                  <option value={item} key={item}>
                    {t(item)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="quotation-sort" label={t('quotationSort')}>
              <Select
                id="quotation-sort"
                value={sort}
                onChange={(event) => {
                  const value = sorts.find(
                    (item) => item === event.currentTarget.value,
                  )
                  if (value) setSort(value)
                }}
              >
                {sorts.map((item) => (
                  <option value={item} key={item}>
                    {t(item)}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
          {filtered.length ? (
            <Card className="divide-y divide-border">
              <div
                aria-hidden="true"
                className="hidden gap-3 px-4 py-3 text-sm font-semibold text-muted-foreground lg:grid lg:grid-cols-[1.2fr_1.7fr_1.4fr_1fr_0.8fr]"
              >
                <span>{t('quotationReference')}</span>
                <span>
                  {t('vehicleName')} · {t('customerName')}
                </span>
                <span>{t('quotationStatus')}</span>
                <span>{t('quotationDate')}</span>
                <span>{t('quotationAmount')}</span>
              </div>
              <ul className="divide-y divide-border">
                {filtered.map(
                  ({ revision, vehicleText, customerText, total, date }) => (
                    <li
                      key={revision.id}
                      className="grid min-w-0 grid-cols-2 items-center gap-2 p-4 text-sm lg:grid-cols-[1.2fr_1.7fr_1.4fr_1fr_0.8fr] lg:gap-3"
                    >
                      <div className="min-w-0">
                        <Link
                          className="inline-flex min-h-11 items-center font-semibold break-words underline"
                          to={`/quotations/${revision.id}`}
                        >
                          {revision.reference ||
                            revision.content.title ||
                            t('draftReference')}
                        </Link>
                        <p className="text-muted-foreground">
                          {t('revisionNumber', {
                            number: revision.revisionNumber,
                          })}
                        </p>
                      </div>
                      <div className="min-w-0 break-words">
                        <p>{vehicleText || t('notRecorded')}</p>
                        {customerText && (
                          <p className="text-muted-foreground">
                            {customerText}
                          </p>
                        )}
                      </div>
                      <div>
                        <StatusBadge status={revision.status} />
                        <time
                          dateTime={date}
                          className="mt-1 block text-muted-foreground lg:hidden"
                        >
                          {dayLabel(date)}
                        </time>
                      </div>
                      <time
                        dateTime={date}
                        className="hidden text-muted-foreground lg:block"
                      >
                        {dayLabel(date)}
                      </time>
                      <p className="text-right font-semibold tabular-nums lg:text-left">
                        {total === undefined ? t('notRecorded') : euro(total)}
                      </p>
                    </li>
                  ),
                )}
              </ul>
            </Card>
          ) : (
            <Card className="p-4">
              <p role="status">
                {t(rows.length ? 'noQuotationResults' : 'noQuotations')}
              </p>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
