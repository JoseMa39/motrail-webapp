export const locale = 'es-ES'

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
