import { useEffect, useEffectEvent, useState } from 'react'
import type { FetchState } from '../types/task'

interface FetchResult<T> {
	key: string
	state: FetchState<T>
}
export default function useFetch<T>(
	key: string,
	fetcher: (signal: AbortSignal) => Promise<T>,
): FetchState<T> {
	const [result, setResult] = useState<FetchResult<T> | null>(null)
	const load = useEffectEvent(fetcher)

	useEffect(() => {
		const controller = new AbortController()
		load(controller.signal)
			.then((data) => {
				if (controller.signal.aborted) return
				setResult({ key, state: { status: 'success', data } })
			})
			.catch((err: unknown) => {
				if (controller.signal.aborted) return
				const message = err instanceof Error ? err.message : 'Невідома помилка'
				setResult({ key, state: { status: 'error', message } })
			})
		return () => {
			controller.abort()
		}
	}, [key])

	if (result?.key !== key) return { status: 'loading' }
	return result.state
}
