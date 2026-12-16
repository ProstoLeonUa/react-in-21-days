import { useSyncExternalStore, type SetStateAction } from 'react'

const subscribe = (onStoreChange: () => void) => {
	window.addEventListener('storage', onStoreChange)
	return () => {
		window.removeEventListener('storage', onStoreChange)
	}
}
const parseStoredValue = <T>(
	raw: string | null,
	fallback: T,
	isValid: (value: unknown) => value is T,
): T => {
	if (raw === null) return fallback

	try {
		const data: unknown = JSON.parse(raw)
		return isValid(data) ? data : fallback
	} catch {
		return fallback
	}
}
export const writeStoredValue = <T>(
	key: string,
	initialValue: T,
	isValid: (value: unknown) => value is T,
	action: SetStateAction<T>,
): void => {
	const current = parseStoredValue(localStorage.getItem(key), initialValue, isValid)
	const next = action instanceof Function ? action(current) : action
	localStorage.setItem(key, JSON.stringify(next))
	window.dispatchEvent(new StorageEvent('storage', { key }))
}
export default function useLocalStorage<T>(
	key: string,
	initialValue: T,
	isValid: (value: unknown) => value is T,
): [T, (action: SetStateAction<T>) => void] {
	const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key))
	const value = parseStoredValue(raw, initialValue, isValid)

	const setValue = (action: SetStateAction<T>) => {
		writeStoredValue(key, initialValue, isValid, action)
	}
	return [value, setValue]
}
