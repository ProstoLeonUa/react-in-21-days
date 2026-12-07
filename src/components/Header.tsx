import './Header.css'

interface HeaderProps {
	title: string
	subtitle?: string
}
export default function Header({ title, subtitle }: HeaderProps) {
	return (
		<header className="app-header">
			<h1 className="app-header__title">{title}</h1>
			{subtitle && <p className="app-header__subtitle">{subtitle}</p>}
		</header>
	)
}
