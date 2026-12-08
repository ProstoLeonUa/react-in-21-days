import type { NewTask, Priority, Task } from '../types/task'

export const getNextId = (tasks: Task[]): number => {
	return Math.max(0, ...tasks.map((t) => t.id)) + 1
}
export const isPriority = (value: string): value is Priority => {
	return ['low', 'medium', 'high'].includes(value)
}
export const isNewTask = (value: unknown): value is NewTask => {
	return (
		typeof value === 'object' &&
		value !== null &&
		'title' in value &&
		typeof value.title === 'string' &&
		'priority' in value &&
		typeof value.priority === 'string' &&
		isPriority(value.priority)
	)
}
export const isTask = (value: unknown): value is Task => {
	return (
		isNewTask(value) &&
		'id' in value &&
		typeof value.id === 'number' &&
		'done' in value &&
		typeof value.done === 'boolean' &&
		(!('assignee' in value) || typeof value.assignee === 'string')
	)
}
export const isTaskList = (value: unknown): value is Task[] => {
	return Array.isArray(value) && value.every(isTask)
}
