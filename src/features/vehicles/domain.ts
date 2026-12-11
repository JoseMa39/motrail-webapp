import {
  normalizeSearch,
  registrationCountries,
  vehicleMakes,
  vehicleModels,
} from './catalogue'

export const fuelTypes = [
  'petrol',
  'diesel',
  'hybrid',
  'electric',
  'lpg',
  'cng',
  'otherFuel',
] as const
export const transmissionTypes = [
  'manualTransmission',
  'automaticTransmission',
  'otherTransmission',
] as const
export const operationalStatuses = [
  'awaitingApproval',
  'CHANGES_REQUESTED',
  'inRepair',
  'readyForCollection',
] as const
export type FuelType = (typeof fuelTypes)[number]
export type TransmissionType = (typeof transmissionTypes)[number]
export type OperationalStatus = (typeof operationalStatuses)[number]

export type Vehicle = {
  id: string
  makeId?: string
  modelId?: string
  fallbackMake?: string
  fallbackModel?: string
  manufactureYear?: number
  fuelType?: FuelType
  transmissionType?: TransmissionType
  color?: string
  createdAt: string
  updatedAt: string
}

type IdentifierBase = {
  id: string
  vehicleId: string
  value: string
  normalizedValue: string
}
export type VehicleIdentifier = IdentifierBase &
  ({ type: 'REGISTRATION_PLATE'; countryCode: string } | { type: 'VIN' })
export type WorkshopVehicle = {
  id: string
  workshopId: string
  vehicleId: string
  notes: string
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}
export type MileageRecord = {
  id: string
  vehicleId: string
  workshopId: string
  mileageKm: number
  recordedAt: string
  createdAt: string
}
export type VehicleRecord = {
  vehicle: Vehicle
  identifiers: VehicleIdentifier[]
  workshop: WorkshopVehicle
  mileage: MileageRecord[]
  demoStatus?: OperationalStatus
}
export type VehicleInput = {
  plate: string
  countryCode: string
  makeId: string
  modelId: string
  fallbackMake: string
  fallbackModel: string
  manufactureYear: string
  vin: string
  mileageKm: string
  fuelType: string
  transmissionType: string
  color: string
  notes: string
}
export type VehicleErrors = Partial<
  Record<
    keyof VehicleInput,
    | 'requiredField'
    | 'invalidPlate'
    | 'invalidCountry'
    | 'invalidModel'
    | 'invalidYear'
    | 'invalidVin'
    | 'invalidMileage'
    | 'invalidOption'
    | 'tooLong'
    | 'duplicatePlate'
    | 'duplicateVin'
  >
>

export const manualEntry = 'manual'
export const emptyVehicleInput: VehicleInput = {
  plate: '',
  countryCode: 'ES',
  makeId: '',
  modelId: '',
  fallbackMake: '',
  fallbackModel: '',
  manufactureYear: '',
  vin: '',
  mileageKm: '',
  fuelType: '',
  transmissionType: '',
  color: '',
  notes: '',
}

export function normalizePlate(plate: string) {
  return plate
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[\s.-]/gu, '')
}

export function normalizeVin(vin: string) {
  return vin.normalize('NFKC').trim().toUpperCase()
}

export function registration(record: VehicleRecord) {
  return record.identifiers.find(
    (identifier) => identifier.type === 'REGISTRATION_PLATE',
  )
}

export function vehicleName(vehicle: Vehicle) {
  return {
    make:
      vehicleMakes.find(({ id }) => id === vehicle.makeId)?.name ??
      vehicle.fallbackMake ??
      '',
    model:
      vehicleModels.find(({ id }) => id === vehicle.modelId)?.name ??
      vehicle.fallbackModel ??
      '',
  }
}

export function latestMileage(record: VehicleRecord) {
  return [...record.mileage]
    .reverse()
    .sort(
      (a, b) =>
        b.recordedAt.localeCompare(a.recordedAt) ||
        b.createdAt.localeCompare(a.createdAt),
    )[0]
}

export function matchesVehicle(record: VehicleRecord, query: string) {
  const name = vehicleName(record.vehicle)
  const term = normalizeSearch(query)
  const plate = normalizePlate(query)
  return (
    normalizeSearch(`${name.make} ${name.model}`).includes(term) ||
    record.identifiers.some((identifier) =>
      identifier.type === 'REGISTRATION_PLATE'
        ? plate.length > 0 && identifier.normalizedValue.includes(plate)
        : identifier.normalizedValue.includes(normalizeVin(query)),
    )
  )
}

