import { type ChangeEvent, type SubmitEvent, useId, useState } from 'react'
import { Button, Input } from './ui'
import { isPriority } from '../utils'
import type { Priority, NewTask, Task } from '../types/task'
import './EditTaskForm.css'

interface EditTaskFormProps {
	task: Task
	onSave: (id: number, changes: NewTask) => void
	onCancel: () => void
}

export default function EditTaskForm({ task, onSave, onCancel }: EditTaskFormProps) {
	const [title, setTitle] = useState(task.title)
	const [priority, setPriority] = useState<Priority>(task.priority)
	const isTitleEmpty = !title.trim()
	const priorityId = useId()

	const save = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		if (isTitleEmpty) return
		const information = { title: title.trim(), priority }
		const id = task.id
		onSave(id, information)
	}
	const changePriority = (e: ChangeEvent<HTMLSelectElement>) => {
		if (isPriority(e.target.value)) {
			setPriority(e.target.value)
		}
	}
	return (
		<form className="edit-task-form" onSubmit={save}>
			<p className="edit-task-form__status">
				Статус:{' '}
				{/* другий клас: edit-task-form__status-value--done, тільки якщо задача виконана */}
				<span
					className={`edit-task-form__status-value${task.done ? ' edit-task-form__status-value--done' : ''}`}
				>
					{task.done ? 'виконано' : 'в роботі'}
				</span>
			</p>
			<Input value={title} onChange={setTitle} label="Назва" />

			<div className="field">
				<label className="field__label" htmlFor={priorityId}>
					Пріоритет
				</label>
				{/* value: priority; onChange: записати в priority, якщо isPriority повернув true */}
				<select
					id={priorityId}
					className="input"
					onChange={changePriority}
					value={priority}
				>
					<option value="low">Низький</option>
					<option value="medium">Середній</option>
					<option value="high">Високий</option>
				</select>
			</div>

			<div className="edit-task-form__actions">
				{/* onClick: onCancel */}
				<Button onClick={onCancel}>Скасувати</Button>
				{/* disabled: isTitleEmpty */}
				<Button type="submit" variant="primary" disabled={isTitleEmpty}>
					Зберегти
				</Button>
			</div>
		</form>
	)
}
