import { registrationCountries, vehicleMakes, vehicleModels } from './catalogue'
import {
  fuelTypes,
  includesOption,
  manualEntry,
  normalizePlate,
  normalizeVin,
  operationalStatuses,
  parseMileage,
  transmissionTypes,
  validateVehicle,
} from './domain'
import type {
  VehicleErrors,
  VehicleIdentifier,
  VehicleInput,
  VehicleRecord,
} from './domain'

export const demoWorkshopId = 'horizonte-demo'
export const vehicleStorageKey = `motrail:vehicles:${demoWorkshopId}:v1`
export const demoVehicleIds = {
  van: '8c7fd272-091a-4f4a-9b76-704af1c6c901',
  hatchback: '8c7fd272-091a-4f4a-9b76-704af1c6c902',
  compact: '8c7fd272-091a-4f4a-9b76-704af1c6c903',
  estate: '8c7fd272-091a-4f4a-9b76-704af1c6c904',
} as const

const seedDate = '2026-12-01T08:00:00.000Z'
const seedVehicles = [
  {
    id: demoVehicleIds.van,
    makeId: 'renault',
    modelId: 'renault:kangoo',
    plate: 'DEMO-01',
    manufactureYear: 2018,
    mileageKm: 98200,
    demoStatus: 'awaitingApproval',
  },
  {
    id: demoVehicleIds.hatchback,
    makeId: 'seat',
    modelId: 'seat:ibiza',
    plate: 'DEMO-02',
    manufactureYear: 2020,
    mileageKm: 52400,
    demoStatus: 'inRepair',
  },
  {
    id: demoVehicleIds.compact,
    makeId: 'toyota',
    modelId: 'toyota:yaris',
    plate: 'DEMO-03',
    manufactureYear: 2022,
    mileageKm: 34600,
    demoStatus: 'awaitingApproval',
  },
  {
    id: demoVehicleIds.estate,
    makeId: 'skoda',
    modelId: 'skoda:octavia',
    plate: 'DEMO-04',
    manufactureYear: 2019,
    mileageKm: 113800,
    demoStatus: 'readyForCollection',
  },
] as const

function makeSeed(): VehicleRecord[] {
  return seedVehicles.map(
    ({
      id,
      makeId,
      modelId,
      plate,
      manufactureYear,
      mileageKm,
      demoStatus,
    }) => ({
      vehicle: {
        id,
        makeId,
        modelId,
        manufactureYear,
        createdAt: seedDate,
        updatedAt: seedDate,
      },
      identifiers: [
        {
          id: `plate-${id}`,
          vehicleId: id,
          type: 'REGISTRATION_PLATE',
          value: plate,
          normalizedValue: normalizePlate(plate),
          countryCode: 'ES',
        },
      ],
      workshop: {
        id: `workshop-${id}`,
        workshopId: demoWorkshopId,
        vehicleId: id,
        notes: '',
        archivedAt: null,
        createdAt: seedDate,
        updatedAt: seedDate,
      },
      mileage: [
        {
          id: `mileage-${id}`,
          vehicleId: id,
          workshopId: demoWorkshopId,
          mileageKm,
          recordedAt: seedDate,
          createdAt: seedDate,
        },
      ],
      demoStatus,
    }),
  )
}

type Snapshot = { records: VehicleRecord[]; temporary: boolean }
type SaveResult =
  | { kind: 'saved'; id: string }
  | { kind: 'invalid'; errors: VehicleErrors }
  | { kind: 'missing' }
type MileageResult = 'saved' | 'invalid' | 'missing' | 'archived' | 'lower'

export interface VehicleRepository {
  load(): Promise<Snapshot>
  save(input: VehicleInput, id?: string): Promise<SaveResult>
  setArchived(id: string, archived: boolean): Promise<boolean>
  addMileage(
    id: string,
    value: string,
    acceptLower?: boolean,
  ): Promise<MileageResult>
}

type BrowserStorage = Pick<Storage, 'getItem' | 'setItem'>
type UnknownRecord = Record<string, unknown>
const object = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const string = (value: unknown): value is string => typeof value === 'string'
const date = (value: unknown): value is string =>
  string(value) && Number.isFinite(Date.parse(value))
const number = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value)
const optional = <T>(
  value: unknown,
  predicate: (value: unknown) => value is T,
) => value === undefined || predicate(value)

