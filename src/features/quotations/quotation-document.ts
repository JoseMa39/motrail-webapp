import { i18n } from '../../i18n'
import { locale } from '../../localization'
import type { DocumentContent, DocumentParty } from './domain'
import { dayLabel, euro, percentage } from './quotation-ui'

export function partyLines(party: DocumentParty) {
  return [party.name, party.phone, party.email, party.taxId].filter(
    (value): value is string => Boolean(value),
  )
}

export function quotationDocument(snapshot: DocumentContent) {
  const t = i18n.getFixedT(locale)
  return {
    heading: t('quotationDocumentTitle'),
    workshop: partyLines(snapshot.workshop),
    customer: partyLines(snapshot.customer),
    vehicle: [snapshot.vehicle.name, snapshot.vehicle.plate],
    metadata: [
      `${snapshot.reference} · ${t('revisionNumber', { number: snapshot.revisionNumber })}`,
      `${t('quotationIssuedAt')}: ${dayLabel(snapshot.issuedAt)}`,
      `${t('quotationExpiry')}: ${dayLabel(snapshot.validUntil)} (${t('quotationValidityText', { days: snapshot.validityDays })})`,
    ],
    title: snapshot.title,
    observations: snapshot.customerNotes,
    rows: snapshot.items.map((item, index) => {
      const line = snapshot.totals.lines[index]
      return {
        description: item.description,
        classification: `${t(item.type)} · ${t(item.priority)}`,
        quantity: new Intl.NumberFormat(locale, {
          maximumFractionDigits: 3,
        }).format(line.quantityMilli / 1000),
        unitPrice: euro(line.unitPriceCents),
        amount: euro(line.amountCents),
        tax: `${percentage(line.taxRateBps)} %`,
      }
    }),
    totals: [
      [t('subtotal'), euro(snapshot.totals.subtotalCents)],
      ...(snapshot.discountBps
        ? [
            [
              `${t('quotationDiscount')} (${percentage(snapshot.discountBps)} %)`,
              `-${euro(snapshot.totals.discountCents)}`,
            ],
          ]
        : []),
      [t('taxableBase'), euro(snapshot.totals.baseCents)],
      ...snapshot.totals.taxes.map((tax) => [
        `${t('vatLabel', { rate: percentage(tax.rateBps) })} (${euro(tax.baseCents)})`,
        euro(tax.taxCents),
      ]),
      [t('quotationTotal'), euro(snapshot.totals.totalCents)],
    ],
  }
}
