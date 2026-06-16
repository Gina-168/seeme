import { useLayoutEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import { taskCategoryChipClass } from '../modules/tasks/constants';
import type { TaskRecord, TaskStatus } from '../types';
import { TaskWeekStatusBadge } from './TaskWeekStatusBadge';
import {
	applySpanMoveTransform,
	beginTimedVerticalResize,
	clearTimedDragStyles,
	endTimedVerticalResize,
	removeDragPreviews,
	updateTimedVerticalResize,
	type TimedVerticalResizeState,
} from './alldayDragHelpers';
import {
	dayDeltaBetween,
	formatMinutesToTime,
	formatTimedTaskRangeLabel,
	getTaskEndDate,
	getTaskStartDate,
	getTaskTimeRangeMinutes,
	shiftDateKey,
	snapMinutes,
	type TimedTaskLayout,
} from '../utils/taskDates';

const MIN_DURATION_MINUTES = 15;
const DRAG_THRESHOLD_PX = 5;

type DragMode = 'move' | 'top' | 'bottom';

interface TimelineCellRect {
	dateKey: string;
	left: number;
	right: number;
	top: number;
	bottom: number;
}

interface WeekTimedTaskBlockProps {
	task: TaskRecord;
	layout: TimedTaskLayout;
	pxPerHour: number;
	dateKey: string;
	touchFriendly?: boolean;
	onOpen: () => void;
	onSave: (task: TaskRecord) => Promise<void>;
	onStatusChange: (status: TaskStatus) => Promise<void>;
}

function cacheTimelineCells(): TimelineCellRect[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[data-timeline-date]')).map(
		(el) => {
			const rect = el.getBoundingClientRect();
			return {
				dateKey: el.dataset.timelineDate!,
				left: rect.left,
				right: rect.right,
				top: rect.top,
				bottom: rect.bottom,
			};
		},
	);
}

function findTimelineCell(
	cells: TimelineCellRect[],
	clientX: number,
	clientY: number,
): TimelineCellRect | null {
	for (const cell of cells) {
		if (
			clientX >= cell.left &&
			clientX < cell.right &&
			clientY >= cell.top &&
			clientY < cell.bottom
		) {
			return cell;
		}
	}
	return null;
}

function applyDateShift(task: TaskRecord, fromKey: string, toKey: string): Partial<TaskRecord> {
	if (fromKey === toKey) return {};
	const delta = dayDeltaBetween(fromKey, toKey);
	const start = getTaskStartDate(task) ?? fromKey;
	const end = getTaskEndDate(task) ?? start;
	return {
		start: shiftDateKey(start, delta),
		end: shiftDateKey(end, delta),
	};
}

function minutesFromVerticalEdges(
	topPx: number,
	bottomPx: number,
	timelineTop: number,
	pxPerHour: number,
): { start: number; end: number } {
	const start = snapMinutes(((topPx - timelineTop) / pxPerHour) * 60);
	const end = snapMinutes(((bottomPx - timelineTop) / pxPerHour) * 60);
	return { start, end };
}

