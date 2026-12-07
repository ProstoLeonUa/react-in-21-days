import { useId, type Ref } from 'react'

interface InputProps {
	label: string
	value: string
	onChange: (value: string) => void
	hideLabel?: boolean
	placeholder?: string
	className?: string
	ref?: Ref<HTMLInputElement>
}

export default function Input({
	label,
	value,
	onChange,
	hideLabel = false,
	placeholder,
	className,
	ref,
}: InputProps) {
	const id = useId()
	return (
		<div className={className ? `field ${className}` : 'field'}>
			<label htmlFor={id} className={hideLabel ? 'visually-hidden' : 'field__label'}>
				{label}
			</label>
			<input
				id={id}
				ref={ref}
				type="text"
				className="input"
				value={value}
				placeholder={placeholder}
				onChange={(e) => {
					onChange(e.target.value)
				}}
			/>
		</div>
	)
}
