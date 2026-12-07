import type { ReactNode } from 'react'

type ButtonVariant = 'default' | 'primary' | 'danger'
type ButtonSize = 'md' | 'sm'
interface ButtonProps {
	children: ReactNode
	variant?: ButtonVariant
	size?: ButtonSize
	type?: 'button' | 'submit'
	disabled?: boolean
	onClick?: () => void
	ariaLabel?: string
	pressed?: boolean
}
export default function Button({
	children,
	variant = 'default',
	size = 'md',
	type = 'button',
	disabled,
	onClick,
	ariaLabel,
	pressed,
}: ButtonProps) {
	const className = [
		'btn',
		size === 'sm' && 'btn--sm',
		variant === 'primary' && 'btn--primary',
		variant === 'danger' && 'btn--danger',
	]
		.filter(Boolean)
		.join(' ')

	return (
		<button
			type={type}
			disabled={disabled}
			onClick={onClick}
			aria-label={ariaLabel}
			aria-pressed={pressed}
			className={className}
		>
			{children}
		</button>
	)
}
