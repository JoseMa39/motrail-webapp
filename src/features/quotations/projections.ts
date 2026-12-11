import type { OperationalStatus, VehicleRecord } from '../vehicles/domain'
import type { Revision } from './domain'

export function vehicleOperationalStatus(
  record: VehicleRecord,
  effective: Revision[],
): OperationalStatus | undefined {
  if (
    record.demoStatus === 'inRepair' ||
    record.demoStatus === 'readyForCollection'
  )
    return record.demoStatus
  const related = effective.filter(
    ({ content }) => content.workshopVehicleId === record.workshop.id,
  )
  if (related.some(({ status }) => status === 'CHANGES_REQUESTED'))
    return 'CHANGES_REQUESTED'
  if (related.some(({ status }) => status === 'PENDING'))
    return 'awaitingApproval'
  return undefined
}
