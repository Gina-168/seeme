import { Button } from 'animal-island-ui';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type TaskExportFormat = 'excel' | 'csv' | 'clipboard';

const EXPORT_OPTIONS: { value: TaskExportFormat; label: string }[] = [
	{ value: 'excel', label: '导出 Excel' },
	{ value: 'csv', label: '导出 CSV' },
	{ value: 'clipboard', label: '复制到剪贴板' },
];

interface TaskExportDropdownProps {
	onSelect: (format: TaskExportFormat) => void;
}

export function TaskExportDropdown({ onSelect }: TaskExportDropdownProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLDivElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [menuRect, setMenuRect] = useState({ top: 0, left: 0 });

	const updateMenuPosition = useCallback(() => {
		const trigger = triggerRef.current;
		if (!trigger) return;
		const rect = trigger.getBoundingClientRect();
		const menuMaxH = Math.min(220, EXPORT_OPTIONS.length * 32 + 12);
		const spaceBelow = window.innerHeight - rect.bottom - 8;
		const spaceAbove = rect.top - 8;
		const openUp = spaceBelow < menuMaxH && spaceAbove > spaceBelow;

		setMenuRect({
			top: openUp ? rect.top - menuMaxH - 4 : rect.bottom + 4,
			left: rect.left,
		});
	}, []);

	const syncMenuTypographyFromTrigger = useCallback(() => {
		const triggerButton = triggerRef.current?.querySelector('button');
		const menu = menuRef.current;
		if (!triggerButton || !menu) return;
		const style = getComputedStyle(triggerButton);
		menu.style.fontFamily = style.fontFamily;
		menu.style.fontSize = style.fontSize;
		menu.style.fontWeight = style.fontWeight;
		menu.style.lineHeight = style.lineHeight;
	}, []);

	useLayoutEffect(() => {
		if (!open) return;
		updateMenuPosition();
		syncMenuTypographyFromTrigger();
	}, [open, updateMenuPosition, syncMenuTypographyFromTrigger]);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (event: PointerEvent) => {
			const target = event.target as Node;
			if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
				return;
			}
			setOpen(false);
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setOpen(false);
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

	const pick = (format: TaskExportFormat) => {
		onSelect(format);
		setOpen(false);
	};

	return (
		<div ref={rootRef} className="htt-task-export-dropdown">
			<div ref={triggerRef} className="htt-task-export-dropdown-trigger-wrap">
				<Button
					size="small"
					type="primary"
					onClick={() => setOpen((value) => !value)}
				>
					导出任务
				</Button>
			</div>

			{open &&
				createPortal(
					<div
						ref={menuRef}
						className="htt-nook-select-menu htt-task-export-menu"
						role="listbox"
						style={{
							position: 'fixed',
							top: menuRect.top,
							left: menuRect.left,
							zIndex: 10050,
							width: 'auto',
							minWidth: 0,
						}}
					>
						{EXPORT_OPTIONS.map((option) => (
							<button
								key={option.value}
								type="button"
								role="option"
								className="htt-nook-select-item"
								onClick={() => pick(option.value)}
							>
								{option.label}
							</button>
						))}
					</div>,
					document.body,
				)}
		</div>
	);
}
