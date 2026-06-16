import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { createPortal } from 'react-dom';
import { formatDateKey } from '../utils/date';
import { HabitPeriodPicker } from './HabitPeriodPicker';
import { MonthCalendarGrid } from './MonthCalendarGrid';

interface NookCalendarPickerProps {
	value: string;
	onChange: (value: string) => void;
	className?: string;
	/** 进入编辑态时自动展开（表格内联编辑） */
	autoOpen?: boolean;
}

function parseIsoDate(value: string): Date {
	const [year, month, day] = value.split('-').map(Number);
	if (!year || !month || !day) return new Date();
	return new Date(year, month - 1, day);
}

function formatDisplayDate(value: string): string {
	const date = parseIsoDate(value);
	return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function NookCalendarPicker({
	value,
	onChange,
	className,
	autoOpen = false,
}: NookCalendarPickerProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const popupRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [viewMonth, setViewMonth] = useState(() => {
		const date = parseIsoDate(value);
		return new Date(date.getFullYear(), date.getMonth(), 1);
	});
	const [popupRect, setPopupRect] = useState({ top: 0, left: 0 });

	const todayKey = formatDateKey(new Date());

	const updatePopupPosition = useCallback(() => {
		const trigger = triggerRef.current;
		const popup = popupRef.current;
		if (!trigger) return;

		const rect = trigger.getBoundingClientRect();
		const popupWidth = popup?.offsetWidth ?? 252;
		const popupHeight = popup?.offsetHeight ?? 220;
		const spaceBelow = window.innerHeight - rect.bottom - 8;
		const spaceAbove = rect.top - 8;
		const openUp = spaceBelow < popupHeight && spaceAbove > spaceBelow;

		let left = rect.left;
		const maxLeft = window.innerWidth - popupWidth - 8;
		left = Math.max(8, Math.min(left, maxLeft));

		setPopupRect({
			top: openUp ? rect.top - popupHeight - 4 : rect.bottom + 4,
			left,
		});
	}, []);

	useLayoutEffect(() => {
		if (!open) return;
		updatePopupPosition();
		requestAnimationFrame(() => updatePopupPosition());
	}, [open, updatePopupPosition, viewMonth, value]);

	useEffect(() => {
		if (autoOpen) setOpen(true);
	}, [autoOpen]);

	useEffect(() => {
		if (open) {
			const date = parseIsoDate(value);
			setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1));
		}
	}, [open, value]);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Node;
			if (rootRef.current?.contains(target) || popupRef.current?.contains(target)) {
				return;
			}
			setOpen(false);
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') setOpen(false);
		};
		const onReposition = () => updatePopupPosition();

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
	}, [open, updatePopupPosition]);

	const pickDate = (dateKey: string) => {
		onChange(dateKey);
		setOpen(false);
	};

	return (
		<div
			ref={rootRef}
			className={['htt-nook-calendar-picker', className].filter(Boolean).join(' ')}
		>
			<button
				ref={triggerRef}
				type="button"
				className={`htt-nook-calendar-trigger${open ? ' is-open' : ''}`}
				onClick={() => setOpen((v) => !v)}
				aria-expanded={open}
				aria-haspopup="dialog"
			>
				<span className="htt-nook-calendar-label">{formatDisplayDate(value)}</span>
				<span className="htt-nook-calendar-chevron" aria-hidden>
					▾
				</span>
			</button>

			{open &&
				createPortal(
					<div
						ref={popupRef}
						className="htt-nook-calendar-popup"
						role="dialog"
						aria-label="选择日期"
						style={{
							position: 'fixed',
							top: popupRect.top,
							left: popupRect.left,
							zIndex: 10050,
						}}
					>
						<HabitPeriodPicker
							mode="year-month"
							year={viewMonth.getFullYear()}
							month={viewMonth.getMonth() + 1}
							onChange={(year, month) =>
								setViewMonth(new Date(year, month - 1, 1))
							}
						/>
						<MonthCalendarGrid
							month={viewMonth}
							selectedDate={value}
							todayKey={todayKey}
							onSelect={pickDate}
						/>
					</div>,
					document.body,
				)}
		</div>
	);
}
