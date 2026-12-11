import { demoWorkshop } from '../../demo-workshop'
import { effectiveRevisions } from '../quotations/domain'
import { quotationRepository } from '../quotations/repository'
import { registration, vehicleName } from '../vehicles/domain'
import { demoVehicleIds, vehicleRepository } from '../vehicles/repository'

type Vehicle = { id: string; reference: string; model: string }
type WorkshopItem = { id: string; vehicle: Vehicle; timestamp: string }
type Quotation = WorkshopItem & {
  reference: string
  status: 'PENDING' | 'CHANGES_REQUESTED' | 'ACCEPTED'
  amount: number
}
type ActiveVehicle = WorkshopItem & { status?: 'inRepair' | 'ready' }
type Activity = WorkshopItem & {
  event:
    | 'quotationSent'
    | 'quotationApproved'
    | 'CHANGES_REQUESTED'
    | 'repairStarted'
    | 'vehicleReady'
  quotationId?: string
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

const estate = {
  id: demoVehicleIds.estate,
  reference: 'DEMO-04',
  model: 'Škoda Octavia',
}
const hatchback = {
  id: demoVehicleIds.hatchback,
  reference: 'DEMO-02',
  model: 'SEAT Ibiza',
}
const readyAt = '2026-12-10T11:00:00+01:00'

export const demoDashboard: DashboardSource = {
  async load() {
    const [{ records }, { revisions, events }] = await Promise.all([
      vehicleRepository.load(),
      quotationRepository.load(),
    ])
    const active = records.filter(({ workshop }) => !workshop.archivedAt)
    const identities = new Map(
      records.map((record) => {
        const { make, model } = vehicleName(record.vehicle)
        return [
          record.vehicle.id,
          {
            id: record.vehicle.id,
            model: `${make} ${model}`.trim(),
            reference: registration(record)?.value ?? '',
          },
        ]
      }),
    )
    const demoActivities: Activity[] = [
      {
        id: 'event-01',
        vehicle: identities.get(estate.id) ?? estate,
        event: 'vehicleReady',
        timestamp: readyAt,
      },
      {
        id: 'event-03',
        vehicle: identities.get(hatchback.id) ?? hatchback,
        event: 'repairStarted',
        timestamp: '2026-12-10T09:30:00+01:00',
      },
    ]
    const quotationEvents = events.flatMap((event): Activity[] => {
      const revision = revisions.find(({ id }) => id === event.revisionId)
      const snapshot = revision?.snapshot
      const type =
        event.newStatus === 'PENDING' && event.previousStatus === 'FINALIZED'
          ? 'quotationSent'
          : event.newStatus === 'ACCEPTED'
            ? 'quotationApproved'
            : event.newStatus === 'CHANGES_REQUESTED'
              ? 'CHANGES_REQUESTED'
              : undefined
      if (!snapshot || !revision || !type) return []
      return [
        {
          id: event.id,
          quotationId: revision.id,
          event: type,
          timestamp: event.createdAt,
          vehicle: {
            id: revision.content.workshopVehicleId,
            model: snapshot.vehicle.name,
            reference: snapshot.vehicle.plate,
          },
        },
      ]
    })
    return {
      workshop: demoWorkshop,
      quotations: effectiveRevisions(revisions).flatMap(
        (revision): Quotation[] => {
          const { snapshot, status } = revision
          if (
            !snapshot ||
            (status !== 'PENDING' &&
              status !== 'CHANGES_REQUESTED' &&
              status !== 'ACCEPTED')
          )
            return []
          return [
            {
              id: revision.id,
              reference: snapshot.reference,
              status,
              amount: snapshot.totals.totalCents / 100,
              timestamp: revision.updatedAt,
              vehicle: {
                id: revision.content.workshopVehicleId,
                model: snapshot.vehicle.name,
                reference: snapshot.vehicle.plate,
              },
            },
          ]
        },
      ),
      activeVehicles: active.map((record) => ({
        id: record.vehicle.id,
        vehicle: identities.get(record.vehicle.id)!,
        status:
          record.demoStatus === 'readyForCollection'
            ? 'ready'
            : record.demoStatus === 'inRepair'
              ? 'inRepair'
              : undefined,
        timestamp:
          record.vehicle.id === demoVehicleIds.estate
            ? readyAt
            : record.workshop.createdAt,
      })),
      activity: newestFirst([...demoActivities, ...quotationEvents]).slice(
        0,
        10,
      ),
    }
  },
}
