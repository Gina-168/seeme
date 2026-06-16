import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const DROPDOWN_WIDTH = 80;

interface HabitDropdownProps {
	options: string[];
	value: string | null;
	onChange: (value: string) => void;
	placeholder?: string;
}

export function HabitDropdown({
	options,
	value,
	onChange,
	placeholder = '选择习惯',
}: HabitDropdownProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [menuRect, setMenuRect] = useState({ top: 0, left: 0, width: 0 });

	const selectedLabel = value ?? placeholder;

	const updateMenuPosition = useCallback(() => {
		const trigger = triggerRef.current;
		if (!trigger) return;
		const rect = trigger.getBoundingClientRect();
		const menuMaxH = Math.min(220, options.length * 32 + 12);
		const spaceBelow = window.innerHeight - rect.bottom - 8;
		const spaceAbove = rect.top - 8;
		const openUp = spaceBelow < menuMaxH && spaceAbove > spaceBelow;

		setMenuRect({
			top: openUp ? rect.top - menuMaxH - 4 : rect.bottom + 4,
			left: rect.left,
			width: DROPDOWN_WIDTH,
		});
	}, [options.length]);

	useLayoutEffect(() => {
		if (!open) return;
		updateMenuPosition();
	}, [open, updateMenuPosition, selectedLabel]);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Node;
			if (
				!rootRef.current?.contains(target) &&
				!menuRef.current?.contains(target)
			) {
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

	const pick = (name: string) => {
		onChange(name);
		setOpen(false);
	};

	return (
		<div ref={rootRef} className="htt-habit-dropdown">
			<button
				ref={triggerRef}
				type="button"
				className={`htt-habit-dropdown-trigger${open ? ' is-open' : ''}${!value ? ' is-placeholder' : ''}`}
				onClick={() => setOpen((v) => !v)}
				aria-expanded={open}
				aria-haspopup="listbox"
			>
				<span className="htt-habit-dropdown-label">{selectedLabel}</span>
				<span className="htt-habit-dropdown-chevron" aria-hidden>
					▾
				</span>
			</button>

			{open &&
				createPortal(
					<div
						ref={menuRef}
						className="htt-habit-dropdown-menu"
						role="listbox"
						style={{
							position: 'fixed',
							top: menuRect.top,
							left: menuRect.left,
							width: menuRect.width,
							zIndex: 10000,
						}}
					>
						{options.map((name) => (
							<button
								key={name}
								type="button"
								role="option"
								aria-selected={name === value}
								className={`htt-habit-dropdown-item${name === value ? ' is-selected' : ''}`}
								onClick={() => pick(name)}
							>
								{name}
							</button>
						))}
					</div>,
					document.body
				)}
		</div>
	);
}
