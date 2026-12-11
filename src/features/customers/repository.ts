import { demoWorkshopId, vehicleRepository } from '../vehicles/repository'
import type { VehicleRepository } from '../vehicles/repository'
import {
  customerTypes,
  duplicateCustomers,
  newCustomer,
  normalizeEmail,
  normalizeTaxId,
  validateCustomer,
} from './domain'
import type {
  Customer,
  CustomerErrors,
  CustomerInput,
  WorkshopVehicleCustomer,
} from './domain'

export const customerStorageKey = `motrail:customers:${demoWorkshopId}:v1`
type Data = { customers: Customer[]; links: WorkshopVehicleCustomer[] }
type StorageRead = Awaited<ReturnType<VehicleRepository['load']>>
type Snapshot = Data & { vehicles: StorageRead['records']; temporary: boolean }
type SaveResult =
  | { kind: 'saved'; customer: Customer }
  | { kind: 'invalid'; errors: CustomerErrors }
  | { kind: 'duplicates'; customers: Customer[] }
  | { kind: 'missing' }
export type LinkResult = 'saved' | 'duplicate' | 'unavailable'
export interface CustomerRepository {
  load(): Promise<Snapshot>
  save(
    input: CustomerInput,
    id?: string,
    acceptDuplicates?: boolean,
  ): Promise<SaveResult>
  setArchived(id: string, archived: boolean): Promise<boolean>
  associate(customerId: string, workshopVehicleId: string): Promise<LinkResult>
  setPrimary(linkId: string): Promise<LinkResult>
  removeLink(linkId: string): Promise<LinkResult>
}

const seedDate = '2026-12-01T08:00:00.000Z'
const seedPersonId = '2490642e-6cc9-48e8-849c-644566ef58f1'
const seedBusinessId = '2490642e-6cc9-48e8-849c-644566ef58f2'
function seed(): Data {
  return {
    customers: [
      {
        ...newCustomer,
        id: seedPersonId,
        workshopId: demoWorkshopId,
        name: 'Cliente de demostración',
        email: 'particular@example.test',
        archivedAt: null,
        createdAt: seedDate,
        updatedAt: seedDate,
      },
      {
        ...newCustomer,
        id: seedBusinessId,
        workshopId: demoWorkshopId,
        type: 'business',
        name: 'Empresa de demostración',
        email: 'empresa@example.test',
        contactName: 'Contacto de prueba',
        archivedAt: null,
        createdAt: seedDate,
        updatedAt: seedDate,
      },
    ],
    links: [],
  }
}

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const string = (value: unknown): value is string => typeof value === 'string'
const date = (value: unknown): value is string =>
  string(value) && Number.isFinite(Date.parse(value))
const uuid = (value: unknown): value is string =>
  string(value) && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)

function validCustomer(value: unknown): value is Customer {
  return (
    object(value) &&
    uuid(value.id) &&
    value.workshopId === demoWorkshopId &&
    customerTypes.some((type) => type === value.type) &&
    string(value.name) &&
    value.name.trim().length > 0 &&
    [
      value.phone,
      value.email,
      value.taxId,
      value.contactName,
      value.notes,
    ].every(string) &&
    date(value.createdAt) &&
    date(value.updatedAt) &&
    (value.archivedAt === null || date(value.archivedAt))
  )
}

function validLink(value: unknown): value is WorkshopVehicleCustomer {
  return (
    object(value) &&
    uuid(value.id) &&
    string(value.workshopVehicleId) &&
    value.workshopVehicleId.length > 0 &&
    uuid(value.customerId) &&
    typeof value.isPrimaryContact === 'boolean' &&
    date(value.createdAt) &&
    (value.removedAt === null || date(value.removedAt)) &&
    (!value.removedAt || !value.isPrimaryContact)
  )
}

function parse(raw: string): Data {
  const item: unknown = JSON.parse(raw)
  if (
    !object(item) ||
    item.version !== 1 ||
    !Array.isArray(item.customers) ||
    !Array.isArray(item.links) ||
    !item.customers.every(validCustomer) ||
    !item.links.every(validLink)
  )
    throw new Error('Invalid customer snapshot')
  const customers = new Map(
    item.customers.map((customer) => [customer.id, customer]),
  )
  if (customers.size !== item.customers.length)
    throw new Error('Duplicate customer identity')
  const linkIds = new Set<string>()
  const pairs = new Set<string>()
  const primary = new Set<string>()
  for (const link of item.links) {
    const customer = customers.get(link.customerId)
    const pair = JSON.stringify([link.workshopVehicleId, link.customerId])
    if (!customer || linkIds.has(link.id))
      throw new Error('Invalid customer association')
    linkIds.add(link.id)
    if (link.removedAt) continue
    if (
      pairs.has(pair) ||
      (link.isPrimaryContact &&
        (customer.archivedAt || primary.has(link.workshopVehicleId)))
    ) {
      throw new Error('Conflicting customer association')
    }
    pairs.add(pair)
    if (link.isPrimaryContact) primary.add(link.workshopVehicleId)
  }
  return { customers: item.customers, links: item.links }
}

