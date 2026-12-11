export const locale = 'es-ES'

export const messages = {
  skipNavigation: 'Ir al contenido',
  primaryNavigation: 'Navegación principal',
  additionalNavigation: 'Más secciones',
  home: 'Inicio',
  vehicles: 'Vehículos',
  customers: 'Clientes',
  quotations: 'Presupuestos',
  repairs: 'Reparaciones',
  history: 'Historial',
  settings: 'Ajustes',
  more: 'Más',
  overview: 'Resumen del taller',
  greeting: '¡Hola, equipo!',
  demo: 'Datos de demostración',
  newQuotation: 'Nuevo presupuesto',
  pending: 'Pendientes',
  inRepair: 'En reparación',
  ready: 'Listos para entregar',
  recentActivity: 'Actividad reciente',
  quotationPrepared: 'Presupuesto preparado',
  repairStarted: 'Reparación iniciada',
  vehicleReady: 'Vehículo listo para entregar',
  vehicleOne: 'Vehículo de prueba 01',
  vehicleTwo: 'Vehículo de prueba 02',
  vehicleThree: 'Vehículo de prueba 03',
  comingSoon: 'Próximamente',
  unavailable: 'Esta función todavía no está disponible.',
  backHome: 'Volver al inicio',
  notFound: 'Página no encontrada',
  notFoundDescription: 'No encontramos la página que buscas.',
  theme: 'Tema',
  light: 'Claro',
  dark: 'Oscuro',
  system: 'Del sistema',
  loading: 'Cargando el resumen del taller…',
  loadError: 'No se ha podido cargar el resumen del taller.',
  retry: 'Volver a intentar',
  emptyActivity: 'Todavía no hay actividad reciente.',
} as const

export const formatDate = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
}).format

export const formatNumber = new Intl.NumberFormat(locale).format

export const formatCurrency = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: 'EUR',
}).format
