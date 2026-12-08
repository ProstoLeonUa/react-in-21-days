import { useSyncExternalStore } from 'react'

const subscribe = (onStoreChange: () => void) => {
	window.addEventListener('online', onStoreChange)
	window.addEventListener('offline', onStoreChange)
	return () => {
		window.removeEventListener('online', onStoreChange)
		window.removeEventListener('offline', onStoreChange)
	}
}
const getSnapshot = () => {
	return navigator.onLine
}

export default function useOnlineStatus(): boolean {
	return useSyncExternalStore(subscribe, getSnapshot)
}
