import TaskCard from './TaskCard'
import type { Task, TaskListHandle } from '../types/task'
import './TaskList.css'
import { useImperativeHandle, useRef, type Ref } from 'react'

interface TaskListProps {
	tasks: Task[]
	onToggle: (id: number) => void
	onDelete: (id: number) => void
	onEdit: (id: number) => void
	ref?: Ref<TaskListHandle>
}

export default function TaskList({ tasks, onToggle, onDelete, onEdit, ref }: TaskListProps) {
	const itemsRef = useRef(new Map<number, HTMLElement>())
	useImperativeHandle(ref, () => {
		return {
			scrollToTask(id: number) {
				const elem = itemsRef.current.get(id)
				elem?.scrollIntoView({ behavior: 'smooth', block: 'center' })
			},
		}
	}, [])

	const handleRef = (node: HTMLElement | null, id: number) => {
		if (node !== null) {
			itemsRef.current.set(id, node)
		}
		return () => {
			itemsRef.current.delete(id)
		}
	}
	if (tasks.length === 0) {
		return <p className="task-list__empty">Задач немає</p>
	}
	return (
		<ul className="task-list">
			{tasks.map((task) => (
				<li
					key={task.id}
					ref={(node) => handleRef(node, task.id)}
				>
					<TaskCard onEdit={onEdit} task={task} onToggle={onToggle} onDelete={onDelete} />
				</li>
			))}
		</ul>
	)
}
