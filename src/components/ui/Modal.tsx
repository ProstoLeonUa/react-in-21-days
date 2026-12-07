import { type ReactNode, type MouseEvent, type KeyboardEvent, useId } from 'react'
import { createPortal } from 'react-dom'
import './Modal.css'

interface ModalProps {
	title: string
	children: ReactNode
	footer?: ReactNode
	onClose: () => void
}

function focusDialog(node: HTMLDivElement | null) {
	const previousFocused = document.activeElement
	node?.focus()
	return () => {
		if (previousFocused instanceof HTMLElement) {
			previousFocused.focus({ preventScroll: true })
		}
	}
}

export default function Modal({ title, children, footer, onClose }: ModalProps) {
	const titleId = useId()
	const close = (e: MouseEvent<HTMLDivElement>) => {
		if (e.target === e.currentTarget) onClose()
	}
	const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.key === 'Escape') onClose()
	}
	return createPortal(
		<div className="modal-backdrop" onClick={close}>
			<div
				ref={focusDialog}
				className="modal"
				role="dialog"
				aria-modal="true"
				tabIndex={-1}
				aria-labelledby={titleId}
				onKeyDown={handleKeyDown}
			>
				<div className="modal__header">
					<h2 id={titleId} className="modal__title">
						{title}
					</h2>
					<button
						onClick={onClose}
						type="button"
						className="modal__close"
						aria-label="Закрити"
					>
						×
					</button>
				</div>

				<div className="modal__body">{children}</div>
				{footer !== undefined ? <div className="modal__footer">{footer}</div> : null}
			</div>
		</div>,
		document.body,
	)
}
