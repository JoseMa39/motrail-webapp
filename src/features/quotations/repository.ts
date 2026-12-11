import { customerRepository } from '../customers/repository'
import { registration, vehicleName } from '../vehicles/domain'
import { demoVehicleIds, demoWorkshopId } from '../vehicles/repository'
import {
  buildDocument,
  demoWorkshopProfile,
  draftAmounts,
  effectiveRevisions,
  isExpired,
  itemTypes,
  newDraft,
  priorities,
  replaceable,
  requestChannels,
  statuses,
  transitions,
  validityDays,
  workshopDate,
} from './domain'
import type {
  ChangeRequest,
  DraftContent,
  FinalizationError,
  RequestChannel,
  Revision,
  Status,
  StatusEvent,
} from './domain'
import { discountUnits, maxItems } from './money'

export const quotationStorageKey = `motrail:quotations:${demoWorkshopId}:v1`
type Data = {
  revisions: Revision[]
  requests: ChangeRequest[]
  events: StatusEvent[]
}
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
type Directory = Pick<typeof customerRepository, 'load'>
export type QuotationResult =
  | { ok: true; id: string }
  | {
      ok: false
      error:
        | FinalizationError
        | 'quotationActionUnavailable'
        | 'invalidChangeRequest'
    }
export type ManualAction = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED'
export type QuotationSnapshot = Data & { temporary: boolean }
export type Review = { resolutionNotes: string; reviewedChanges: boolean }
export interface QuotationRepository {
  load(): Promise<QuotationSnapshot>
  saveDraft(
    content: DraftContent,
    id?: string,
    review?: Review,
  ): Promise<QuotationResult>
  finalize(id: string): Promise<QuotationResult>
  duplicate(id: string): Promise<QuotationResult>
  replace(id: string, requestId?: string): Promise<QuotationResult>
  discard(id: string): Promise<QuotationResult>
  transition(id: string, action: ManualAction): Promise<QuotationResult>
  request(
    id: string,
    input: {
      excludedItemIds: string[]
      comments: string
      channel: RequestChannel
    },
  ): Promise<QuotationResult>
  closeRequest(
    id: string,
    status: 'resolved' | 'declined',
    notes: string,
  ): Promise<QuotationResult>
}

const failure = (
  error: Extract<
    QuotationResult,
    { ok: false }
  >['error'] = 'quotationActionUnavailable',
): QuotationResult => ({ ok: false, error })
const success = (id: string): QuotationResult => ({ ok: true, id })
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string'
const date = (value: unknown): value is string =>
  text(value) && Number.isFinite(Date.parse(value))
const statusValue = (value: unknown): value is Status =>
  statuses.some((status) => status === value)
const validDay = (value: unknown): value is string =>
  text(value) && /^\d{4}-\d{2}-\d{2}$/u.test(value) && date(value)

function validContent(value: unknown): value is DraftContent {
  if (
    !object(value) ||
    !Array.isArray(value.items) ||
    value.items.length > maxItems
  )
    return false
  return (
    [
      value.workshopVehicleId,
      value.customerId,
      value.title,
      value.customerNotes,
      value.internalNotes,
      value.discount,
      value.validityDays,
    ].every(text) &&
    (value.creationSource === 'manual' || value.creationSource === 'ai') &&
    value.items.every(
      (item: unknown) =>
        object(item) &&
        text(item.id) &&
        text(item.description) &&
        text(item.quantity) &&
        text(item.unitPrice) &&
        Number.isInteger(item.taxRateBps) &&
        itemTypes.some((type) => type === item.type) &&
        priorities.some((priority) => priority === item.priority),
    ) &&
    new Set(value.items.map((item) => item.id)).size === value.items.length
  )
}

