import {
	type ChangeEvent,
	type Ref,
	type SubmitEvent,
	useId,
	useImperativeHandle,
	useRef,
	useState,
} from 'react'
import { Button, Input } from './ui'
import { isPriority } from '../utils'
import type { NewTask, Priority, TaskFormHandle } from '../types/task'
import './TaskForm.css'

interface TaskFormProps {
	onAdd: (newTask: NewTask) => void
	ref?: Ref<TaskFormHandle>
}

export default function TaskForm({ onAdd, ref }: TaskFormProps) {
	const [title, setTitle] = useState('')
	const [priority, setPriority] = useState<Priority>('medium')
	const isTitleEmpty = !title.trim()

	const titleRef = useRef<HTMLInputElement>(null)
	const priorityId = useId()
	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()
		if (isTitleEmpty) return
		onAdd({ title: title.trim(), priority })
		setTitle('')
		setPriority('medium')
	}
	const changePriority = (e: ChangeEvent<HTMLSelectElement>) => {
		if (isPriority(e.target.value)) {
			setPriority(e.target.value)
		}
	}
	useImperativeHandle(ref, () => {
		return { focusTitle: () => titleRef.current?.focus() }
	}, [])

	return (
		<form className="task-form" onSubmit={handleSubmit}>
			<Input
				ref={titleRef}
				label="Назва задачі"
				hideLabel
				placeholder="Нова задача..."
				className="task-form__title"
				value={title}
				onChange={setTitle}
			/>
			<label className="visually-hidden" htmlFor={priorityId}>
				Пріоритет
			</label>
			<select
				id={priorityId}
				className="input task-form__priority"
				value={priority}
				onChange={changePriority}
			>
				<option value="low">Низький</option>
				<option value="medium">Середній</option>
				<option value="high">Високий</option>
			</select>
			<Button type="submit" disabled={isTitleEmpty} variant="primary">
				Додати
			</Button>
		</form>
	)
}
