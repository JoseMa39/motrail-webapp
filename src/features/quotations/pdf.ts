import { jsPDF } from 'jspdf'
import { i18n } from '../../i18n'
import { locale } from '../../localization'
import type { DocumentContent } from './domain'
import { quotationDocument } from './quotation-document'

export function buildQuotationPdf(
  snapshot: DocumentContent,
  revisionId: string,
) {
  const t = i18n.getFixedT(locale)
  const data = quotationDocument(snapshot)
  const pdf = new jsPDF({
    format: 'a4',
    unit: 'mm',
    compress: true,
    putOnlyUsedFonts: true,
  })
  pdf.setProperties({
    title: `${snapshot.reference} V${snapshot.revisionNumber}`,
    author: snapshot.workshop.name,
  })
  pdf.setFileId(revisionId.replaceAll('-', '').toUpperCase())
  pdf.setCreationDate(
    `D:${new Date(snapshot.issuedAt).toISOString().slice(0, 19).replace(/\D/g, '')}+00'00'`,
  )
  const left = 16
  const right = 194
  const bottom = 274
  let y = 18
  const columns = [left, 112, 145, 161, right]
  const navy = '#0B2D5B'
  const muted = '#52647A'

  function nextPage() {
    pdf.addPage()
    y = 18
  }

  function text(
    value: string,
    x: number,
    at: number,
    bold = false,
    size = 10,
    align: 'left' | 'right' = 'left',
  ) {
    pdf
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(navy)
    pdf.text(value, x, at, { align })
  }

  function wrap(
    value: string,
    width: number,
    size: number,
    bold = false,
  ): string[] {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size)
    return pdf.splitTextToSize(value, width)
  }

  function paragraph(
    value: string,
    width = right - left,
    bold = false,
    size = 10,
  ) {
    for (const line of wrap(value, width, size, bold)) {
      if (y > bottom) nextPage()
      text(line, left, y, bold, size)
      y += size >= 16 ? 8 : 5
    }
  }

  function tableHeader() {
    pdf.setFillColor('#EDF2F7').rect(left, y - 4.5, right - left, 7, 'F')
    text(t('itemDescription'), left + 2, y, true, 9)
    text(t('itemQuantity'), columns[1], y, true, 9, 'right')
    text(t('unitPrice'), columns[2], y, true, 9, 'right')
    text(t('vatShort'), columns[3], y, true, 9, 'right')
    text(t('itemAmount'), columns[4] - 2, y, true, 9, 'right')
    y += 8
  }

  paragraph(data.workshop[0], right - left, true, 19)
  for (const line of data.workshop.slice(1))
    paragraph(line, right - left, false, 9)
  y += 4
  paragraph(data.heading, right - left, true, 15)
  for (const line of data.metadata) paragraph(line)
  y += 3
  paragraph(t('customerName'), right - left, true)
  for (const line of data.customer) paragraph(line)
  y += 2
  paragraph(t('vehicleName'), right - left, true)
  paragraph(data.vehicle.join(' · '))
  if (data.title) {
    y += 3
    paragraph(data.title, right - left, true)
  }
  y += 7
  if (y + 15 > bottom) nextPage()
  tableHeader()
  for (const row of data.rows) {
    const lines = [
      ...wrap(row.description, 77, 9),
      ...wrap(row.classification, 77, 8),
    ]
    const height = lines.length * 4.5 + 4
    if (y + height > bottom) {
      nextPage()
      tableHeader()
    }
    text(row.quantity, columns[1], y, false, 9, 'right')
    text(row.unitPrice, columns[2], y, false, 9, 'right')
    text(row.tax, columns[3], y, false, 9, 'right')
    text(row.amount, columns[4] - 2, y, true, 9, 'right')
    for (const line of lines) {
      if (y > bottom) {
        nextPage()
        tableHeader()
      }
      text(line, left + 2, y, false, 9)
      y += 4.5
    }
    pdf.setDrawColor('#DFE5ED').line(left, y - 1, right, y - 1)
    y += 4
  }
  if (y + data.totals.length * 6 + 8 > bottom) nextPage()
  y += 5
  for (const [label, value] of data.totals) {
    const final = label === t('quotationTotal')
    text(label, 101, y, final)
    text(value, right, y, final, 10, 'right')
    y += 6
  }
  if (data.observations) {
    if (y + 13 > bottom) nextPage()
    y += 4
    paragraph(t('customerObservations'), right - left, true)
    paragraph(data.observations)
  }

  const total = pdf.getNumberOfPages()
  for (let page = 1; page <= total; page++) {
    pdf.setPage(page)
    pdf.setDrawColor('#DFE5ED').line(left, 281, right, 281)
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(muted)
    pdf.text(`${t('demoDocument')} · ${t('generatedWithMotRail')}`, left, 286)
    pdf.text(t('documentPage', { page, total }), right, 286, { align: 'right' })
  }
  return pdf
}

export function downloadQuotationPdf(
  snapshot: DocumentContent,
  revisionId: string,
) {
  buildQuotationPdf(snapshot, revisionId).save(
    `${snapshot.reference}-V${snapshot.revisionNumber}.pdf`,
  )
}
