import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { Button, Card } from '../../components/ui/primitives'
import { buildDocument, demoWorkshopProfile } from './domain'
import type { Revision } from './domain'
import { quotationDocument } from './quotation-document'
import {
  MissingQuotation,
  QuotationLoad,
  quoteIdentity,
  useQuotations,
} from './quotation-ui'

export function PdfButton({ revision }: { revision: Revision }) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const snapshot = revision.snapshot
  if (!snapshot) return null

  async function download() {
    if (!snapshot || busy) return
    setBusy(true)
    setFailed(false)
    try {
      const { downloadQuotationPdf } = await import('./pdf')
      downloadQuotationPdf(snapshot, revision.id)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Button type="button" disabled={busy} onClick={() => void download()}>
        {t('pdfDownload')}
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t('pdfDownloadError')}
        </p>
      )}
    </div>
  )
}

export function QuotationPreview() {
  const { t } = useTranslation()
  const { revisionId } = useParams()
  const { state, reload } = useQuotations()
  if (state.kind !== 'ready')
    return <QuotationLoad state={state} retry={reload} />
  const revision = state.quotes.revisions.find(({ id }) => id === revisionId)
  if (!revision) return <MissingQuotation />
  const { customerText, vehicleText } = quoteIdentity(revision, state.directory)
  const snapshot =
    revision.snapshot ??
    buildDocument(revision.content, {
      workshop: demoWorkshopProfile,
      customer: { name: customerText || t('notRecorded') },
      vehicle: { name: vehicleText || t('notRecorded'), plate: '' },
      reference: t('draftReference'),
      revisionNumber: revision.revisionNumber,
      issuedAt: revision.createdAt,
    })
  const document = snapshot ? quotationDocument(snapshot) : undefined

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link to={`/quotations/${revision.id}`}>{t('backToQuotation')}</Link>
        </Button>
        <PdfButton revision={revision} />
        {revision.status === 'DRAFT' && (
          <Button asChild variant="outline">
            <Link to={`/quotations/${revision.id}/edit`}>{t('editDraft')}</Link>
          </Button>
        )}
      </div>
      <Card>
        <article className="space-y-4 p-4 sm:p-8">
          <header className="space-y-1">
            <p className="text-xl font-bold">
              {snapshot?.workshop.name ?? demoWorkshopProfile.name}
            </p>
            {document?.workshop.slice(1).map((line) => (
              <p
                key={line}
                className="break-words text-sm text-muted-foreground"
              >
                {line}
              </p>
            ))}
            <h1 className="text-2xl font-bold">
              {t(revision.snapshot ? 'quotationDocumentTitle' : 'draftPreview')}
            </h1>
            {document?.metadata.map((line) => (
              <p className="text-sm text-muted-foreground" key={line}>
                {line}
              </p>
            ))}
          </header>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <h2 className="font-semibold">{t('customerName')}</h2>
              {(document?.customer ?? [customerText || t('notRecorded')]).map(
                (line) => (
                  <p className="break-words text-sm" key={line}>
                    {line}
                  </p>
                ),
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold">{t('vehicleName')}</h2>
              {(document?.vehicle ?? [vehicleText || t('notRecorded')])
                .filter(Boolean)
                .map((line) => (
                  <p className="break-words text-sm" key={line}>
                    {line}
                  </p>
                ))}
            </div>
          </div>
          {revision.content.title && (
            <p className="break-words font-bold">
              {snapshot?.title ?? revision.content.title}
            </p>
          )}
          <section aria-label={t('quotationItems')}>
            <h2 className="border-b border-border pb-2 font-semibold">
              {t('quotationItems')}
            </h2>
            <ul className="divide-y divide-border">
              {document
                ? document.rows.map((row, index) => (
                    <li
                      className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                      key={snapshot?.items[index].id}
                    >
                      <div className="min-w-0 break-words">
                        <p className="font-semibold">{row.description}</p>
                        <p className="text-muted-foreground">
                          {row.classification}
                        </p>
                        <p>
                          {row.quantity} × {row.unitPrice} ·{' '}
                          {t('vatLabel', { rate: row.tax.replace(' %', '') })}
                        </p>
                      </div>
                      <p className="font-semibold">{row.amount}</p>
                    </li>
                  ))
                : revision.content.items.map((item) => (
                    <li className="py-2 text-sm" key={item.id}>
                      {item.description || t('notRecorded')} ·{' '}
                      {t(item.priority)}
                    </li>
                  ))}
            </ul>
          </section>
          {document ? (
            <dl className="space-y-2 border-t border-border pt-3 text-sm">
              {document.totals.map(([label, amount], index) => (
                <div
                  className={`flex justify-between gap-2 ${index === document.totals.length - 1 ? 'font-bold' : ''}`}
                  key={label}
                >
                  <dt>{label}</dt>
                  <dd>{amount}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('amountUnavailable')}
            </p>
          )}
          {(snapshot?.customerNotes ?? revision.content.customerNotes) && (
            <section>
              <h2 className="font-semibold">{t('customerObservations')}</h2>
              <p className="break-words whitespace-pre-wrap text-sm">
                {snapshot?.customerNotes ?? revision.content.customerNotes}
              </p>
            </section>
          )}
          <footer className="border-t border-border pt-3 text-xs text-muted-foreground">
            {t('demoDocument')} · {t('generatedWithMotRail')}
          </footer>
        </article>
      </Card>
    </div>
  )
}