function validRevision(value: unknown): value is Revision {
  if (
    !object(value) ||
    !text(value.id) ||
    !text(value.groupId) ||
    value.workshopId !== demoWorkshopId ||
    !date(value.createdAt) ||
    !date(value.updatedAt) ||
    !statusValue(value.status) ||
    !validContent(value.content) ||
    !Number.isSafeInteger(value.revisionNumber) ||
    Number(value.revisionNumber) < 1 ||
    ![
      value.reference,
      value.previousRevisionId,
      value.linkedRequestId,
      value.resolutionNotes,
    ].every((item) => item === undefined || text(item)) ||
    !(
      value.reviewedChanges === undefined ||
      typeof value.reviewedChanges === 'boolean'
    )
  )
    return false
  if (value.status === 'DRAFT') return value.snapshot === undefined
  const snapshot = value.snapshot
  if (
    !object(snapshot) ||
    !text(value.reference) ||
    snapshot.reference !== value.reference ||
    snapshot.revisionNumber !== value.revisionNumber ||
    !date(snapshot.issuedAt) ||
    !validDay(snapshot.validUntil) ||
    snapshot.currency !== 'EUR' ||
    snapshot.templateVersion !== 1
  )
    return false
  const parties = [snapshot.customer, snapshot.workshop]
  if (
    !parties.every(
      (party) =>
        object(party) &&
        text(party.name) &&
        [party.email, party.phone, party.taxId].every(
          (field) => field === undefined || text(field),
        ),
    ) ||
    !object(snapshot.vehicle) ||
    !text(snapshot.vehicle.name) ||
    !text(snapshot.vehicle.plate)
  )
    return false
  if (
    !Number.isSafeInteger(snapshot.validityDays) ||
    !Number.isSafeInteger(snapshot.discountBps) ||
    !text(snapshot.title) ||
    !text(snapshot.customerNotes) ||
    !Array.isArray(snapshot.items) ||
    !snapshot.items.every(
      (item: unknown) =>
        object(item) &&
        text(item.id) &&
        text(item.description) &&
        itemTypes.some((type) => type === item.type) &&
        priorities.some((priority) => priority === item.priority),
    )
  )
    return false
  const items = snapshot.items
  const totals = snapshot.totals
  const cents = (amount: unknown) =>
    typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0
  return (
    object(totals) &&
    [
      totals.subtotalCents,
      totals.discountCents,
      totals.baseCents,
      totals.taxCents,
      totals.totalCents,
    ].every(cents) &&
    Array.isArray(totals.lines) &&
    totals.lines.length === items.length &&
    totals.lines.every(
      (line: unknown, index: number) =>
        object(line) &&
        line.id === items[index].id &&
        [
          line.amountCents,
          line.discountCents,
          line.baseCents,
          line.unitPriceCents,
          line.quantityMilli,
          line.taxRateBps,
        ].every(cents),
    ) &&
    Array.isArray(totals.taxes) &&
    totals.taxes.every(
      (tax: unknown) =>
        object(tax) && [tax.rateBps, tax.baseCents, tax.taxCents].every(cents),
    )
  )
}

