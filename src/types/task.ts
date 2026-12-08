export interface Task {
	id: number
	title: string
	done: boolean
	priority: Priority
	assignee?: string
}
export interface FilterOption {
	value: TaskFilter
	label: string
}
export type Priority = 'low' | 'medium' | 'high'
export type TaskFilter = 'all' | 'active' | 'done'
export type NewTask = Pick<Task, 'title' | 'priority'>
export type TemplateCategory = 'frontend' | 'backend' | 'design' | 'broken'
export interface TaskFormHandle {
	focusTitle: () => void
}
export interface TaskListHandle {
	scrollToTask: (id: number) => void
}

export type FetchState<T> =
	{ status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; message: string }
