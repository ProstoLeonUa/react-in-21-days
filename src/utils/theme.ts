import type { Theme } from "../types/theme"

export const isTheme = (value: unknown): value is Theme => {
	return value === 'light' || value === 'dark'
}