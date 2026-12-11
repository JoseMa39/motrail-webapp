import { expect, test } from '@playwright/test'
import {
  calculateTotals,
  discountUnits,
  priceUnits,
  quantityUnits,
} from '../src/features/quotations/money'
import {
  effectiveRevisions,
  newDraft,
  newItem,
} from '../src/features/quotations/domain'
import {
  createQuotationRepository,
  quotationStorageKey,
} from '../src/features/quotations/repository'
import { createCustomerRepository } from '../src/features/customers/repository'
import {
  createVehicleRepository,
  demoVehicleIds,
} from '../src/features/vehicles/repository'

const customerId = '2490642e-6cc9-48e8-849c-644566ef58f1'
const workshopVehicleId = `workshop-${demoVehicleIds.van}`

function demoStore() {
  const values = new Map<string, string>()
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  })
  const vehicles = createVehicleRepository(storage)
  const customers = createCustomerRepository(storage, vehicles)
  let now = '2026-12-11T12:00:00Z'
  const create = () => createQuotationRepository(storage, customers, () => now)
  return {
    values,
    repo: create(),
    create,
    vehicles,
    customers,
    setTime: (time: string) => {
      now = time
    },
  }
}

function quoteDraft() {
  return {
    ...newDraft({ workshopVehicleId, customerId }),
    title: 'Revisión ficticia',
    items: [
      {
        ...newItem(),
        description: 'Sustituir filtro',
        quantity: '1,5',
        unitPrice: '20,01',
      },
    ],
  }
}

test('rounds fractions half-up, allocates a discount across tax rates, and handles explicit zero prices', () => {
  const totals = calculateTotals(
    [
      { id: 'a', quantityMilli: 1500, unitPriceCents: 101, taxRateBps: 2100 },
      { id: 'b', quantityMilli: 500, unitPriceCents: 101, taxRateBps: 1000 },
      { id: 'c', quantityMilli: 1000, unitPriceCents: 0, taxRateBps: 0 },
    ],
    1000,
  )
  expect(
    totals.lines.map(({ amountCents, discountCents, baseCents }) => [
      amountCents,
      discountCents,
      baseCents,
    ]),
  ).toEqual([
    [152, 15, 137],
    [51, 5, 46],
    [0, 0, 0],
  ])
  expect(totals.taxes.map(({ taxCents }) => taxCents)).toEqual([29, 5, 0])
  expect(totals.totalCents).toBe(217)
  const tied = calculateTotals(
    [
      { id: 'a', quantityMilli: 1000, unitPriceCents: 1, taxRateBps: 0 },
      { id: 'b', quantityMilli: 1000, unitPriceCents: 1, taxRateBps: 0 },
    ],
    5000,
  )
  expect(tied.lines.map(({ discountCents }) => discountCents)).toEqual([1, 0])
  expect(priceUnits('0')).toBe(0)
  expect(quantityUnits('1,125')).toBe(1125)
  for (const value of ['-2', '1,001', '5e2', '1.000,03', ''])
    expect(priceUnits(value)).toBeUndefined()
  expect(discountUnits('100,01')).toBeUndefined()
  expect(() =>
    calculateTotals(
      [
        {
          id: 'invalid',
          quantityMilli: 0,
          unitPriceCents: 1,
          taxRateBps: 2100,
        },
      ],
      0,
    ),
  ).toThrow()
})

