import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import type { TaskRecord, TaskCategoryColorSettings } from '../types';
import {
	formatMinutesToTime,
	formatTimedTaskRangeLabel,
	findAlldayColumnAt,
	getTaskTimeRangeMinutes,
	snapMinutes,
} from '../utils/taskDates';
import { getTaskCategoryChipColors } from '../utils/taskCategoryColors';
import { TaskWeekStatusBadge } from './TaskWeekStatusBadge';
import {
	DRAG_THRESHOLD_PX,
	beginMonthTimedDrag,
	endMonthTimedDrag,
	updateMonthTimedDrag,
	cacheScopedAlldayColumnRects,
	removeDragPreviews,
	type MonthTimedDragSession,
} from './alldayDragHelpers';

const MONTH_TIMED_PX_PER_HOUR = 48;

interface MonthTimedTaskBarProps {
	task: TaskRecord;
	categoryColors: TaskCategoryColorSettings;
	touchFriendly?: boolean;
	onOpen: () => void;
	onSave: (task: TaskRecord) => Promise<void>;
	onStatusChange: (status: TaskRecord['status']) => void;
}

function handleBarActivate(event: ReactMouseEvent, onOpen: () => void) {
	if ((event.target as HTMLElement).closest('.htt-task-week-status-badge')) return;
	if ((event.target as HTMLElement).closest('.htt-task-week-allday-bar-move')) return;
	event.preventDefault();
	event.stopPropagation();
	onOpen();
}

export function MonthTimedTaskBar({
	task,
	categoryColors,
	touchFriendly = false,
	onOpen,
	onSave,
	onStatusChange,
}: MonthTimedTaskBarProps) {
	const barRef = useRef<HTMLDivElement>(null);
	const dragged = useRef(false);
	const rafRef = useRef<number | null>(null);
	const pendingEventRef = useRef<MouseEvent | null>(null);
	const columnsRef = useRef(
		[] as ReturnType<typeof cacheScopedAlldayColumnRects>,
	);
	const dragListenersRef = useRef<{
		onMouseMove: (event: MouseEvent) => void;
		onMouseUp: (event: MouseEvent) => void;
	} | null>(null);
	const dragRef = useRef<{
		startX: number;
		startY: number;
		activated: boolean;
		initialStart: number;
		initialEnd: number;
		session: MonthTimedDragSession | null;
	} | null>(null);
	const draftRef = useRef<{ start: number; end: number } | null>(null);

	const { start: taskStart, end: taskEnd } = getTaskTimeRangeMinutes(task);
	const chipColors = getTaskCategoryChipColors(categoryColors, task.category);

	useEffect(() => () => removeDragPreviews(), []);

	const endDrag = (event: MouseEvent) => {
		if (rafRef.current !== null) {
			window.cancelAnimationFrame(rafRef.current);
			rafRef.current = null;
		}

		const listeners = dragListenersRef.current;
		if (listeners) {
			window.removeEventListener('mousemove', listeners.onMouseMove);
			window.removeEventListener('mouseup', listeners.onMouseUp);
			dragListenersRef.current = null;
		}

		const drag = dragRef.current;
		const draft = draftRef.current;
		const moved = dragged.current;

		if (drag?.session) {
			endMonthTimedDrag(drag.session);
		}

		dragRef.current = null;
		document.body.classList.remove('htt-task-month-dragging-timed');

		if (drag && moved && draft) {
			const targetCol = findAlldayColumnAt(
				columnsRef.current,
				event.clientX,
				event.clientY,
			);
			if (targetCol) {
				void onSave({
					...task,
					start: targetCol.dateKey,
					end: targetCol.dateKey,
					startTime: formatMinutesToTime(draft.start),
					endTime: formatMinutesToTime(draft.end),
				});
			}
		}

		draftRef.current = null;
		pendingEventRef.current = null;
		dragged.current = false;
	};

	const beginMoveDrag = (event: ReactMouseEvent) => {
		if (touchFriendly) return;
		event.stopPropagation();

		const el = barRef.current;
		if (!el) return;

		columnsRef.current = cacheScopedAlldayColumnRects(el);
		dragged.current = false;
		dragRef.current = {
			startX: event.clientX,
			startY: event.clientY,
			activated: false,
			initialStart: taskStart,
			initialEnd: taskEnd,
			session: null,
		};
		draftRef.current = { start: taskStart, end: taskEnd };

		const processMove = (moveEvent: MouseEvent) => {
			const drag = dragRef.current;
			const bar = barRef.current;
			if (!drag || !bar) return;

			if (!drag.activated) {
				const dx = moveEvent.clientX - drag.startX;
				const dy = moveEvent.clientY - drag.startY;
				if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
				drag.activated = true;
				dragged.current = true;
				const session = beginMonthTimedDrag(
					bar,
					moveEvent.clientX,
					moveEvent.clientY,
				);
				if (!session) return;
				drag.session = session;
				document.body.classList.add('htt-task-month-dragging-timed');
			}

			if (drag.session) {
				updateMonthTimedDrag(
					drag.session,
					moveEvent.clientX,
					moveEvent.clientY,
				);
			}

			const deltaMinutes = snapMinutes(
				((moveEvent.clientY - drag.startY) / MONTH_TIMED_PX_PER_HOUR) * 60,
			);
			const duration = drag.initialEnd - drag.initialStart;
			let nextStart = snapMinutes(drag.initialStart + deltaMinutes);
			nextStart = Math.max(0, Math.min(nextStart, 24 * 60 - 1 - duration));
			draftRef.current = { start: nextStart, end: nextStart + duration };
		};

		const onMouseMove = (moveEvent: MouseEvent) => {
			pendingEventRef.current = moveEvent;
			if (rafRef.current !== null) return;
			rafRef.current = window.requestAnimationFrame(() => {
				rafRef.current = null;
				const pending = pendingEventRef.current;
				if (pending) processMove(pending);
			});
		};

		const onMouseUp = (upEvent: MouseEvent) => {
			endDrag(upEvent);
		};

		dragListenersRef.current = { onMouseMove, onMouseUp };
		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', onMouseUp);
	};

	return (
		<div
			ref={barRef}
			className="htt-task-week-allday-span htt-task-month-span starts-here ends-here is-single-day-timed"
			onDoubleClick={(event) => handleBarActivate(event, onOpen)}
			onClick={(event) => {
				if (!touchFriendly) return;
				handleBarActivate(event, onOpen);
			}}
		>
			<div
				aria-hidden
				className="htt-task-week-allday-bar-bg htt-task-calendar-chip starts-here ends-here is-single-day-timed"
				style={{
					backgroundColor: chipColors.background,
					color: chipColors.color,
				}}
			/>
			<div className="htt-task-week-allday-bar-content starts-here ends-here is-single-day-timed">
				<div
					className="htt-task-week-allday-bar-move"
					onMouseDown={beginMoveDrag}
				>
					<div className="htt-task-week-allday-bar-inner">
						<TaskWeekStatusBadge
							status={task.status}
							onChange={(status) => void onStatusChange(status)}
						/>
						<span className="htt-task-week-allday-bar-time">
							{formatTimedTaskRangeLabel(taskStart, taskEnd)}
						</span>
						<span
							role="button"
							tabIndex={0}
							className="htt-task-week-allday-bar-title"
							onClick={onOpen}
							onKeyDown={(keydownEvent) => {
								if (keydownEvent.key === 'Enter' || keydownEvent.key === ' ') {
									keydownEvent.preventDefault();
									onOpen();
								}
							}}
							title={task.title}
						>
							{task.title}
						</span>
					</div>
				</div>
			</div>
		</div>
	);
}