function readData(raw: string): Data {
  const value: unknown = JSON.parse(raw)
  if (
    !object(value) ||
    value.version !== 1 ||
    !Array.isArray(value.revisions) ||
    !value.revisions.every(validRevision) ||
    !Array.isArray(value.requests) ||
    !Array.isArray(value.events)
  )
    throw new Error('Invalid quotation snapshot')
  const revisions = new Map(
    value.revisions.map((revision) => [revision.id, revision]),
  )
  const sequences = new Set<string>()
  const referenceGroups = new Map<string, string>()
  if (revisions.size !== value.revisions.length)
    throw new Error('Duplicate revision identity')
  for (const revision of value.revisions) {
    const key = `${revision.groupId}:${revision.revisionNumber}`
    const previous = revision.previousRevisionId
      ? revisions.get(revision.previousRevisionId)
      : undefined
    if (
      sequences.has(key) ||
      (revision.revisionNumber > 1 &&
        (!previous ||
          previous.groupId !== revision.groupId ||
          previous.revisionNumber !== revision.revisionNumber - 1 ||
          previous.reference !== revision.reference))
    ) {
      throw new Error('Invalid quotation sequence')
    }
    sequences.add(key)
    if (revision.reference) {
      const group = referenceGroups.get(revision.reference)
      if (group && group !== revision.groupId)
        throw new Error('Conflicting quotation reference')
      referenceGroups.set(revision.reference, revision.groupId)
    }
  }
  if (
    !value.requests.every(
      (item: unknown) =>
        object(item) &&
        text(item.id) &&
        text(item.revisionId) &&
        revisions.has(item.revisionId) &&
        Array.isArray(item.excludedItemIds) &&
        item.excludedItemIds.every(text) &&
        text(item.comments) &&
        (item.source === 'workshop' || item.source === 'customer') &&
        requestChannels.some((channel) => channel === item.channel) &&
        ['open', 'resolved', 'declined'].includes(String(item.status)) &&
        date(item.createdAt) &&
        (item.resolvedAt === undefined || date(item.resolvedAt)) &&
        (item.resolutionNotes === undefined || text(item.resolutionNotes)) &&
        (item.resultingRevisionId === undefined ||
          (text(item.resultingRevisionId) &&
            revisions.has(item.resultingRevisionId))),
    ) ||
    !value.events.every(
      (item: unknown) =>
        object(item) &&
        text(item.id) &&
        text(item.revisionId) &&
        revisions.has(item.revisionId) &&
        (item.previousStatus === undefined ||
          statusValue(item.previousStatus)) &&
        statusValue(item.newStatus) &&
        ['workshop', 'workshopReportedCustomer', 'system'].includes(
          String(item.source),
        ) &&
        (item.notes === undefined || text(item.notes)) &&
        date(item.createdAt),
    )
  )
    throw new Error('Invalid quotation history')
  return {
    revisions: value.revisions,
    requests: value.requests,
    events: value.events,
  }
}

const demoCustomerId = '2490642e-6cc9-48e8-849c-644566ef58f1'
const fixtureRows = [
  {
    id: '00',
    vehicleId: demoVehicleIds.van,
    name: 'Renault Kangoo',
    plate: 'DEMO-01',
    price: '260,74',
    number: 1042,
    status: 'PENDING',
    issuedAt: '2026-12-10T09:15:00Z',
  },
  {
    id: '01',
    vehicleId: demoVehicleIds.compact,
    name: 'Toyota Yaris',
    plate: 'DEMO-03',
    price: '156,94',
    number: 1041,
    status: 'PENDING',
    issuedAt: '2026-12-10T07:30:00Z',
  },
  {
    id: '02',
    vehicleId: demoVehicleIds.hatchback,
    name: 'SEAT Ibiza',
    plate: 'DEMO-02',
    price: '390,08',
    number: 1040,
    status: 'ACCEPTED',
    issuedAt: '2026-12-10T08:05:00Z',
  },
  {
    id: '03',
    vehicleId: demoVehicleIds.estate,
    name: 'Škoda Octavia',
    plate: 'DEMO-04',
    price: '206,40',
    number: 1038,
    status: 'ACCEPTED',
    issuedAt: '2026-12-09T14:40:00Z',
  },
] as const

function seed(): Data {
  const revisions = fixtureRows.map((entry): Revision => {
    const id = `c8a5726a-5812-4c62-9e03-3aae57b554${entry.id}`
    const reference = `PRE-2026-${entry.number}`
    const content = newDraft({
      customerId: demoCustomerId,
      workshopVehicleId: `workshop-${entry.vehicleId}`,
    })
    content.items.push({
      id: `item-${entry.id}`,
      type: 'labor',
      description: 'Revisión de demostración',
      quantity: '1',
      unitPrice: entry.price,
      taxRateBps: 2100,
      priority: 'recommended',
    })
    const snapshot = buildDocument(content, {
      workshop: demoWorkshopProfile,
      customer: {
        name: 'Cliente de demostración',
        email: 'particular@example.test',
      },
      vehicle: { name: entry.name, plate: entry.plate },
      reference,
      revisionNumber: 1,
      issuedAt: entry.issuedAt,
    })
    return {
      id,
      groupId: id,
      workshopId: demoWorkshopId,
      reference,
      revisionNumber: 1,
      status: entry.status,
      snapshot,
      content,
      createdAt: entry.issuedAt,
      updatedAt: entry.issuedAt,
    }
  })
  return {
    revisions,
    requests: [],
    events: revisions.flatMap((revision) => {
      const steps: Status[] = ['DRAFT', 'FINALIZED', 'PENDING']
      if (revision.status === 'ACCEPTED') steps.push('ACCEPTED')
      return steps.map((step, index): StatusEvent => ({
        id: `event-${revision.id}-${index}`,
        revisionId: revision.id,
        previousStatus: steps[index - 1],
        newStatus: step,
        source: step === 'ACCEPTED' ? 'workshopReportedCustomer' : 'workshop',
        createdAt: revision.createdAt,
      }))
    }),
  }
}

