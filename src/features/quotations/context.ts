import { quotationRepository } from './repository'

export function draftEditorPath(id: string) {
  return `/quotations/${encodeURIComponent(id)}/edit`
}

export async function returnedDraftPath(
  id: string | null | undefined,
  field: 'vehicleId' | 'customerId',
  value: string,
) {
  if (!id) return undefined
  const { revisions } = await quotationRepository.load()
  if (!revisions.some((item) => item.id === id && item.status === 'DRAFT'))
    return undefined
  return `${draftEditorPath(id)}?${field}=${encodeURIComponent(value)}`
}
