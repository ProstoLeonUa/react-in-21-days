import { mockTasks } from '../data'
import type { NewTask, Task } from '../types/task'
import { getNextId } from '../utils'

export type TaskAction =
	| { type: 'added'; task: NewTask }
	| { type: 'toggled'; id: number }
	| { type: 'edited'; id: number; changes: NewTask }
	| { type: 'deleted'; id: number }
	| { type: 'reset' }

export const tasksReducer = (tasks: Task[], action: TaskAction): Task[] => {
	switch (action.type) {
		case 'added':
			return [...tasks, { ...action.task, id: getNextId(tasks), done: false }]
		case 'toggled':
			return tasks.map((item) => {
				if (item.id === action.id) {
					return { ...item, done: !item.done }
				}
				return item
			})
		case 'edited':
			return tasks.map((item) => {
				if (item.id === action.id) {
					return { ...item, ...action.changes }
				}
				return item
			})
		case 'deleted':
			return tasks.filter((item) => item.id !== action.id)
		case 'reset':
			return mockTasks
		default: {
			const unknownAction: never = action
			throw new Error(`Невідома дія: ${JSON.stringify(unknownAction)}`)
		}
	}
}
