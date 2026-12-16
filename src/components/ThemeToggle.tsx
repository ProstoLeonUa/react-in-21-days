import { useTheme } from '../context'
import { Button } from './ui'

export default function ThemeToggle() {
	const { theme, toggleTheme } = useTheme()
	const isDark = theme === 'dark'

	return (
		<Button
			size="sm"
			onClick={toggleTheme}
			variant={isDark ? 'primary' : 'default'}
			pressed={isDark}
		>
			<span aria-hidden="true">🌙</span>
			Темна тема
		</Button>
	)
}