export function WeekTimedTaskBlock({
	task,
	layout,
	pxPerHour,
	dateKey,
	touchFriendly = false,
	onOpen,
	onSave,
	onStatusChange,
}: WeekTimedTaskBlockProps) {
	const blockRef = useRef<HTMLDivElement>(null);
	const dragged = useRef(false);
	const draftRangeRef = useRef<{ start: number; end: number } | null>(null);
	const timelineBoundsRef = useRef({ top: 0, bottom: 0 });
	const rafRef = useRef<number | null>(null);
	const pendingEventRef = useRef<MouseEvent | null>(null);
	const cellsRef = useRef<TimelineCellRect[]>([]);
	const resizeStateRef = useRef<TimedVerticalResizeState | null>(null);
	const dragListenersRef = useRef<{
		onMouseMove: (event: MouseEvent) => void;
		onMouseUp: (event: MouseEvent) => void;
	} | null>(null);
	const dragRef = useRef<{
		mode: DragMode;
		startX: number;
		startY: number;
		activated: boolean;
		initialStart: number;
		initialEnd: number;
		initialDateKey: string;
		task: TaskRecord;
	} | null>(null);
	const suppressClickRef = useRef(false);

	const { start: taskStart, end: taskEnd } = getTaskTimeRangeMinutes(task);
	const timeLabel = formatTimedTaskRangeLabel(taskStart, taskEnd);
	const categoryClass = taskCategoryChipClass(task.category);
	const widthPercent = 100 / layout.columnCount;
	const leftPercent = (layout.column / layout.columnCount) * 100;

	const syncLayoutPosition = (el: HTMLElement) => {
		el.style.top = `${layout.topPx}px`;
		el.style.height = `${layout.heightPx}px`;
		el.style.left = `${leftPercent}%`;
		el.style.width = `${widthPercent}%`;
		el.style.right = 'auto';
		clearTimedDragStyles(el);
	};

	const resolveTimelineBounds = (clientX: number, clientY: number) => {
		const cell =
			findTimelineCell(cellsRef.current, clientX, clientY) ??
			cellsRef.current.find((c) => c.dateKey === dateKey);
		if (cell) {
			timelineBoundsRef.current = { top: cell.top, bottom: cell.bottom };
		}
	};

	useLayoutEffect(() => {
		const el = blockRef.current;
		if (!el || dragRef.current?.activated) return;
		syncLayoutPosition(el);
	}, [layout.topPx, layout.heightPx, layout.column, layout.columnCount, task.startTime, task.endTime, dateKey]);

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
		const range = draftRangeRef.current;
		const moved = dragged.current;
		dragRef.current = null;

		document.body.classList.remove(
			'htt-task-week-dragging-move',
			'htt-task-week-dragging-resize',
		);

		endTimedVerticalResize(resizeStateRef.current);
		resizeStateRef.current = null;

		const el = blockRef.current;
		if (el) {
			syncLayoutPosition(el);
		}

		if (drag && !moved) {
			draftRangeRef.current = null;
			pendingEventRef.current = null;
			dragged.current = false;
			return;
		}

		if (moved) {
			suppressClickRef.current = true;
		}

		const targetCell = findTimelineCell(cellsRef.current, event.clientX, event.clientY);
		const targetDateKey =
			drag?.mode === 'move'
				? (targetCell?.dateKey ?? drag.initialDateKey)
				: drag?.initialDateKey;

		if (drag && range && moved) {
			void onSave({
				...drag.task,
				...applyDateShift(drag.task, drag.initialDateKey, targetDateKey ?? drag.initialDateKey),
				startTime: formatMinutesToTime(range.start),
				endTime: formatMinutesToTime(range.end),
			});
		}

		draftRangeRef.current = null;
		pendingEventRef.current = null;
		dragged.current = false;
	};

	const handleOpenClick = () => {
		if (suppressClickRef.current) {
			suppressClickRef.current = false;
			return;
		}
		onOpen();
	};

	const beginDrag = (mode: DragMode) => (event: ReactMouseEvent) => {
		if (touchFriendly) return;
		event.stopPropagation();
		if (mode !== 'move') event.preventDefault();

		dragged.current = false;

		const { start, end } = getTaskTimeRangeMinutes(task);

		const applyDraftFromEdges = (top: number, bottom: number) => {
			let { start, end } = minutesFromVerticalEdges(
				top,
				bottom,
				timelineBoundsRef.current.top,
				pxPerHour,
			);
			if (end - start < MIN_DURATION_MINUTES) {
				if (dragRef.current?.mode === 'top') {
					start = end - MIN_DURATION_MINUTES;
				} else {
					end = start + MIN_DURATION_MINUTES;
				}
				start = snapMinutes(start);
				end = snapMinutes(end);
			}
			draftRangeRef.current = { start, end };
		};

		const blockEl = blockRef.current;
		if (!blockEl) return;

		cellsRef.current = cacheTimelineCells();
		resolveTimelineBounds(event.clientX, event.clientY);

		dragRef.current = {
			mode,
			startX: event.clientX,
			startY: event.clientY,
			activated: mode !== 'move',
			initialStart: start,
			initialEnd: end,
			initialDateKey: dateKey,
			task,
		};
		draftRangeRef.current = { start, end };

		if (mode !== 'move') {
			document.body.classList.add('htt-task-week-dragging-resize');
			resizeStateRef.current = beginTimedVerticalResize(
				blockEl,
				mode,
				event.clientY,
			);
			const state = resizeStateRef.current;
			if (state) {
				const edges = updateTimedVerticalResize(
					state,
					event.clientY,
					timelineBoundsRef.current,
				);
				applyDraftFromEdges(edges.top, edges.bottom);
			}
		}

		const processMove = (moveEvent: MouseEvent) => {
			const drag = dragRef.current;
			const block = blockRef.current;
			if (!drag || !block) return;

			if (drag.mode === 'move' && !drag.activated) {
				const dx = moveEvent.clientX - drag.startX;
				const dy = moveEvent.clientY - drag.startY;
				if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
				drag.activated = true;
				dragged.current = true;
				block.classList.add('is-dragging');
				document.body.classList.add('htt-task-week-dragging-move');
			}

			if (!drag.activated) return;

			dragged.current = true;
			resolveTimelineBounds(moveEvent.clientX, moveEvent.clientY);

			if (drag.mode === 'move') {
				const dx = moveEvent.clientX - drag.startX;
				const dy = moveEvent.clientY - drag.startY;
				applySpanMoveTransform(block, dx, dy);

				const deltaMinutes = snapMinutes((dy / pxPerHour) * 60);
				const duration = drag.initialEnd - drag.initialStart;
				let nextStart = snapMinutes(drag.initialStart + deltaMinutes);
				nextStart = Math.max(0, Math.min(nextStart, 24 * 60 - 1 - duration));
				draftRangeRef.current = { start: nextStart, end: nextStart + duration };
				return;
			}

			const state = resizeStateRef.current;
			if (!state) return;

			const edges = updateTimedVerticalResize(
				state,
				moveEvent.clientY,
				timelineBoundsRef.current,
			);
			applyDraftFromEdges(edges.top, edges.bottom);
		};

		const onMouseMove = (moveEvent: MouseEvent) => {
			const drag = dragRef.current;
			if (drag && drag.mode !== 'move') {
				processMove(moveEvent);
				return;
			}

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

	useLayoutEffect(() => () => removeDragPreviews(), []);

	return (
		<div
			ref={blockRef}
			className="htt-task-week-timed-event"
			onPointerDown={(event) => event.stopPropagation()}
			style={{
				top: `${layout.topPx}px`,
				height: `${layout.heightPx}px`,
				left: `${leftPercent}%`,
				width: `${widthPercent}%`,
				right: 'auto',
			}}
		>
			<div
				className="htt-task-week-resize-handle htt-task-week-resize-handle--top"
				onMouseDown={beginDrag('top')}
			/>
			<div
				role="button"
				tabIndex={0}
				className={`htt-task-calendar-chip htt-task-calendar-chip--cat-${categoryClass} htt-task-calendar-chip--timed`}
				onMouseDown={beginDrag('move')}
				onClick={handleOpenClick}
				onKeyDown={(keydownEvent) => {
					if (keydownEvent.key === 'Enter' || keydownEvent.key === ' ') {
						keydownEvent.preventDefault();
						onOpen();
					}
				}}
				title={`${task.title} (${timeLabel})`}
			>
				<span className="htt-task-calendar-chip-head">
					<TaskWeekStatusBadge
						status={task.status}
						onChange={(status) => void onStatusChange(status)}
					/>
				</span>
				<span className="htt-task-calendar-chip-time">{timeLabel}</span>
				<span className="htt-task-calendar-chip-title">{task.title}</span>
			</div>
			<div
				className="htt-task-week-resize-handle htt-task-week-resize-handle--bottom"
				onMouseDown={beginDrag('bottom')}
			/>
		</div>
	);
}
