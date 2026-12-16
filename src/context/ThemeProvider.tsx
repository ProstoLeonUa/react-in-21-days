import { useEffect, type ReactNode } from 'react'
import { useLocalStorage } from '../hooks'
import { isTheme } from '../utils'
import { ThemeContext, type ThemeContextValue } from './ThemeContext'

const THEME_STORAGE_KEY = 'taskflow:theme'

interface ThemeProviderProps {
	children: ReactNode
}

export default function ThemeProvider({ children }: ThemeProviderProps) {
	const [theme, setTheme] = useLocalStorage(THEME_STORAGE_KEY, 'light', isTheme)

	useEffect(() => {
		document.documentElement.dataset.theme = theme
	}, [theme])

	const toggleTheme = () => {
		setTheme((current) => {
			return current === 'light' ? 'dark' : 'light'
		})
	}
	const value: ThemeContextValue = { theme, toggleTheme }
	return <ThemeContext value={value}>{children}</ThemeContext>
}
