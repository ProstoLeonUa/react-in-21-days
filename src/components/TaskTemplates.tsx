import { useEffect, useState } from 'react'
import { Button } from './ui'
import { fetchTemplates } from '../api/templates'
import type { NewTask, TemplateCategory } from '../types/task'
import './TaskTemplates.css'

interface TaskTemplatesProps {
	onAdd: (task: NewTask) => void
}
interface RenderStatusTemplateProps {
	onAdd: (task: NewTask) => void
	state: TemplatesState
}

type TemplatesState =
	| { status: 'loading' }
	| { status: 'success'; templates: NewTask[] }
	| { status: 'error'; message: string }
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

function RenderStatusTemplate({ state, onAdd }: RenderStatusTemplateProps) {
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
			{state.templates.map(({ title, priority }) => {
				return (
					<li key={title} className="task-templates__item">
						<span className="task-templates__item-title">{title}</span>
						<span className="badge">{priority}</span>
						{/* ariaLabel: "Додати шаблон: " + title; onClick: onAdd з шаблоном */}
						<Button
							onClick={() => {
								onAdd({ title, priority })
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

export default function TaskTemplates({ onAdd }: TaskTemplatesProps) {
	const [category, setCategory] = useState<TemplateCategory>('frontend')
	const [state, setState] = useState<TemplatesState>({ status: 'loading' })

	const handleSelectCategory = (next: TemplateCategory) => {
		if (category === next) return
		setCategory(next)
		setState({ status: 'loading' })
	}
	useEffect(() => {
		const controller = new AbortController()
		fetchTemplates(category, controller.signal)
			.then((templates) => {
				if (controller.signal.aborted) return
				setState({ status: 'success', templates })
			})
			.catch((err: unknown) => {
				if (controller.signal.aborted) return
				const message = err instanceof Error ? err.message : 'Невідома помилка'
				setState({ status: 'error', message })
			})
		return () => {
			controller.abort()
		}
	}, [category])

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
								handleSelectCategory(value)
							}}
						>
							{label}
						</Button>
					)
				})}
			</div>
			<RenderStatusTemplate state={state} onAdd={onAdd} />
		</section>
	)
}
