import { useEffect, useEffectEvent } from 'react'

export default function useHotKey(code: string, onPress: (e: KeyboardEvent) => void): void {
	const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
		const isElement =
			e.target instanceof HTMLInputElement ||
			e.target instanceof HTMLTextAreaElement ||
			e.target instanceof HTMLSelectElement

		if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || isElement || e.code !== code) return
		onPress(e)
	})

	useEffect(() => {
		window.addEventListener('keydown', onKeyDown)
		return () => {
			window.removeEventListener('keydown', onKeyDown)
		}
	}, [])
}
