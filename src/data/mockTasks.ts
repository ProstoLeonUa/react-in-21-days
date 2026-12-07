import type { Task } from '../types/task'

const mockTasks: Task[] = [
	{ id: 1, title: 'Налаштувати проєкт', done: true, priority: 'high', assignee: 'Леонід' },
	{ id: 2, title: 'Створити тип Task', done: true, priority: 'medium', assignee: 'Леонід' },
	{
		id: 3,
		title: 'Зробити компонент TaskCard',
		done: false,
		priority: 'high',
		assignee: 'Леонід',
	},
	{ id: 4, title: 'Прочитати про props', done: false, priority: 'low' },
	{ id: 5, title: 'Додати компонент Card', done: false, priority: 'medium' },
]

export default mockTasks