function update(data: Data, revision: Revision) {
  return {
    ...data,
    revisions: data.revisions.map((item) =>
      item.id === revision.id ? revision : item,
    ),
  }
}
function statusChange(
  data: Data,
  revision: Revision,
  status: Status,
  now: string,
  source: StatusEvent['source'],
) {
  const changed = update(data, { ...revision, status, updatedAt: now })
  return {
    ...changed,
    events: [
      ...changed.events,
      {
        id: crypto.randomUUID(),
        revisionId: revision.id,
        previousStatus: revision.status,
        newStatus: status,
        source,
        createdAt: now,
      },
    ],
  }
}
function effective(data: Data, revision: Revision) {
  return effectiveRevisions(data.revisions).some(({ id }) => id === revision.id)
}
function liveRequests(data: Data, id: string) {
  return data.requests.filter(
    (item) => item.revisionId === id && item.status === 'open',
  )
}

export function createQuotationRepository(
  storage: () => StoragePort,
  directory: Directory,
  clock = () => new Date().toISOString(),
): QuotationRepository {
  let data = seed()
  let temporary = false

  function commit(value: Data) {
    data = value
    if (!temporary) {
      try {
        storage().setItem(
          quotationStorageKey,
          JSON.stringify({ version: 1, ...value }),
        )
      } catch {
        temporary = true
      }
    }
  }
  function read(now = clock()) {
    if (!temporary) {
      try {
        const raw = storage().getItem(quotationStorageKey)
        data = raw === null ? seed() : readData(raw)
      } catch {
        temporary = true
      }
    }
    let next = data
    for (const item of data.revisions) {
      if (
        replaceable(item.status) &&
        item.snapshot &&
        isExpired(item.snapshot.validUntil, now)
      ) {
        next = statusChange(next, item, 'EXPIRED', now, 'system')
      }
    }
    if (next !== data) commit(next)
    return data
  }

  function create(
    content: DraftContent,
    previous?: Revision,
    linkedRequestId?: string,
  ): QuotationResult {
    const now = clock()
    const current = read(now)
    if (previous) {
      previous = current.revisions.find((item) => item.id === previous?.id)
      if (
        !previous ||
        !effective(current, previous) ||
        !replaceable(previous.status) ||
        current.revisions.some(
          (item) =>
            item.groupId === previous?.groupId && item.status === 'DRAFT',
        ) ||
        (linkedRequestId &&
          !liveRequests(current, previous.id).some(
            (item) => item.id === linkedRequestId,
          ))
      )
        return failure()
    }
    const id = crypto.randomUUID()
    const revision: Revision = {
      id,
      groupId: previous?.groupId ?? id,
      workshopId: demoWorkshopId,
      reference: previous?.reference,
      revisionNumber: previous ? previous.revisionNumber + 1 : 1,
      previousRevisionId: previous?.id,
      status: 'DRAFT',
      content: structuredClone(content),
      linkedRequestId,
      createdAt: now,
      updatedAt: now,
    }
    commit({
      ...current,
      revisions: [...current.revisions, revision],
      events: [
        ...current.events,
        {
          id: crypto.randomUUID(),
          revisionId: id,
          newStatus: 'DRAFT',
          source: 'workshop',
          createdAt: now,
        },
      ],
    })
    return success(id)
  }

  return {
    async load() {
      return { ...structuredClone(read()), temporary }
    },
    async saveDraft(content, id, review) {
      if (!validContent(content)) return failure('invalidQuotationItems')
      if (!id) return create(content)
      const now = clock()
      const current = read(now)
      const revision = current.revisions.find((item) => item.id === id)
      if (!revision || revision.status !== 'DRAFT') return failure()
      commit(
        update(current, {
          ...revision,
          content: structuredClone(content),
          ...review,
          updatedAt: now,
        }),
      )
      return success(id)
    },
    async finalize(id) {
      const inventory = await directory.load()
      const now = clock()
      const current = read(now)
      const draft = current.revisions.find((item) => item.id === id)
      if (!draft || draft.status !== 'DRAFT') return failure()
      const content = draft.content
      const record = inventory.vehicles.find(
        ({ workshop }) =>
          workshop.id === content.workshopVehicleId &&
          workshop.workshopId === demoWorkshopId &&
          !workshop.archivedAt,
      )
      const customer = inventory.customers.find(
        (item) =>
          item.id === content.customerId &&
          item.workshopId === demoWorkshopId &&
          !item.archivedAt,
      )
      const plate = record && registration(record)?.value
      if (!record || !plate) return failure('missingQuotationVehicle')
      if (!customer?.name.trim()) return failure('missingQuotationCustomer')
      if (!demoWorkshopProfile.name.trim())
        return failure('missingWorkshopIdentity')
      if (discountUnits(content.discount) === undefined)
        return failure('invalidQuotationDiscount')
      if (!validityDays(content.validityDays))
        return failure('invalidQuotationValidity')
      if (
        !content.items.length ||
        !draftAmounts(content) ||
        content.items.some(
          (item) =>
            !item.description.trim() || item.description.trim().length > 500,
        )
      )
        return failure('invalidQuotationItems')
      if (
        content.title.trim().length > 150 ||
        content.customerNotes.trim().length > 2000 ||
        content.internalNotes.trim().length > 2000
      )
        return failure('quotationTextTooLong')
      const previous = current.revisions.find(
        (item) => item.id === draft.previousRevisionId,
      )
      if (
        draft.previousRevisionId &&
        (!previous ||
          !replaceable(previous.status) ||
          !effective(current, previous))
      )
        return failure('replacementUnavailable')
      const requests = previous ? liveRequests(current, previous.id) : []
      const request = requests.find((item) => item.id === draft.linkedRequestId)
      if (draft.linkedRequestId && !request)
        return failure('replacementUnavailable')
      if (
        request &&
        (!draft.reviewedChanges ||
          !draft.resolutionNotes?.trim() ||
          draft.resolutionNotes.length > 2000)
      )
        return failure('requestReviewRequired')
      if (requests.some((item) => item.id !== request?.id))
        return failure('otherRequestsOpen')
      const year = workshopDate(now).slice(0, 4)
      const prefix = `PRE-${year}-`
      const last = Math.max(
        0,
        ...current.revisions.map((item) =>
          item.reference?.startsWith(prefix)
            ? Number(item.reference.slice(prefix.length)) || 0
            : 0,
        ),
      )
      const reference =
        previous?.reference ?? `${prefix}${String(last + 1).padStart(4, '0')}`
      const vehicle = vehicleName(record.vehicle)
      const snapshot = buildDocument(content, {
        workshop: { ...demoWorkshopProfile },
        customer: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          taxId: customer.taxId,
        },
        vehicle: { name: `${vehicle.make} ${vehicle.model}`.trim(), plate },
        reference,
        revisionNumber: draft.revisionNumber,
        issuedAt: now,
      })
      if (!snapshot) return failure('invalidQuotationItems')
      if (inventory.temporary) temporary = true
      let next = statusChange(
        current,
        { ...draft, reference, snapshot },
        'FINALIZED',
        now,
        'workshop',
      )
      if (previous)
        next = statusChange(next, previous, 'SUPERSEDED', now, 'workshop')
      if (request)
        next = {
          ...next,
          requests: next.requests.map((item) =>
            item.id === request.id
              ? {
                  ...item,
                  status: 'resolved',
                  resolutionNotes: draft.resolutionNotes?.trim(),
                  resultingRevisionId: id,
                  resolvedAt: now,
                }
              : item,
          ),
        }
      commit(next)
      return success(id)
    },
    async duplicate(id) {
      const revision = read().revisions.find((item) => item.id === id)
      return revision
        ? create({
            ...revision.content,
            creationSource: 'manual',
            items: revision.content.items.map((item) => ({
              ...item,
              id: crypto.randomUUID(),
            })),
          })
        : failure()
    },
    async replace(id, requestId) {
      const revision = read().revisions.find((item) => item.id === id)
      return revision
        ? create(structuredClone(revision.content), revision, requestId)
        : failure()
    },
    async discard(id) {
      const current = read()
      const revision = current.revisions.find((item) => item.id === id)
      if (!revision || revision.status !== 'DRAFT') return failure()
      commit({
        ...current,
        revisions: current.revisions.filter((item) => item.id !== id),
        events: current.events.filter((item) => item.revisionId !== id),
      })
      return success(revision.previousRevisionId ?? id)
    },
    async transition(id, action) {
      const now = clock()
      const current = read(now)
      const item = current.revisions.find((revision) => revision.id === id)
      if (
        !item ||
        !effective(current, item) ||
        !transitions[item.status].includes(action)
      )
        return failure()
      if (action === 'PENDING' && item.status !== 'FINALIZED') return failure()
      commit(
        statusChange(
          current,
          item,
          action,
          now,
          action === 'ACCEPTED' || action === 'REJECTED'
            ? 'workshopReportedCustomer'
            : 'workshop',
        ),
      )
      return success(id)
    },
    async request(id, input) {
      const now = clock()
      const current = read(now)
      const revision = current.revisions.find((item) => item.id === id)
      if (
        !revision?.snapshot ||
        !effective(current, revision) ||
        !['PENDING', 'CHANGES_REQUESTED'].includes(revision.status)
      )
        return failure()
      const exclusions = [...new Set(input.excludedItemIds)]
      if (
        (!exclusions.length && !input.comments.trim()) ||
        input.comments.length > 2000 ||
        !requestChannels.includes(input.channel) ||
        exclusions.some(
          (excluded) =>
            !revision.snapshot?.items.some((item) => item.id === excluded),
        )
      )
        return failure('invalidChangeRequest')
      const next =
        revision.status === 'PENDING'
          ? statusChange(
              current,
              revision,
              'CHANGES_REQUESTED',
              now,
              'workshopReportedCustomer',
            )
          : current
      commit({
        ...next,
        requests: [
          ...next.requests,
          {
            ...input,
            excludedItemIds: exclusions,
            comments: input.comments.trim(),
            id: crypto.randomUUID(),
            revisionId: id,
            source: 'workshop',
            status: 'open',
            createdAt: now,
          },
        ],
      })
      return success(id)
    },
    async closeRequest(id, status, notes) {
      const now = clock()
      const current = read(now)
      const request = current.requests.find(
        (item) => item.id === id && item.status === 'open',
      )
      if (!request || !notes.trim() || notes.length > 2000)
        return failure('invalidChangeRequest')
      const revision = current.revisions.find(
        (item) => item.id === request.revisionId,
      )
      if (!revision) return failure()
      let next: Data = {
        ...current,
        requests: current.requests.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                resolutionNotes: notes.trim(),
                resolvedAt: now,
              }
            : item,
        ),
      }
      if (
        revision.status === 'CHANGES_REQUESTED' &&
        !liveRequests(next, revision.id).length
      ) {
        next = statusChange(next, revision, 'PENDING', now, 'workshop')
      }
      commit(next)
      return success(revision.id)
    },
  }
}

export const quotationRepository = createQuotationRepository(
  () => window.localStorage,
  customerRepository,
)
