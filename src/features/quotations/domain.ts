import { demoWorkshop } from '../../demo-workshop'
import {
  calculateTotals,
  discountUnits,
  maxItems,
  priceUnits,
  quantityUnits,
  taxRates,
} from './money'
import type { QuotationTotals } from './money'

export const statuses = [
  'DRAFT',
  'FINALIZED',
  'PENDING',
  'CHANGES_REQUESTED',
  'ACCEPTED',
  'REJECTED',
  'SUPERSEDED',
  'EXPIRED',
  'CANCELLED',
] as const
export type Status = (typeof statuses)[number]
export const itemTypes = ['labor', 'part', 'other'] as const
export const priorities = ['required', 'recommended', 'optional'] as const
export const requestChannels = ['phone', 'whatsapp', 'otherChannel'] as const
export type RequestChannel = (typeof requestChannels)[number]
export const defaultValidityDays = 15
export const maxValidityDays = 365

export type DraftItem = {
  id: string
  type: (typeof itemTypes)[number]
  description: string
  quantity: string
  unitPrice: string
  taxRateBps: number
  priority: (typeof priorities)[number]
}
export type DraftContent = {
  workshopVehicleId: string
  customerId: string
  creationSource: 'manual' | 'ai'
  title: string
  customerNotes: string
  internalNotes: string
  discount: string
  validityDays: string
  items: DraftItem[]
}
export type DocumentParty = {
  name: string
  email?: string
  phone?: string
  taxId?: string
}
export type DocumentVehicle = { name: string; plate: string }
export type DocumentContent = {
  workshop: DocumentParty
  customer: DocumentParty
  vehicle: DocumentVehicle
  reference: string
  revisionNumber: number
  issuedAt: string
  validUntil: string
  validityDays: number
  title: string
  customerNotes: string
  items: Pick<DraftItem, 'id' | 'type' | 'description' | 'priority'>[]
  totals: QuotationTotals
  discountBps: number
  currency: 'EUR'
  templateVersion: 1
}
export type Revision = {
  id: string
  groupId: string
  workshopId: string
  reference?: string
  revisionNumber: number
  previousRevisionId?: string
  status: Status
  content: DraftContent
  snapshot?: DocumentContent
  linkedRequestId?: string
  resolutionNotes?: string
  reviewedChanges?: boolean
  createdAt: string
  updatedAt: string
}
export type ChangeRequest = {
  id: string
  revisionId: string
  excludedItemIds: string[]
  comments: string
  source: 'workshop' | 'customer'
  channel: RequestChannel
  status: 'open' | 'resolved' | 'declined'
  resolutionNotes?: string
  resultingRevisionId?: string
  createdAt: string
  resolvedAt?: string
}
export type StatusEvent = {
  id: string
  revisionId: string
  previousStatus?: Status
  newStatus: Status
  source: 'workshop' | 'workshopReportedCustomer' | 'system'
  notes?: string
  createdAt: string
}

export type FinalizationError =
  | 'missingQuotationVehicle'
  | 'missingQuotationCustomer'
  | 'missingWorkshopIdentity'
  | 'invalidQuotationItems'
  | 'invalidQuotationDiscount'
  | 'invalidQuotationValidity'
  | 'quotationTextTooLong'
  | 'replacementUnavailable'
  | 'requestReviewRequired'
  | 'otherRequestsOpen'

export const demoWorkshopProfile: DocumentParty = {
  name: demoWorkshop.name,
  email: 'taller@example.test',
}

export function newDraft(
  context: Pick<DraftContent, 'customerId' | 'workshopVehicleId'> = {
    customerId: '',
    workshopVehicleId: '',
  },
): DraftContent {
  return {
    ...context,
    creationSource: 'manual',
    title: '',
    customerNotes: '',
    internalNotes: '',
    discount: '0',
    validityDays: String(defaultValidityDays),
    items: [],
  }
}

export function newItem(): DraftItem {
  return {
    id: crypto.randomUUID(),
    type: 'labor',
    description: '',
    quantity: '1',
    unitPrice: '',
    taxRateBps: 2100,
    priority: 'recommended',
  }
}

export function draftAmounts(content: DraftContent) {
  const discountBps = discountUnits(content.discount)
  if (discountBps === undefined || content.items.length > maxItems)
    return undefined
  const lines = []
  for (const item of content.items) {
    const quantityMilli = quantityUnits(item.quantity)
    const unitPriceCents = priceUnits(item.unitPrice)
    if (
      !quantityMilli ||
      unitPriceCents === undefined ||
      !taxRates.some((rate) => rate === item.taxRateBps)
    )
      return undefined
    lines.push({
      id: item.id,
      quantityMilli,
      unitPriceCents,
      taxRateBps: item.taxRateBps,
    })
  }
  return { discountBps, totals: calculateTotals(lines, discountBps) }
}

export function validityDays(text: string) {
  const amount = Number(text.trim())
  return /^\d{1,3}$/u.test(text.trim()) &&
    amount >= 1 &&
    amount <= maxValidityDays
    ? amount
    : undefined
}

const workshopCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function workshopDate(value: string) {
  return workshopCalendar.format(new Date(value))
}

export function expiryDate(issue: string, days: number) {
  const date = new Date(`${workshopDate(issue)}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function isExpired(validUntil: string, now: string) {
  return workshopDate(now) > validUntil
}

export const replaceable = (status: Status) =>
  status === 'FINALIZED' ||
  status === 'PENDING' ||
  status === 'CHANGES_REQUESTED'
export const transitions: Record<Status, readonly Status[]> = {
  DRAFT: ['FINALIZED'],
  FINALIZED: ['PENDING', 'CANCELLED', 'EXPIRED', 'SUPERSEDED'],
  PENDING: [
    'ACCEPTED',
    'REJECTED',
    'CHANGES_REQUESTED',
    'CANCELLED',
    'EXPIRED',
    'SUPERSEDED',
  ],
  CHANGES_REQUESTED: ['PENDING', 'CANCELLED', 'EXPIRED', 'SUPERSEDED'],
  ACCEPTED: [],
  REJECTED: [],
  SUPERSEDED: [],
  EXPIRED: [],
  CANCELLED: [],
}

export function effectiveRevisions(revisions: Revision[]) {
  const current = new Map<string, Revision>()
  for (const revision of revisions) {
    const previous = current.get(revision.groupId)
    if (
      !previous ||
      (previous.status === 'DRAFT' && revision.status !== 'DRAFT') ||
      (revision.status !== 'DRAFT' &&
        revision.revisionNumber > previous.revisionNumber)
    ) {
      current.set(revision.groupId, revision)
    }
  }
  return [...current.values()]
}

export function buildDocument(
  content: DraftContent,
  identity: Pick<
    DocumentContent,
    | 'workshop'
    | 'customer'
    | 'vehicle'
    | 'reference'
    | 'revisionNumber'
    | 'issuedAt'
  >,
): DocumentContent | undefined {
  const amounts = draftAmounts(content)
  const days = validityDays(content.validityDays)
  if (!amounts || days === undefined) return undefined
  return {
    ...identity,
    ...amounts,
    validityDays: days,
    validUntil: expiryDate(identity.issuedAt, days),
    title: content.title.trim(),
    customerNotes: content.customerNotes.trim(),
    items: content.items.map(({ id, type, description, priority }) => ({
      id,
      type,
      description: description.trim(),
      priority,
    })),
    currency: 'EUR',
    templateVersion: 1,
  }
}