function validRecord(value: unknown): value is VehicleRecord {
  if (!object(value)) return false
  const { vehicle, identifiers, workshop, mileage, demoStatus } = value
  if (
    !object(vehicle) ||
    !object(workshop) ||
    !Array.isArray(identifiers) ||
    !Array.isArray(mileage)
  )
    return false
  const { id, makeId, modelId, fallbackMake, fallbackModel } = vehicle
  if (!string(id) || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
    return false
  const validMake =
    makeId === undefined
      ? string(fallbackMake) && fallbackMake.trim().length > 0
      : vehicleMakes.some((make) => make.id === makeId)
  const validModel =
    modelId === undefined
      ? string(fallbackModel) && fallbackModel.trim().length > 0
      : vehicleModels.some(
          (model) => model.id === modelId && model.makeId === makeId,
        )

  const validIdentifiers = identifiers.every((item: unknown) => {
    if (
      !object(item) ||
      !string(item.id) ||
      item.vehicleId !== id ||
      !string(item.value) ||
      !string(item.normalizedValue)
    )
      return false
    return item.type === 'REGISTRATION_PLATE'
      ? registrationCountries.some(({ code }) => code === item.countryCode) &&
          item.normalizedValue === normalizePlate(item.value) &&
          item.normalizedValue.length > 0
      : item.type === 'VIN' && item.normalizedValue === normalizeVin(item.value)
  })
  return (
    validMake &&
    validModel &&
    optional(fallbackMake, string) &&
    optional(fallbackModel, string) &&
    date(vehicle.createdAt) &&
    date(vehicle.updatedAt) &&
    optional(vehicle.manufactureYear, number) &&
    optional(vehicle.color, string) &&
    (vehicle.fuelType === undefined ||
      (string(vehicle.fuelType) &&
        includesOption(fuelTypes, vehicle.fuelType))) &&
    (vehicle.transmissionType === undefined ||
      (string(vehicle.transmissionType) &&
        includesOption(transmissionTypes, vehicle.transmissionType))) &&
    string(workshop.id) &&
    workshop.workshopId === demoWorkshopId &&
    workshop.vehicleId === id &&
    string(workshop.notes) &&
    date(workshop.createdAt) &&
    date(workshop.updatedAt) &&
    (workshop.archivedAt === null || date(workshop.archivedAt)) &&
    validIdentifiers &&
    identifiers.length <= 2 &&
    identifiers.filter((item) => item.type === 'REGISTRATION_PLATE').length ===
      1 &&
    mileage.every(
      (item: unknown) =>
        object(item) &&
        string(item.id) &&
        item.vehicleId === id &&
        item.workshopId === demoWorkshopId &&
        number(item.mileageKm) &&
        item.mileageKm >= 0 &&
        date(item.recordedAt) &&
        date(item.createdAt),
    ) &&
    (demoStatus === undefined ||
      (string(demoStatus) && includesOption(operationalStatuses, demoStatus)))
  )
}

function readRecords(raw: string): VehicleRecord[] {
  const value: unknown = JSON.parse(raw)
  if (
    !object(value) ||
    value.version !== 1 ||
    !Array.isArray(value.records) ||
    !value.records.every(validRecord)
  )
    throw new Error('Invalid vehicle snapshot')
  const ids = new Set<string>()
  const identifiers = new Set<string>()
  for (const record of value.records) {
    if (ids.has(record.vehicle.id))
      throw new Error('Duplicate vehicle identity')
    ids.add(record.vehicle.id)
    for (const item of record.identifiers) {
      const key =
        item.type === 'VIN'
          ? `vin:${item.normalizedValue}`
          : `plate:${item.countryCode}:${item.normalizedValue}`
      if (identifiers.has(key)) throw new Error('Duplicate vehicle identifier')
      identifiers.add(key)
    }
  }
  return value.records
}

function buildRecord(
  input: VehicleInput,
  existing?: VehicleRecord,
): VehicleRecord {
  const id = existing?.vehicle.id ?? crypto.randomUUID()
  const now = new Date().toISOString()
  const makeId = input.makeId === manualEntry ? undefined : input.makeId
  const modelId =
    !makeId || input.modelId === manualEntry ? undefined : input.modelId
  const identifiers: VehicleIdentifier[] = [
    {
      id:
        existing?.identifiers.find(({ type }) => type === 'REGISTRATION_PLATE')
          ?.id ?? crypto.randomUUID(),
      vehicleId: id,
      type: 'REGISTRATION_PLATE',
      value: input.plate.trim().normalize('NFKC').toUpperCase(),
      normalizedValue: normalizePlate(input.plate),
      countryCode: input.countryCode,
    },
  ]
  if (input.vin.trim()) {
    const vin = normalizeVin(input.vin)
    identifiers.push({
      id:
        existing?.identifiers.find(({ type }) => type === 'VIN')?.id ??
        crypto.randomUUID(),
      vehicleId: id,
      type: 'VIN',
      value: vin,
      normalizedValue: vin,
    })
  }
  const initialMileage = existing ? undefined : parseMileage(input.mileageKm)
  return {
    vehicle: {
      id,
      makeId,
      modelId,
      fallbackMake: makeId ? undefined : input.fallbackMake.trim(),
      fallbackModel: modelId ? undefined : input.fallbackModel.trim(),
      manufactureYear: input.manufactureYear.trim()
        ? Number(input.manufactureYear)
        : undefined,
      fuelType: includesOption(fuelTypes, input.fuelType)
        ? input.fuelType
        : undefined,
      transmissionType: includesOption(
        transmissionTypes,
        input.transmissionType,
      )
        ? input.transmissionType
        : undefined,
      color: input.color.trim() || undefined,
      createdAt: existing?.vehicle.createdAt ?? now,
      updatedAt: now,
    },
    identifiers,
    workshop: {
      id: existing?.workshop.id ?? crypto.randomUUID(),
      workshopId: demoWorkshopId,
      vehicleId: id,
      notes: input.notes.trim(),
      archivedAt: existing?.workshop.archivedAt ?? null,
      createdAt: existing?.workshop.createdAt ?? now,
      updatedAt: now,
    },
    mileage:
      existing?.mileage ??
      (initialMileage === undefined
        ? []
        : [
            {
              id: crypto.randomUUID(),
              vehicleId: id,
              workshopId: demoWorkshopId,
              mileageKm: initialMileage,
              recordedAt: now,
              createdAt: now,
            },
          ]),
    demoStatus: existing?.demoStatus,
  }
}

export function createVehicleRepository(
  storage: () => BrowserStorage,
): VehicleRepository {
  let records = makeSeed()
  let temporary = false

  function read() {
    if (!temporary) {
      try {
        const raw = storage().getItem(vehicleStorageKey)
        records = raw === null ? makeSeed() : readRecords(raw)
      } catch {
        temporary = true
      }
    }
    return records
  }

  function commit(next: VehicleRecord[]) {
    records = next
    if (!temporary) {
      try {
        storage().setItem(
          vehicleStorageKey,
          JSON.stringify({ version: 1, records }),
        )
      } catch {
        temporary = true
      }
    }
  }

  return {
    async load() {
      return { records: read(), temporary }
    },
    async save(input, id) {
      const current = read()
      const existing = current.find(({ vehicle }) => vehicle.id === id)
      if (id && !existing) return { kind: 'missing' }
      const errors = validateVehicle(input, current, id)
      if (Object.keys(errors).length) return { kind: 'invalid', errors }
      const record = buildRecord(input, existing)
      commit(
        existing
          ? current.map((item) => (item === existing ? record : item))
          : [...current, record],
      )
      return { kind: 'saved', id: record.vehicle.id }
    },
    async setArchived(id, archived) {
      const current = read()
      const existing = current.find(({ vehicle }) => vehicle.id === id)
      if (!existing) return false
      if (Boolean(existing.workshop.archivedAt) === archived) return true
      const now = new Date().toISOString()
      const workshop = {
        ...existing.workshop,
        archivedAt: archived ? now : null,
        updatedAt: now,
      }
      commit(
        current.map((item) =>
          item === existing ? { ...existing, workshop } : item,
        ),
      )
      return true
    },
    async addMileage(id, value, acceptLower = false) {
      const mileageKm = parseMileage(value)
      if (mileageKm === undefined) return 'invalid'
      const current = read()
      const existing = current.find(({ vehicle }) => vehicle.id === id)
      if (!existing) return 'missing'
      if (existing.workshop.archivedAt) return 'archived'
      if (
        !acceptLower &&
        existing.mileage.some((item) => item.mileageKm > mileageKm)
      )
        return 'lower'
      const now = new Date().toISOString()
      const mileage = [
        ...existing.mileage,
        {
          id: crypto.randomUUID(),
          vehicleId: id,
          workshopId: demoWorkshopId,
          mileageKm,
          recordedAt: now,
          createdAt: now,
        },
      ]
      commit(
        current.map((item) =>
          item === existing ? { ...existing, mileage } : item,
        ),
      )
      return 'saved'
    },
  }
}

export const vehicleRepository = createVehicleRepository(
  () => window.localStorage,
)