test('keeps snapshots immutable, resolves linked requests and accepts only the new delivered revision', async () => {
  const { repo, create, customers } = demoStore()
  const draft = quoteDraft()
  const saved = await repo.saveDraft(draft)
  if (!saved.ok) throw new Error(saved.error)
  const first = saved.id
  expect(await repo.finalize(first)).toMatchObject({ ok: true })
  const original = (await repo.load()).revisions.find(({ id }) => id === first)!
  expect(original.snapshot?.totals.totalCents).toBe(3632)
  expect(await repo.saveDraft(draft, first)).toMatchObject({ ok: false })
  expect(await repo.transition(first, 'ACCEPTED')).toMatchObject({ ok: false })
  expect(await repo.transition(first, 'PENDING')).toMatchObject({ ok: true })
  expect(
    await repo.request(first, {
      excludedItemIds: [],
      comments: ' ',
      channel: 'phone',
    }),
  ).toMatchObject({ ok: false })
  expect(
    await repo.request(first, {
      excludedItemIds: [draft.items[0].id],
      comments: '',
      channel: 'phone',
    }),
  ).toMatchObject({ ok: true })
  expect(await repo.transition(first, 'ACCEPTED')).toMatchObject({ ok: false })
  const request = (await repo.load()).requests.find(
    ({ revisionId }) => revisionId === first,
  )!
  const replacement = await repo.replace(first, request.id)
  if (!replacement.ok) throw new Error(replacement.error)
  expect(await repo.replace(first, request.id)).toMatchObject({ ok: false })
  expect(
    effectiveRevisions((await repo.load()).revisions).find(
      ({ groupId }) => groupId === original.groupId,
    )?.id,
  ).toBe(first)
  expect(await repo.finalize(replacement.id)).toMatchObject({
    ok: false,
    error: 'requestReviewRequired',
  })
  const second = (await repo.load()).revisions.find(
    ({ id }) => id === replacement.id,
  )!
  expect(second.content.items).toEqual(draft.items)
  await repo.saveDraft(
    {
      ...second.content,
      items: [{ ...second.content.items[0], unitPrice: '10' }],
    },
    second.id,
    {
      reviewedChanges: true,
      resolutionNotes: 'Ajuste revisado por el taller',
    },
  )
  const contact = (await customers.load()).customers.find(
    ({ id }) => id === customerId,
  )!
  await customers.save(
    { ...contact, name: 'Cliente ficticio editado' },
    customerId,
  )
  expect(await repo.finalize(second.id)).toMatchObject({ ok: true })
  const persisted = await create().load()
  expect(persisted.revisions.find(({ id }) => id === first)).toMatchObject({
    status: 'SUPERSEDED',
    snapshot: original.snapshot,
  })
  expect(persisted.revisions.find(({ id }) => id === second.id)).toMatchObject({
    reference: original.reference,
    revisionNumber: 2,
    status: 'FINALIZED',
    snapshot: { customer: { name: 'Cliente ficticio editado' } },
  })
  expect(persisted.requests.find(({ id }) => id === request.id)).toMatchObject({
    status: 'resolved',
    resultingRevisionId: second.id,
  })
  expect(await repo.transition(first, 'ACCEPTED')).toMatchObject({ ok: false })
  expect(await repo.transition(second.id, 'PENDING')).toMatchObject({
    ok: true,
  })
  expect(await repo.transition(second.id, 'ACCEPTED')).toMatchObject({
    ok: true,
  })
  expect(await repo.replace(second.id)).toMatchObject({ ok: false })
  expect((await repo.load()).events.at(-1)).toMatchObject({
    revisionId: second.id,
    newStatus: 'ACCEPTED',
    source: 'workshopReportedCustomer',
  })
})

test('expires after the Madrid validity day, rejects obsolete replacement, and preserves damaged storage', async () => {
  const { repo, create, setTime, values } = demoStore()
  const draft = await repo.saveDraft({ ...quoteDraft(), validityDays: '1' })
  if (!draft.ok) throw new Error(draft.error)
  await repo.finalize(draft.id)
  await repo.transition(draft.id, 'PENDING')
  const replacement = await repo.replace(draft.id)
  if (!replacement.ok) throw new Error(replacement.error)
  setTime('2026-12-12T22:59:59Z')
  expect(
    (await create().load()).revisions.find(({ id }) => id === draft.id)?.status,
  ).toBe('PENDING')
  setTime('2026-12-12T23:00:00Z')
  expect(
    (await create().load()).revisions.find(({ id }) => id === draft.id)?.status,
  ).toBe('EXPIRED')
  expect(await repo.finalize(replacement.id)).toMatchObject({
    ok: false,
    error: 'replacementUnavailable',
  })
  expect(await repo.discard(replacement.id)).toMatchObject({ ok: true })
  expect(await repo.transition(draft.id, 'ACCEPTED')).toMatchObject({
    ok: false,
  })
  expect(
    (await repo.load()).revisions.find(({ id }) => id === draft.id)?.status,
  ).toBe('EXPIRED')
  values.set(quotationStorageKey, '{invalid')
  const temporary = create()
  expect((await temporary.load()).temporary).toBeTruthy()
  expect(await temporary.saveDraft(newDraft())).toMatchObject({ ok: true })
  expect(values.get(quotationStorageKey)).toBe('{invalid')
})

test('declining a request restores Pending and blocks finalizing its obsolete linked draft', async () => {
  const { repo } = demoStore()
  const draft = await repo.saveDraft(quoteDraft())
  if (!draft.ok) throw new Error(draft.error)
  await repo.finalize(draft.id)
  await repo.transition(draft.id, 'PENDING')
  await repo.request(draft.id, {
    excludedItemIds: [],
    comments: 'Solicita otra pieza',
    channel: 'whatsapp',
  })
  const request = (await repo.load()).requests.find(
    (item) => item.revisionId === draft.id,
  )!
  expect(request).toMatchObject({ source: 'workshop', channel: 'whatsapp' })
  const replacement = await repo.replace(draft.id, request.id)
  if (!replacement.ok) throw new Error(replacement.error)
  await repo.closeRequest(
    request.id,
    'declined',
    'No hay una alternativa compatible',
  )
  expect(
    (await repo.load()).revisions.find(({ id }) => id === draft.id)?.status,
  ).toBe('PENDING')
  expect(await repo.finalize(replacement.id)).toMatchObject({
    ok: false,
    error: 'replacementUnavailable',
  })
  expect(await repo.transition(draft.id, 'ACCEPTED')).toMatchObject({
    ok: true,
  })
  expect(await repo.discard(replacement.id)).toMatchObject({ ok: true })
  const copy = await repo.duplicate(draft.id)
  if (!copy.ok) throw new Error(copy.error)
  await repo.finalize(copy.id)
  const { revisions } = await repo.load()
  expect(revisions.find(({ id }) => id === copy.id)?.reference).not.toBe(
    revisions.find(({ id }) => id === draft.id)?.reference,
  )
})