export function parseMileage(input: string) {
  const value = input.trim()
  const number = Number(value)
  return /^\d{1,7}$/.test(value) && Number.isSafeInteger(number)
    ? number
    : undefined
}

export function includesOption<T extends string>(
  options: readonly T[],
  value: string,
): value is T {
  return options.some((option) => option === value)
}

export function validateVehicle(
  input: VehicleInput,
  records: VehicleRecord[],
  currentId?: string,
): VehicleErrors {
  const errors: VehicleErrors = {}
  const plate = normalizePlate(input.plate)
  const vin = normalizeVin(input.vin)
  const otherRecords = records.filter(({ vehicle }) => vehicle.id !== currentId)
  if (!input.plate.trim()) errors.plate = 'requiredField'
  else if (!/^[\p{L}\p{N}]{2,15}$/u.test(plate) || input.plate.length > 24)
    errors.plate = 'invalidPlate'
  else if (
    otherRecords.some((record) => {
      const identifier = registration(record)
      return (
        identifier?.normalizedValue === plate &&
        identifier.countryCode === input.countryCode
      )
    })
  )
    errors.plate = 'duplicatePlate'

  if (!registrationCountries.some(({ code }) => code === input.countryCode))
    errors.countryCode = 'invalidCountry'
  const manualMake = input.makeId === manualEntry
  if (!manualMake && !vehicleMakes.some(({ id }) => id === input.makeId))
    errors.makeId = 'requiredField'
  if (manualMake && !input.fallbackMake.trim())
    errors.fallbackMake = 'requiredField'
  if (manualMake || input.modelId === manualEntry) {
    if (!input.fallbackModel.trim()) errors.fallbackModel = 'requiredField'
  } else if (
    !vehicleModels.some(
      ({ id, makeId }) => id === input.modelId && makeId === input.makeId,
    )
  ) {
    errors.modelId = input.modelId ? 'invalidModel' : 'requiredField'
  }

  if (
    input.manufactureYear.trim() &&
    (!/^\d{4}$/.test(input.manufactureYear.trim()) ||
      Number(input.manufactureYear) < 1886 ||
      Number(input.manufactureYear) > new Date().getFullYear() + 1)
  ) {
    errors.manufactureYear = 'invalidYear'
  }
  if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) errors.vin = 'invalidVin'
  else if (
    vin &&
    otherRecords.some(({ identifiers }) =>
      identifiers.some(
        (identifier) =>
          identifier.type === 'VIN' && identifier.normalizedValue === vin,
      ),
    )
  )
    errors.vin = 'duplicateVin'
  if (input.mileageKm.trim() && parseMileage(input.mileageKm) === undefined)
    errors.mileageKm = 'invalidMileage'
  if (input.fuelType && !includesOption(fuelTypes, input.fuelType))
    errors.fuelType = 'invalidOption'
  if (
    input.transmissionType &&
    !includesOption(transmissionTypes, input.transmissionType)
  )
    errors.transmissionType = 'invalidOption'
  for (const [field, limit] of [
    ['fallbackMake', 80],
    ['fallbackModel', 80],
    ['color', 60],
    ['notes', 1500],
  ] as const) {
    if (input[field].trim().length > limit) errors[field] = 'tooLong'
  }
  return errors
}

export function inputFromVehicle(record: VehicleRecord): VehicleInput {
  const { vehicle, identifiers, workshop } = record
  const plate = registration(record)
  return {
    plate: plate?.value ?? '',
    countryCode: plate?.countryCode ?? 'ES',
    makeId: vehicle.makeId ?? manualEntry,
    modelId: vehicle.modelId ?? manualEntry,
    fallbackMake: vehicle.fallbackMake ?? '',
    fallbackModel: vehicle.fallbackModel ?? '',
    manufactureYear: vehicle.manufactureYear?.toString() ?? '',
    vin: identifiers.find(({ type }) => type === 'VIN')?.value ?? '',
    mileageKm: '',
    fuelType: vehicle.fuelType ?? '',
    transmissionType: vehicle.transmissionType ?? '',
    color: vehicle.color ?? '',
    notes: workshop.notes,
  }
}
