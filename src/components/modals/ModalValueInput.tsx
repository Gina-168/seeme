import { Input } from 'animal-island-ui';
import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react';

/**
 * animal-island Input = outer pill wrapper (border + shadow) + inner native <input>.
 * Inner field must stay flat — see habitModalStyles + layout effect below.
 */
interface ModalValueInputProps
	extends Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'placeholder' | 'disabled'> {
	value: string;
	onChange: (value: string) => void;
	className?: string;
}

function flattenInnerInput(input: HTMLInputElement | null): void {
	if (!input) return;
	input.style.setProperty('border', 'none', 'important');
	input.style.setProperty('background', 'transparent', 'important');
	input.style.setProperty('box-shadow', 'none', 'important');
	input.style.setProperty('outline', 'none', 'important');
	input.style.setProperty('-webkit-appearance', 'none', 'important');
	input.style.setProperty('appearance', 'none', 'important');
	input.style.setProperty('padding', '0', 'important');
	input.style.setProperty('margin', '0', 'important');
	input.style.setProperty('border-radius', '0', 'important');
}

export function ModalValueInput({
	value,
	onChange,
	type = 'text',
	placeholder,
	className,
	disabled,
}: ModalValueInputProps) {
	const hostRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		flattenInnerInput(hostRef.current?.querySelector('input') ?? null);
	}, [value, type, disabled]);

	return (
		<div
			ref={hostRef}
			className={['htt-modal-value-input-host', className].filter(Boolean).join(' ')}
		>
			<Input
				type={type}
				size="small"
				shadow
				className="htt-modal-value-input"
				placeholder={placeholder}
				value={value}
				disabled={disabled}
				onChange={(e) => onChange(e.target.value)}
			/>
		</div>
	);
}
