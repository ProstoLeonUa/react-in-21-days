import { Button } from './ui'
import type { FilterOption, TaskFilter } from '../types/task'
import './TaskFilters.css'

interface TaskFilterProps {
	value: TaskFilter
	onChange: (value: TaskFilter) => void
}

const FILTER_OPTIONS: FilterOption[] = [
	{
		value: 'all',
		label: 'Всі',
	},
	{
		value: 'active',
		label: 'Активні',
	},
	{
		value: 'done',
		label: 'Виконані',
	},
]

export default function TaskFilters({ value, onChange }: TaskFilterProps) {
	return (
		<div className="task-filters" role="group" aria-label="Фільтр задач">
			{FILTER_OPTIONS.map((option) => {
				const isActive = option.value === value
				return (
					<Button
						key={option.value}
						onClick={() => {
							onChange(option.value)
						}}
						variant={isActive ? 'primary' : 'default'}
						pressed={isActive}
					>
						{option.label}
					</Button>
				)
			})}
		</div>
	)
}
