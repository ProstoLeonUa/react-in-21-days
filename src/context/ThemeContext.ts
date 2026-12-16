import { createContext, use } from 'react'
import type { Theme } from '../types/theme'

export interface ThemeContextValue {
	theme: Theme
	toggleTheme: () => void
}
export const ThemeContext = createContext<ThemeContextValue | null>(null)
export const useTheme = (): ThemeContextValue => {
	const value = use(ThemeContext)

	if (value === null) throw new Error('useTheme має викликатися всередині <ThemeProvider>')
	return value
}
