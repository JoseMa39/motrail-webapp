import { Navigate, useLocation, useParams } from 'react-router'

const legacySegments: Record<string, string> = {
  vehiculos: 'vehicles',
  clientes: 'customers',
  presupuestos: 'quotations',
  reparaciones: 'repairs',
  historial: 'history',
  ajustes: 'settings',
  nuevo: 'new',
  editar: 'edit',
  voz: 'voice',
  'vista-previa': 'preview',
}
export const legacySections = [
  'vehiculos',
  'clientes',
  'presupuestos',
  'reparaciones',
  'historial',
  'ajustes',
]

export function LegacyRoute({ section }: { section: string }) {
  const { '*': suffix = '' } = useParams()
  const { search, hash } = useLocation()
  const query = new URLSearchParams(search)
  for (const [oldKey, key] of [
    ['cliente', 'customerId'],
    ['vehiculo', 'vehicleId'],
  ]) {
    const value = query.get(oldKey)
    if (value && !query.has(key)) query.set(key, value)
    query.delete(oldKey)
  }
  const path = [section, ...suffix.split('/').filter(Boolean)]
    .map((part) => legacySegments[part] ?? encodeURIComponent(part))
    .join('/')
  return (
    <Navigate
      replace
      to={{ pathname: `/${path}`, search: query.toString(), hash }}
    />
  )
}
