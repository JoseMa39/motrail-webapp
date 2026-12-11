import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { SunMoon } from 'lucide-react'

const themes = ['system', 'light', 'dark'] as const
type Theme = (typeof themes)[number]
const preferenceKey = 'motrail-theme'

function isTheme(value: string | null): value is Theme {
  return themes.some((theme) => theme === value)
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(preferenceKey)
    if (isTheme(saved)) return saved
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
  return 'system'
}

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
let preferredTheme = initialTheme()

function applyTheme() {
  const resolved = systemTheme.matches ? 'dark' : 'light'
  document.documentElement.dataset.theme =
    preferredTheme === 'system' ? resolved : preferredTheme
}

applyTheme()
systemTheme.addEventListener('change', applyTheme)

export function ThemeControl() {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(preferredTheme)

  return (
    <label className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-2 text-sm sm:gap-2 sm:px-3">
      <SunMoon
        className="hidden min-[360px]:block"
        size={18}
        aria-hidden="true"
      />
      <span className="sr-only">{t('theme')}</span>
      <select
        className="min-h-11 bg-card text-foreground"
        value={theme}
        onChange={(event) => {
          const value = event.currentTarget.value
          if (!isTheme(value)) return
          setTheme(value)
          preferredTheme = value
          applyTheme()
          try {
            localStorage.setItem(preferenceKey, value)
          } catch {
            // The theme still applies for the current page.
          }
        }}
      >
        {themes.map((value) => (
          <option key={value} value={value}>
            {t(value)}
          </option>
        ))}
      </select>
    </label>
  )
}
