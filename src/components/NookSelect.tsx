import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface NookSelectOption<T extends string = string> {
	value: T;
	label: string;
}

interface NookSelectProps<T extends string> {
	value: T;
	options: NookSelectOption<T>[];
	onChange: (value: T) => void;
	className?: string;
	menuClassName?: string;
	menuMinWidth?: number;
}

export function NookSelect<T extends string>({
	value,
	options,
	onChange,
	className,
	menuClassName,
	menuMinWidth,
}: NookSelectProps<T>) {
	const rootRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [menuRect, setMenuRect] = useState({ top: 0, left: 0, width: 0 });

	const selected = options.find((o) => o.value === value);
	const selectedLabel = selected?.label ?? value;

	const updateMenuPosition = useCallback(() => {
		const trigger = triggerRef.current;
		if (!trigger) return;
		const rect = trigger.getBoundingClientRect();
		const itemLinePx = 32;
		const menuMaxH = Math.min(220, options.length * itemLinePx + 12);
		const spaceBelow = window.innerHeight - rect.bottom - 8;
		const spaceAbove = rect.top - 8;
		const openUp = spaceBelow < menuMaxH && spaceAbove > spaceBelow;
		const longestLabelChars = options.reduce(
			(max, option) => Math.max(max, option.label.length),
			0,
		);
		const labelFitWidth = longestLabelChars * 14 + 44;

		setMenuRect({
			top: openUp ? rect.top - menuMaxH - 4 : rect.bottom + 4,
			left: rect.left,
			width: Math.max(rect.width, menuMinWidth ?? 0, labelFitWidth),
		});
	}, [menuMinWidth, options]);

	useLayoutEffect(() => {
		if (!open) return;
		updateMenuPosition();
	}, [open, updateMenuPosition, selectedLabel]);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Node;
			if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
				setOpen(false);
			}
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setOpen(false);
		};
		const onReposition = () => updateMenuPosition();

		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		window.addEventListener('resize', onReposition);
		window.addEventListener('scroll', onReposition, true);

		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('resize', onReposition);
			window.removeEventListener('scroll', onReposition, true);
		};
	}, [open, updateMenuPosition]);

	const pick = (next: T) => {
		onChange(next);
		setOpen(false);
	};

	return (
		<div
			ref={rootRef}
			className={['htt-nook-select', className].filter(Boolean).join(' ')}
		>
			<button
				ref={triggerRef}
				type="button"
				className={`htt-nook-select-trigger${open ? ' is-open' : ''}`}
				onClick={() => setOpen((v) => !v)}
				aria-expanded={open}
				aria-haspopup="listbox"
			>
				<span className="htt-nook-select-label">{selectedLabel}</span>
				<span className="htt-nook-select-chevron" aria-hidden>
					▾
				</span>
			</button>

			{open &&
				createPortal(
					<div
						ref={menuRef}
						className={['htt-nook-select-menu', menuClassName]
							.filter(Boolean)
							.join(' ')}
						role="listbox"
						style={{
							position: 'fixed',
							top: menuRect.top,
							left: menuRect.left,
							width: menuRect.width,
							zIndex: 10050,
						}}
					>
						{options.map((option) => (
							<button
								key={option.value}
								type="button"
								role="option"
								aria-selected={option.value === value}
								className={`htt-nook-select-item${option.value === value ? ' is-selected' : ''}`}
								onClick={() => pick(option.value)}
							>
								{option.label}
							</button>
						))}
					</div>,
					document.body
				)}
		</div>
	);
}
