type Vehicle = {
  id: string
  reference: string
  model: string
}

type WorkshopItem = {
  id: string
  vehicle: Vehicle
  timestamp: string
}

type Quotation = WorkshopItem & {
  reference: string
  status: 'awaitingApproval' | 'approved'
  amount: number
}

type ActiveVehicle = WorkshopItem & {
  status: 'awaitingApproval' | 'inRepair' | 'ready'
}

type Activity = WorkshopItem & {
  event:
    'quotationSent' | 'quotationApproved' | 'repairStarted' | 'vehicleReady'
}

export type DashboardData = {
  workshop: { name: string; operator: string }
  quotations: Quotation[]
  activeVehicles: ActiveVehicle[]
  activity: Activity[]
}

export interface DashboardSource {
  load(): Promise<DashboardData>
}

export function newestFirst<T extends { timestamp: string }>(
  items: readonly T[],
) {
  return [...items].sort(
    (first, second) =>
      Date.parse(second.timestamp) - Date.parse(first.timestamp),
  )
}

const van = { id: 'vehicle-01', reference: 'DEMO-01', model: 'Renault Kangoo' }
const hatchback = {
  id: 'vehicle-02',
  reference: 'DEMO-02',
  model: 'SEAT Ibiza',
}
const compact = {
  id: 'vehicle-03',
  reference: 'DEMO-03',
  model: 'Toyota Yaris',
}
const estate = {
  id: 'vehicle-04',
  reference: 'DEMO-04',
  model: 'Škoda Octavia',
}

export const demoWorkshop = { name: 'Taller Horizonte', operator: 'Álex' }

export const demoDashboard: DashboardSource = {
  async load() {
    return {
      workshop: demoWorkshop,
      quotations: [
        {
          id: 'quote-01',
          reference: 'PRE-1042',
          vehicle: van,
          status: 'awaitingApproval',
          amount: 315.5,
          timestamp: '2026-12-10T10:15:00+01:00',
        },
        {
          id: 'quote-02',
          reference: 'PRE-1041',
          vehicle: compact,
          status: 'awaitingApproval',
          amount: 189.9,
          timestamp: '2026-12-10T08:30:00+01:00',
        },
        {
          id: 'quote-03',
          reference: 'PRE-1040',
          vehicle: hatchback,
          status: 'approved',
          amount: 472,
          timestamp: '2026-12-10T09:05:00+01:00',
        },
        {
          id: 'quote-04',
          reference: 'PRE-1038',
          vehicle: estate,
          status: 'approved',
          amount: 249.75,
          timestamp: '2026-12-09T15:40:00+01:00',
        },
      ],
      activeVehicles: [
        {
          id: van.id,
          vehicle: van,
          status: 'awaitingApproval',
          timestamp: '2026-12-10T10:15:00+01:00',
        },
        {
          id: compact.id,
          vehicle: compact,
          status: 'awaitingApproval',
          timestamp: '2026-12-10T08:30:00+01:00',
        },
        {
          id: hatchback.id,
          vehicle: hatchback,
          status: 'inRepair',
          timestamp: '2026-12-10T09:30:00+01:00',
        },
        {
          id: estate.id,
          vehicle: estate,
          status: 'ready',
          timestamp: '2026-12-10T11:00:00+01:00',
        },
      ],
      activity: [
        {
          id: 'event-01',
          vehicle: estate,
          event: 'vehicleReady',
          timestamp: '2026-12-10T11:00:00+01:00',
        },
        {
          id: 'event-02',
          vehicle: van,
          event: 'quotationSent',
          timestamp: '2026-12-10T10:15:00+01:00',
        },
        {
          id: 'event-03',
          vehicle: hatchback,
          event: 'repairStarted',
          timestamp: '2026-12-10T09:30:00+01:00',
        },
        {
          id: 'event-04',
          vehicle: hatchback,
          event: 'quotationApproved',
          timestamp: '2026-12-10T09:05:00+01:00',
        },
      ],
    }
  },
}
