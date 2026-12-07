import type { Task } from '../types/task'
import './TaskStats.css'
interface TaskStatsProps {
	tasks: Task[]
}

export default function TaskStats({ tasks }: TaskStatsProps) {
	const total = tasks.length
	const doneCount = tasks.filter((task) => task.done).length
	const percent = total !== 0 ? Math.round((doneCount / total) * 100) : 0
	return (
		<section className="task-stats" aria-label="Статистика задач">
			<div className="task-stats__item">
				<span className="task-stats__value">{total}</span>
				<span className="task-stats__label">Всього</span>
			</div>
			<div className="task-stats__item">
				<span className="task-stats__value">{doneCount}</span>
				<span className="task-stats__label">Виконано</span>
			</div>
			<div className="task-stats__item">
				<span className="task-stats__value">{percent}%</span>
				<span className="task-stats__label">Прогрес</span>
			</div>
			<progress
				value={doneCount}
				max={total === 0 ? 1 : total}
				className="task-stats__progress"
				aria-label="Прогрес виконання"
			/>
		</section>
	)
}
