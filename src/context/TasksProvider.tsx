import type { ReactNode } from 'react'
import { mockTasks } from '../data'
import { useLocalStorage, writeStoredValue } from '../hooks'
import { tasksReducer, type TaskAction } from '../reducers/tasksReducer'
import { isTaskList } from '../utils'
import { TasksContext, TasksDispatchContext } from './TasksContext'

const TASKS_STORAGE_KEY = 'taskflow:tasks'
const dispatchTasks = (action: TaskAction): void => {
	writeStoredValue(TASKS_STORAGE_KEY, mockTasks, isTaskList, (current) => {
		return tasksReducer(current, action)
	})
}

interface TasksProviderProps {
	children: ReactNode
}

export default function TasksProvider({ children }: TasksProviderProps) {
	const [tasks] = useLocalStorage(TASKS_STORAGE_KEY, mockTasks, isTaskList)

	return (
		<TasksContext value={tasks}>
			<TasksDispatchContext value={dispatchTasks}>{children}</TasksDispatchContext>
		</TasksContext>
	)
}
