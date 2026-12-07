import { mockTasks } from '../data'
import type { Task } from '../types/task'
import { isTask } from './task'

const TASKS_STORAGE_KEY = 'taskflow:tasks'
export const loadTasks = (): Task[] => {
	try {
		const raw = localStorage.getItem(TASKS_STORAGE_KEY)

		if (raw === null) return mockTasks
		const data: unknown = JSON.parse(raw)
		return Array.isArray(data) && data.every(isTask) ? data : mockTasks
	} catch {
		return mockTasks
	}
}
export const saveTasks = (tasks: Task[]): void => {
	localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks))
}