export function createCustomerRepository(
  storage: () => StoragePort,
  vehicles: Pick<VehicleRepository, 'load'>,
): CustomerRepository {
  let data = seed()
  let temporary = false

  function read() {
    if (!temporary) {
      try {
        const raw = storage().getItem(customerStorageKey)
        data = raw === null ? seed() : parse(raw)
      } catch {
        temporary = true
      }
    }
    return data
  }

  function commit(next: Data) {
    data = next
    if (!temporary) {
      try {
        storage().setItem(
          customerStorageKey,
          JSON.stringify({ version: 1, ...next }),
        )
      } catch {
        temporary = true
      }
    }
  }

  function availableVehicle(
    snapshot: StorageRead,
    id: string,
    allowArchived = false,
  ) {
    return snapshot.records.some(
      ({ workshop }) =>
        workshop.id === id &&
        workshop.workshopId === demoWorkshopId &&
        (allowArchived || !workshop.archivedAt),
    )
  }

  function visibleLinks(
    links: WorkshopVehicleCustomer[],
    snapshot: StorageRead,
  ) {
    return links.filter(({ workshopVehicleId }) =>
      availableVehicle(snapshot, workshopVehicleId, true),
    )
  }

  return {
    async load() {
      const inventory = await vehicles.load()
      const current = read()
      return {
        ...current,
        links: visibleLinks(current.links, inventory),
        vehicles: inventory.records.filter(
          ({ workshop }) => workshop.workshopId === demoWorkshopId,
        ),
        temporary: temporary || inventory.temporary,
      }
    },
    async save(input, id, acceptDuplicates = false) {
      const current = read()
      const existing = current.customers.find((customer) => customer.id === id)
      if (id && !existing) return { kind: 'missing' }
      const errors = validateCustomer(input)
      if (Object.keys(errors).length) return { kind: 'invalid', errors }
      const matches = duplicateCustomers(input, current.customers, id)
      if (matches.length && !acceptDuplicates)
        return { kind: 'duplicates', customers: matches }
      const now = new Date().toISOString()
      const customer: Customer = {
        id: existing?.id ?? crypto.randomUUID(),
        workshopId: demoWorkshopId,
        type: input.type,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: normalizeEmail(input.email),
        taxId: normalizeTaxId(input.taxId),
        contactName: input.type === 'business' ? input.contactName.trim() : '',
        notes: input.notes.trim(),
        archivedAt: existing?.archivedAt ?? null,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      }
      commit({
        ...current,
        customers: existing
          ? current.customers.map((item) =>
              item.id === existing.id ? customer : item,
            )
          : [...current.customers, customer],
      })
      return { kind: 'saved', customer }
    },
    async setArchived(id, archived) {
      const current = read()
      const customer = current.customers.find((item) => item.id === id)
      if (!customer) return false
      if (Boolean(customer.archivedAt) === archived) return true
      const now = new Date().toISOString()
      commit({
        customers: current.customers.map((item) =>
          item.id === id
            ? { ...item, archivedAt: archived ? now : null, updatedAt: now }
            : item,
        ),
        links: archived
          ? current.links.map((link) =>
              link.customerId === id && link.isPrimaryContact
                ? { ...link, isPrimaryContact: false }
                : link,
            )
          : current.links,
      })
      return true
    },
    async associate(customerId, workshopVehicleId) {
      const inventory = await vehicles.load()
      const current = read()
      if (
        !availableVehicle(inventory, workshopVehicleId) ||
        !current.customers.some(
          (customer) => customer.id === customerId && !customer.archivedAt,
        )
      )
        return 'unavailable'
      if (
        current.links.some(
          (link) =>
            !link.removedAt &&
            link.customerId === customerId &&
            link.workshopVehicleId === workshopVehicleId,
        )
      )
        return 'duplicate'
      if (inventory.temporary) temporary = true
      commit({
        ...current,
        links: [
          ...current.links,
          {
            id: crypto.randomUUID(),
            workshopVehicleId,
            customerId,
            isPrimaryContact: false,
            createdAt: new Date().toISOString(),
            removedAt: null,
          },
        ],
      })
      return 'saved'
    },
    async setPrimary(linkId) {
      const inventory = await vehicles.load()
      const current = read()
      const chosen = current.links.find(
        (link) => link.id === linkId && !link.removedAt,
      )
      if (
        !chosen ||
        !availableVehicle(inventory, chosen.workshopVehicleId) ||
        !current.customers.some(
          (customer) =>
            customer.id === chosen.customerId && !customer.archivedAt,
        )
      )
        return 'unavailable'
      if (inventory.temporary) temporary = true
      commit({
        ...current,
        links: current.links.map((link) =>
          !link.removedAt && link.workshopVehicleId === chosen.workshopVehicleId
            ? { ...link, isPrimaryContact: link.id === linkId }
            : link,
        ),
      })
      return 'saved'
    },
    async removeLink(linkId) {
      const inventory = await vehicles.load()
      const current = read()
      const chosen = current.links.find(
        (link) => link.id === linkId && !link.removedAt,
      )
      if (
        !chosen ||
        !availableVehicle(inventory, chosen.workshopVehicleId, true)
      )
        return 'unavailable'
      if (inventory.temporary) temporary = true
      const now = new Date().toISOString()
      commit({
        ...current,
        links: current.links.map((link) =>
          link.id === linkId
            ? { ...link, isPrimaryContact: false, removedAt: now }
            : link,
        ),
      })
      return 'saved'
    },
  }
}

export const customerRepository = createCustomerRepository(
  () => window.localStorage,
  vehicleRepository,
)
