import { normalizeSearch } from '../vehicles/catalogue'
import { normalizePlate, registration } from '../vehicles/domain'
import type { VehicleRecord } from '../vehicles/domain'

export const customerTypes = ['individual', 'business'] as const
export type CustomerType = (typeof customerTypes)[number]
export type CustomerInput = {
  type: CustomerType
  name: string
  phone: string
  email: string
  taxId: string
  contactName: string
  notes: string
}
export type Customer = CustomerInput & {
  id: string
  workshopId: string
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}
export type WorkshopVehicleCustomer = {
  id: string
  workshopVehicleId: string
  customerId: string
  isPrimaryContact: boolean
  createdAt: string
  removedAt: string | null
}
export type CustomerErrors = Partial<
  Record<
    keyof CustomerInput,
    | 'requiredField'
    | 'invalidPhone'
    | 'invalidEmail'
    | 'invalidTaxId'
    | 'tooLong'
    | 'invalidOption'
  >
>

export const newCustomer: CustomerInput = {
  type: 'individual',
  name: '',
  phone: '',
  email: '',
  taxId: '',
  contactName: '',
  notes: '',
}

export function normalizePhone(value: string) {
  const clean = value
    .normalize('NFKC')
    .trim()
    .replace(/[\s().-]/g, '')
  return clean.startsWith('00') ? '+' + clean.slice(2) : clean
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

export function normalizeTaxId(value: string) {
  return value
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[\s./-]/g, '')
}

export function validateCustomer(input: CustomerInput): CustomerErrors {
  const errors: CustomerErrors = {}
  if (!customerTypes.includes(input.type)) errors.type = 'invalidOption'
  if (!input.name.trim()) errors.name = 'requiredField'
  if (input.phone.trim() && !/^\+?\d{5,17}$/.test(normalizePhone(input.phone)))
    errors.phone = 'invalidPhone'
  if (
    input.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(normalizeEmail(input.email))
  )
    errors.email = 'invalidEmail'
  if (
    input.taxId.trim() &&
    !/^[\p{L}\p{N}]{2,30}$/u.test(normalizeTaxId(input.taxId))
  )
    errors.taxId = 'invalidTaxId'
  for (const [field, limit] of [
    ['name', 120],
    ['contactName', 120],
    ['phone', 40],
    ['email', 254],
    ['taxId', 50],
    ['notes', 1500],
  ] as const) {
    if (input[field].trim().length > limit) errors[field] = 'tooLong'
  }
  return errors
}

export function duplicateCustomers(
  input: CustomerInput,
  customers: Customer[],
  currentId?: string,
) {
  const phone = normalizePhone(input.phone)
  const email = normalizeEmail(input.email)
  const taxId = normalizeTaxId(input.taxId)
  return customers.filter(
    (customer) =>
      customer.id !== currentId &&
      ((phone && phone === normalizePhone(customer.phone)) ||
        (email && email === normalizeEmail(customer.email)) ||
        (taxId && taxId === normalizeTaxId(customer.taxId))),
  )
}

export function matchesCustomer(
  customer: Customer,
  vehicles: VehicleRecord[],
  query: string,
) {
  const text = normalizeSearch(query)
  const phone = normalizePhone(query)
  const taxId = normalizeTaxId(query)
  const plate = normalizePlate(query)
  return (
    normalizeSearch(customer.name).includes(text) ||
    normalizeEmail(customer.email).includes(normalizeEmail(query)) ||
    Boolean(phone && normalizePhone(customer.phone).includes(phone)) ||
    Boolean(taxId && normalizeTaxId(customer.taxId).includes(taxId)) ||
    Boolean(
      plate &&
      vehicles.some((record) =>
        registration(record)?.normalizedValue.includes(plate),
      ),
    )
  )
}

export function linkedVehicles(
  customerId: string,
  links: WorkshopVehicleCustomer[],
  vehicles: VehicleRecord[],
) {
  return links.flatMap((link) => {
    if (link.customerId !== customerId || link.removedAt) return []
    const vehicle = vehicles.find(
      ({ workshop }) => workshop.id === link.workshopVehicleId,
    )
    return vehicle ? [{ link, vehicle }] : []
  })
}
