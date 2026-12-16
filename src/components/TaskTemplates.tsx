import { useState } from 'react'
import { Button } from './ui'
import type { FetchState, NewTask, TemplateCategory } from '../types/task'
import './TaskTemplates.css'
import { useFetch } from '../hooks/'
import { fetchTemplates } from '../api/templates'
import { useTasksDispatch } from '../context'

interface RenderStatusTemplateProps {
	state: FetchState<NewTask[]>
}

interface TemplateCategoryOption {
	value: TemplateCategory
	label: string
}
const TEMPLATE_CATEGORY_OPTIONS: TemplateCategoryOption[] = [
	{
		value: 'frontend',
		label: 'Фронтенд',
	},
	{
		value: 'backend',
		label: 'Бекенд',
	},
	{
		value: 'design',
		label: 'Дизайн',
	},
	{
		value: 'broken',
		label: 'Зламана',
	},
]

function RenderStatusTemplate({ state }: RenderStatusTemplateProps) {
	const dispatch = useTasksDispatch()
	if (state.status === 'loading')
		return <p className="task-templates__message">Завантаження шаблонів…</p>
	if (state.status === 'error')
		return (
			<p className="task-templates__message task-templates__message--error" role="alert">
				Не вдалося завантажити шаблони: {state.message}
			</p>
		)

	return (
		<ul className="task-templates__list">
			{state.data.map(({ title, priority }) => {
				return (
					<li key={title} className="task-templates__item">
						<span className="task-templates__item-title">{title}</span>
						<span className="badge">{priority}</span>
						<Button
							onClick={() => {
								dispatch({ type: 'added', task: { title, priority } })
							}}
							size="sm"
							ariaLabel={`Додати шаблон: ${title}`}
						>
							Додати
						</Button>
					</li>
				)
			})}
		</ul>
	)
}

export default function TaskTemplates() {
	const [category, setCategory] = useState<TemplateCategory>('frontend')
	const state = useFetch(category, (signal) => fetchTemplates(category, signal))

	return (
		<section className="task-templates" aria-labelledby="task-templates-title">
			<h2 id="task-templates-title" className="task-templates__title">
				Шаблони задач
			</h2>
			<div
				className="task-templates__categories"
				role="group"
				aria-label="Категорія шаблонів"
			>
				{TEMPLATE_CATEGORY_OPTIONS.map(({ label, value }) => {
					const isChoseCategory = value === category
					return (
						<Button
							variant={isChoseCategory ? 'primary' : 'default'}
							pressed={isChoseCategory}
							key={value}
							onClick={() => {
								setCategory(value)
							}}
						>
							{label}
						</Button>
					)
				})}
			</div>
			<RenderStatusTemplate state={state} />
		</section>
	)
}
