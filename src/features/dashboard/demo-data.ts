type Activity = {
  id: string
  event: 'quotationPrepared' | 'repairStarted' | 'vehicleReady'
  vehicle: 'vehicleOne' | 'vehicleTwo' | 'vehicleThree'
  date: string
  amount?: number
}

export type DashboardData = {
  counts: Record<'pending' | 'inRepair' | 'ready', number>
  activity: Activity[]
}

export interface DashboardSource {
  load(): Promise<DashboardData>
}

export const demoDashboard: DashboardSource = {
  async load() {
    return {
      counts: { pending: 4, inRepair: 3, ready: 2 },
      activity: [
        {
          id: 'demo-3',
          event: 'quotationPrepared',
          vehicle: 'vehicleOne',
          date: '2026-12-10',
          amount: 315.5,
        },
        {
          id: 'demo-2',
          event: 'repairStarted',
          vehicle: 'vehicleTwo',
          date: '2026-12-09',
        },
        {
          id: 'demo-1',
          event: 'vehicleReady',
          vehicle: 'vehicleThree',
          date: '2026-12-08',
        },
      ],
    }
  },
}
