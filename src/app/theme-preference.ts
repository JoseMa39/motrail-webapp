import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { AppStore } from './store'

export const themes = ['system', 'light', 'dark'] as const
export type Theme = (typeof themes)[number]
const preferenceKey = 'motrail-theme'

export function isTheme(value: string | null): value is Theme {
  return themes.some((theme) => theme === value)
}

export function readThemePreference(): Theme {
  try {
    const saved = window.localStorage.getItem(preferenceKey)
    if (isTheme(saved)) return saved
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
  return 'system'
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: 'system' as Theme,
  reducers: {
    themeChanged: (_current, action: PayloadAction<Theme>) => action.payload,
  },
})

export const { themeChanged } = themeSlice.actions
export const themeReducer = themeSlice.reducer

export function connectThemePreference(store: AppStore) {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
  let preference = store.getState().theme

  function applyTheme() {
    document.documentElement.dataset.theme =
      preference === 'system'
        ? systemTheme.matches
          ? 'dark'
          : 'light'
        : preference
  }

  applyTheme()
  systemTheme.addEventListener('change', applyTheme)

  const unsubscribe = store.subscribe(() => {
    const next = store.getState().theme
    if (preference === next) return
    preference = next
    applyTheme()
    try {
      window.localStorage.setItem(preferenceKey, preference)
    } catch {
      // The preference still applies for the current page.
    }
  })

  return () => {
    unsubscribe()
    systemTheme.removeEventListener('change', applyTheme)
  }
}
