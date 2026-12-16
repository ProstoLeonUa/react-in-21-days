import { Button, Card } from './ui'
import type { Task } from '../types/task'
import './TaskCard.css'
import { useTasksDispatch, useOpenTaskEditor } from '../context'

interface TaskCardProps {
	task: Task
}

export default function TaskCard({ task }: TaskCardProps) {
	const dispatch = useTasksDispatch()
	const openTaskEditor = useOpenTaskEditor()
	const { title, done, priority, assignee, id } = task
	const titleClassName = ['task-card__title', done && 'task-done'].filter(Boolean).join(' ')
	return (
		<Card>
			<div className="task-card__header">
				<input
					checked={done}
					type="checkbox"
					className="task-card__checkbox"
					onChange={() => {
						dispatch({ type: 'toggled', id })
					}}
					aria-label={`Виконано: ${title}`}
				/>
				<h3 className={titleClassName}>
					{done && '✓ '}
					{title}
				</h3>
				<span className={`priority priority-${priority}`}>{priority}</span>
				<Button
					ariaLabel={`Редагувати задачу: ${title}`}
					size="sm"
					onClick={() => {
						openTaskEditor(id)
					}}
				>
					Редагувати
				</Button>
				<Button
					variant="danger"
					size="sm"
					onClick={() => {
						dispatch({ type: 'deleted', id })
					}}
					ariaLabel={`Видалити задачу: ${title}`}
				>
					Видалити
				</Button>
			</div>
			{assignee && <p className="task-card__assignee">Виконавець: {assignee}</p>}
		</Card>
	)
}
