import type { Task } from '../types/task'
import type { TaskAction } from '../reducers/tasksReducer'
import { createContext, use, type Dispatch } from 'react'

export const TasksContext = createContext<Task[] | null>(null)
export const TasksDispatchContext = createContext<Dispatch<TaskAction> | null>(null)
export const useTasks = (): Task[] => {
	const value = use(TasksContext)

	if (value === null) throw new Error('useTasks має викликатися всередині <TasksProvider>')
	return value
}

export const useTasksDispatch = (): Dispatch<TaskAction> => {
	const value = use(TasksDispatchContext)

	if (value === null)
		throw new Error('useTasksDispatch має викликатися всередині <TasksProvider>')
	return value
}
