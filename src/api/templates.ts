import type { TemplateCategory, NewTask } from '../types/task'
import { isNewTask } from '../utils'

const TEMPLATE_DELAYS: Record<TemplateCategory, number> = {
	frontend: 1500,
	backend: 300,
	design: 800,
	broken: 500,
}

export const fetchTemplates = async (
	category: TemplateCategory,
	signal: AbortSignal,
): Promise<NewTask[]> => {
	await new Promise((resolve) => setTimeout(resolve, TEMPLATE_DELAYS[category]))
	const response = await fetch(`${import.meta.env.BASE_URL}templates/${category}.json`, { signal })
	if (!response.ok) throw new Error(`HTTP ${String(response.status)}`)
	const data: unknown = await response.json()
	if (Array.isArray(data) && data.every(isNewTask)) return data
	throw new Error('Некоректний формат даних')
}
