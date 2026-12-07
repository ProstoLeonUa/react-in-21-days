import { Button, Card } from './ui'
import type { Task } from '../types/task'
import './TaskCard.css'

interface TaskCardProps {
	task: Task
	onToggle: (id: number) => void
	onDelete: (id: number) => void
	onEdit: (id: number) => void
}

export default function TaskCard({ task, onToggle, onDelete, onEdit }: TaskCardProps) {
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
						onToggle(id)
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
						onEdit(id)
					}}
				>
					Редагувати
				</Button>
				<Button
					variant="danger"
					size="sm"
					onClick={() => {
						onDelete(id)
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
