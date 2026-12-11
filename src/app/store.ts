import { configureStore } from '@reduxjs/toolkit'
import { readThemePreference, themeReducer } from './theme-preference'

export const store = configureStore({
  reducer: { theme: themeReducer },
  preloadedState: { theme: readThemePreference() },
  devTools: import.meta.env.DEV,
})

export type AppStore = typeof store
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']
