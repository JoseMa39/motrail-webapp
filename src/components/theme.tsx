import { useTranslation } from 'react-i18next'
import { SunMoon } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { isTheme, themeChanged, themes } from '../app/theme-preference'

export function ThemeControl() {
  const { t } = useTranslation()
  const theme = useAppSelector((state) => state.theme)
  const dispatch = useAppDispatch()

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
          if (isTheme(value)) dispatch(themeChanged(value))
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
