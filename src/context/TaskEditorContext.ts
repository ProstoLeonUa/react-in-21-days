import { createContext, use } from 'react'

export type OpenTaskEditor = (id: number) => void

export const TaskEditorContext = createContext<OpenTaskEditor | null>(null)
export const useOpenTaskEditor = (): OpenTaskEditor => {
	const value = use(TaskEditorContext)

	if (value === null)
		throw new Error('useOpenTaskEditor має викликатися всередині <TaskEditorContext>')
	return value
}
