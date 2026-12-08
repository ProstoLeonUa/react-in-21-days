import { useRef, useState } from 'react'
import {
	EditTaskForm,
	Header,
	TaskFilters,
	TaskForm,
	TaskList,
	TaskStats,
	TaskTemplates,
} from './components'
import { Button, Modal } from './components/ui'
import { getNextId, isTaskList } from './utils'
import type { NewTask, TaskFilter, Task, TaskFormHandle, TaskListHandle } from './types/task'
import { demoTasks, mockTasks } from './data'
import './App.css'
import { flushSync } from 'react-dom'
import { tasksReducer, type TaskAction } from './reducers/tasksReducer'
import { useHotKey, useLocalStorage } from './hooks/'

const TASKS_STORAGE_KEY = 'taskflow:tasks'
export default function App() {
	const [tasks, setTasks] = useLocalStorage(TASKS_STORAGE_KEY, mockTasks, isTaskList)
	const [filter, setFilter] = useState<TaskFilter>('all')
	const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
	const [isCreateOpen, setIsCreateOpen] = useState(false)
	const taskFormRef = useRef<TaskFormHandle>(null)
	const taskListRef = useRef<TaskListHandle>(null)

	const dispatch = (action: TaskAction) => {
		setTasks((current) => tasksReducer(current, action))
	}
	const editingTask = tasks.find((task) => task.id === editingTaskId) ?? null
	const visibleTasks = tasks.filter((task) => {
		switch (filter) {
			case 'active':
				return !task.done
			case 'done':
				return task.done
			default:
				return true
		}
	})
	const editingIndex = visibleTasks.findIndex((item) => item.id === editingTaskId)

	const prevTask: Task | null = editingIndex > 0 ? visibleTasks[editingIndex - 1] : null
	const nextTask: Task | null =
		editingIndex > -1 && editingIndex < visibleTasks.length - 1
			? visibleTasks[editingIndex + 1]
			: null
	const addTask = (newTask: NewTask) => {
		dispatch({ type: 'added', task: newTask })
	}
	const handleToggle = (id: number) => {
		dispatch({ type: 'toggled', id })
	}

	const handleDelete = (id: number) => {
		dispatch({ type: 'deleted', id })
	}

	const handleAddDemo = () => {
		demoTasks.forEach((task) => {
			addTask(task)
		})
	}

	const handleCloseEdit = () => {
		setEditingTaskId(null)
	}
	const handleSaveTask = (id: number, changes: NewTask) => {
		dispatch({ type: 'edited', id, changes })
		handleCloseEdit()
	}

	const handleCreate = (newTask: NewTask) => {
		const newId = getNextId(tasks)
		// eslint-disable-next-line react-dom/no-flush-sync -- нова задача має бути в DOM до прокрутки
		flushSync(() => {
			addTask(newTask)
			setIsCreateOpen(false)
		})
		taskListRef.current?.scrollToTask(newId)
	}
	const handleReset = () => {
		dispatch({ type: 'reset' })
	}
	const openCreate = () => {
		// eslint-disable-next-line react-dom/no-flush-sync -- форма має бути в DOM до focusTitle()
		flushSync(() => {
			setIsCreateOpen(true)
		})
		taskFormRef.current?.focusTitle()
	}
	useHotKey('KeyN', (e) => {
		if (editingTask !== null) return
		e.preventDefault()
		openCreate()
	})

	return (
		<main className="container">
			<Header title="TaskFlow" subtitle="Менеджер проєктів і задач" />
			<TaskStats tasks={tasks} />
			<div className="app-toolbar">
				<TaskFilters value={filter} onChange={setFilter} />
				<Button onClick={handleReset}>Скинути до початкових</Button>
				<Button onClick={handleAddDemo}>Додати 3 демо-задачі</Button>
				<Button onClick={openCreate} variant="primary">
					+ Нова задача (N)
				</Button>
			</div>
			<TaskList
				ref={taskListRef}
				tasks={visibleTasks}
				onToggle={handleToggle}
				onDelete={handleDelete}
				onEdit={setEditingTaskId}
			/>
			<TaskTemplates onAdd={addTask} />
			{isCreateOpen ? (
				<Modal
					onClose={() => {
						setIsCreateOpen(false)
					}}
					title="Нова задача"
				>
					<TaskForm onAdd={handleCreate} ref={taskFormRef} />
				</Modal>
			) : null}

			{editingTask !== null ? (
				<Modal
					title={`Редагування задачі #${String(editingTask.id)}`}
					onClose={handleCloseEdit}
					footer={
						<>
							<Button
								size="sm"
								disabled={prevTask === null}
								onClick={() => {
									if (prevTask) setEditingTaskId(prevTask.id)
								}}
							>
								← Попередня
							</Button>
							<Button
								size="sm"
								onClick={() => {
									handleToggle(editingTask.id)
								}}
							>
								{editingTask.done ? 'Повернути в роботу' : 'Позначити виконаною'}
							</Button>
							<Button
								size="sm"
								disabled={nextTask === null}
								onClick={() => {
									if (nextTask) setEditingTaskId(nextTask.id)
								}}
							>
								Наступна →
							</Button>
						</>
					}
				>
					<EditTaskForm
						key={editingTask.id}
						task={editingTask}
						onSave={handleSaveTask}
						onCancel={handleCloseEdit}
					/>
				</Modal>
			) : null}
		</main>
	)
}
