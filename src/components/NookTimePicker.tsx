import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface NookTimePickerProps {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

function parseTime(value: string): { hour: number; minute: number } {
	const parts = value.split(':').map(Number);
	const h = parts[0];
	const m = parts[1];
	if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) {
		return { hour: 9, minute: 0 };
	}
	return { hour: h, minute: m };
}

function snapMinute(minute: number): number {
	return Math.min(55, Math.round(minute / 5) * 5);
}

function formatTime(hour: number, minute: number): string {
	return `${pad2(hour)}:${pad2(minute)}`;
}

const POPUP_HEIGHT = 132;
const TIME_ITEM_HEIGHT = 24;

export function NookTimePicker({
	value,
	onChange,
	placeholder = '—',
	className,
}: NookTimePickerProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const popupRef = useRef<HTMLDivElement>(null);
	const hourColRef = useRef<HTMLDivElement>(null);
	const minuteColRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [popupRect, setPopupRect] = useState({ top: 0, left: 0, width: 0 });
	const parsed = parseTime(value);
	const [hour, setHour] = useState(parsed.hour);
	const [minute, setMinute] = useState(snapMinute(parsed.minute));

	const displayLabel = value ? value : placeholder;

	const scrollColumnToValue = useCallback(
		(column: HTMLDivElement | null, index: number) => {
			if (!column || index < 0) return;
			column.scrollTop = index * TIME_ITEM_HEIGHT;
		},
		[],
	);

	const readColumnIndex = useCallback((column: HTMLDivElement) => {
		return Math.max(0, Math.round(column.scrollTop / TIME_ITEM_HEIGHT));
	}, []);

	const updatePopupPosition = useCallback(() => {
		const trigger = triggerRef.current;
		if (!trigger) return;

		const rect = trigger.getBoundingClientRect();
		const spaceBelow = window.innerHeight - rect.bottom - 8;
		const spaceAbove = rect.top - 8;
		const openUp = spaceBelow < POPUP_HEIGHT && spaceAbove > spaceBelow;

		setPopupRect({
			top: openUp ? rect.top - POPUP_HEIGHT - 4 : rect.bottom + 4,
			left: rect.left,
			width: Math.max(rect.width, 120),
		});
	}, []);

	useLayoutEffect(() => {
		if (!open) return;
		updatePopupPosition();
	}, [open, updatePopupPosition]);

	useLayoutEffect(() => {
		if (!open) return;
		scrollColumnToValue(hourColRef.current, hour);
		const minuteIndex = MINUTES.indexOf(minute);
		scrollColumnToValue(minuteColRef.current, minuteIndex >= 0 ? minuteIndex : 0);
	}, [open, hour, minute, scrollColumnToValue]);

	useEffect(() => {
		if (open) {
			const next = parseTime(value);
			setHour(next.hour);
			setMinute(snapMinute(next.minute));
		}
	}, [open, value]);

	useEffect(() => {
		if (!open) return;

		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as Node;
			if (!rootRef.current?.contains(target) && !popupRef.current?.contains(target)) {
				const next = formatTime(hour, minute);
				if (next !== value) onChange(next);
				setOpen(false);
			}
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
	}, [open, updatePopupPosition, hour, minute, value, onChange]);

	const applyTime = (h: number, m: number) => {
		onChange(formatTime(h, m));
		setOpen(false);
	};

	const handleHourScroll = () => {
		const column = hourColRef.current;
		if (!column) return;
		const nextHour = HOURS[readColumnIndex(column)] ?? hour;
		if (nextHour !== hour) setHour(nextHour);
	};

	const handleMinuteScroll = () => {
		const column = minuteColRef.current;
		if (!column) return;
		const nextMinute = MINUTES[readColumnIndex(column)] ?? minute;
		if (nextMinute !== minute) setMinute(nextMinute);
	};

	return (
		<div
			ref={rootRef}
			className={['htt-nook-time-picker', className].filter(Boolean).join(' ')}
		>
			<button
				ref={triggerRef}
				type="button"
				className={`htt-nook-time-trigger${open ? ' is-open' : ''}`}
				onClick={() => setOpen((v) => !v)}
				aria-expanded={open}
				aria-haspopup="dialog"
			>
				<span className="htt-nook-time-label">{displayLabel}</span>
				<span className="htt-nook-time-chevron" aria-hidden>
					▾
				</span>
			</button>

			{open &&
				createPortal(
					<div
						ref={popupRef}
						className="htt-nook-time-popup"
						role="dialog"
						aria-label="选择时间"
						style={{
							position: 'fixed',
							top: popupRect.top,
							left: popupRect.left,
							width: popupRect.width,
							zIndex: 10050,
						}}
					>
						<div className="htt-nook-time-columns">
							<div
								ref={hourColRef}
								className="htt-nook-time-column"
								role="listbox"
								aria-label="小时"
								onScroll={handleHourScroll}
							>
								{HOURS.map((h) => (
									<button
										key={h}
										type="button"
										role="option"
										aria-selected={h === hour}
										className={`htt-nook-time-item${h === hour ? ' is-selected' : ''}`}
										onClick={() => setHour(h)}
									>
										{pad2(h)}
									</button>
								))}
							</div>
							<div
								ref={minuteColRef}
								className="htt-nook-time-column"
								role="listbox"
								aria-label="分钟"
								onScroll={handleMinuteScroll}
							>
								{MINUTES.map((m) => (
									<button
										key={m}
										type="button"
										role="option"
										aria-selected={m === minute}
										className={`htt-nook-time-item${m === minute ? ' is-selected' : ''}`}
										onClick={() => {
											setMinute(m);
											applyTime(hour, m);
										}}
									>
										{pad2(m)}
									</button>
								))}
							</div>
						</div>
					</div>,
					document.body,
				)}
		</div>
	);
}
