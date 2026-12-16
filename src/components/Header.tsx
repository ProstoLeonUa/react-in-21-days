import { useOnlineStatus } from '../hooks/'
import './Header.css'
import ThemeToggle from './ThemeToggle'

interface HeaderProps {
	title: string
	subtitle?: string
}
export default function Header({ title, subtitle }: HeaderProps) {
	const isOnline = useOnlineStatus()
	return (
		<header className="app-header">
			<div className="app-header__text">
				<h1 className="app-header__title">{title}</h1>
				{subtitle && <p className="app-header__subtitle">{subtitle}</p>}
			</div>
			<div className="app-header__actions">
				<div className="app-header__status" role="status">
					{!isOnline ? <span className="app-header__offline">Офлайн</span> : null}
				</div>
				<ThemeToggle />
			</div>
		</header>
	)
}
