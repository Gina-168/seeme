import type { ReactNode } from 'react';

interface ModalFormProps {
	children: ReactNode;
	className?: string;
}

export function ModalForm({ children, className }: ModalFormProps) {
	return (
		<div className={['htt-modal-form', className].filter(Boolean).join(' ')}>{children}</div>
	);
}

interface ModalFieldProps {
	label: string;
	children: ReactNode;
}

export function ModalField({ label, children }: ModalFieldProps) {
	return (
		<label className="htt-modal-field">
			<span className="htt-modal-field-label">{label}</span>
			<div className="htt-modal-field-control">{children}</div>
		</label>
	);
}
