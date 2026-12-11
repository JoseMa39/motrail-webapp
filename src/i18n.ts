import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { spanish } from './locales/es-ES'
import { locale } from './localization'

const resources = {
  [locale]: { translation: spanish },
} as const

export type TranslationKey = keyof typeof spanish

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: (typeof resources)[typeof locale]
    strictKeyChecks: true
  }
}

export const i18n = createInstance()

void i18n.use(initReactI18next).init({
  resources,
  lng: locale,
  fallbackLng: locale,
  supportedLngs: Object.keys(resources),
  initAsync: false,
  interpolation: { escapeValue: false },
})
