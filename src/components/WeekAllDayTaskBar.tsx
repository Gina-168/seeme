import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react';
import { taskCategoryChipClass } from '../modules/tasks/constants';
import type { TaskRecord } from '../types';
import {
	clampSpanColumns,
	columnIndexAtX,
	formatSpanTaskTimeLabel,
	findAlldayColumnAt,
	alldayHorizontalBounds,
	cacheSpanWeekRowColumnRects,
	isAllDayTask,
	spanColumnsFromPixelEdges,
	taskDatesFromMonthSpanDrag,
	taskDatesFromSpanDrag,
	type AlldayColumnRect,
	type SpanDragMode,
	type WeekSpanLayout,
} from '../utils/taskDates';
import { TaskWeekStatusBadge } from './TaskWeekStatusBadge';
import {
	DRAG_THRESHOLD_PX,
	applySpanMoveTransform,
	beginSpanResize,
	cacheScopedAlldayColumnRects,
	cacheSpanRect,
	clearSpanDragStyles,
	endSpanResize,
	isMonthDragContext,
	pinSpanDragFrame,
	removeDragPreviews,
	updateSpanResize,
	type SpanResizeSession,
	type CachedSpanRect,
} from './alldayDragHelpers';

interface WeekAllDayTaskSpanProps {
	layout: WeekSpanLayout;
	boardRow: number;
	weekDays: (Date | null)[];
	onOpen: () => void;
	onSave: (task: TaskRecord) => Promise<void>;
	onStatusChange: (status: TaskRecord['status']) => void;
	gridColumnOffset?: number;
	className?: string;
	touchFriendly?: boolean;
}

function spanEdgeClass(layout: WeekSpanLayout): string {
	const { continuesBefore, continuesAfter } = layout;
	const classes: string[] = [];
	classes.push(continuesBefore ? 'continues-before' : 'starts-here');
	classes.push(continuesAfter ? 'continues-after' : 'ends-here');
	return classes.join(' ');
}

export function WeekAllDayTaskSpan({
	layout,
	boardRow,
	weekDays,
	onOpen,
	onSave,
	onStatusChange,
	gridColumnOffset = 2,
	className,
	touchFriendly = false,
}: WeekAllDayTaskSpanProps) {
	const spanRef = useRef<HTMLDivElement>(null);
	const weekBoundsRef = useRef({ left: 0, right: 0 });
	const edgeColumnsRef = useRef<AlldayColumnRect[]>([]);
	const dragged = useRef(false);
	const rafRef = useRef<number | null>(null);
	const pendingEventRef = useRef<MouseEvent | null>(null);
	const columnsRef = useRef(
		[] as ReturnType<typeof cacheScopedAlldayColumnRects>,
	);
	const resizeSessionRef = useRef<SpanResizeSession | null>(null);
	const dragListenersRef = useRef<{
		onMouseMove: (event: MouseEvent) => void;
		onMouseUp: (event: MouseEvent) => void;
	} | null>(null);
	const dragRef = useRef<{
		mode: SpanDragMode;
		startX: number;
		startY: number;
		activated: boolean;
		baseRect: CachedSpanRect;
		initialColStart: number;
		initialColSpan: number;
		anchorDateKey: string;
		isMonth: boolean;
	} | null>(null);
	const draftSpanRef = useRef<{ colStart: number; colSpan: number } | null>(null);

	const { task, colStart, colSpan } = layout;
	const safeSpan = clampSpanColumns(colStart, colSpan);
	const categoryClass = taskCategoryChipClass(task.category);
	const timeLabel = formatSpanTaskTimeLabel(task);
	const kindClass = isAllDayTask(task) ? 'is-allday' : 'is-multiday-timed';
	const edgeClass = spanEdgeClass(layout);
	const canResizeLeft = !layout.continuesBefore;
	const canResizeRight = !layout.continuesAfter;

	useEffect(() => () => removeDragPreviews(), []);

	const spanFromMove = (
		clientX: number,
		initialColStart: number,
		initialColSpan: number,
		startX: number,
	): { colStart: number; colSpan: number } => {
		const columns = columnsRef.current;
		const colAtX = columnIndexAtX(columns, clientX);
		const startCol = columnIndexAtX(columns, startX);
		const delta = colAtX - startCol;
		return clampSpanColumns(initialColStart + delta, initialColSpan);
	};

	const activateDrag = (el: HTMLElement, mode: SpanDragMode) => {
		el.classList.add('is-dragging');
		if (mode !== 'move') {
			el.classList.add('is-resizing');
		}
		document.body.classList.add(
			mode === 'move'
				? 'htt-task-week-dragging-span-move'
				: 'htt-task-week-dragging-span-resize',
		);
	};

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
		const draft = draftSpanRef.current;
		const el = spanRef.current;
		const moved = dragged.current;

		dragRef.current = null;

		if (drag && moved) {
			if (drag.isMonth && drag.mode === 'move') {
				const pointerCol = findAlldayColumnAt(
					columnsRef.current,
					event.clientX,
					event.clientY,
				);
				if (pointerCol) {
					const dates = taskDatesFromMonthSpanDrag(
						task,
						drag.mode,
						pointerCol.dateKey,
						drag.anchorDateKey,
					);
					void onSave({ ...task, ...dates });
				}
			} else if (draft) {
				const dates = taskDatesFromSpanDrag(
					task,
					layout,
					draft.colStart,
					draft.colSpan,
					weekDays,
					drag.mode,
				);
				void onSave({ ...task, ...dates });
			}
		}

		document.body.classList.remove(
			'htt-task-week-dragging-span-move',
			'htt-task-week-dragging-span-resize',
		);

		endSpanResize(resizeSessionRef.current);
		resizeSessionRef.current = null;

		if (el) {
			clearSpanDragStyles(el);
		}

		draftSpanRef.current = null;
		pendingEventRef.current = null;
		dragged.current = false;
		edgeColumnsRef.current = [];
	};

	const beginDrag = (mode: SpanDragMode) => (event: ReactMouseEvent) => {
		if (touchFriendly) return;
		event.stopPropagation();
		if (mode !== 'move') event.preventDefault();

		const el = spanRef.current;
		const rect = el?.getBoundingClientRect();
		if (!el || !rect) return;

		const isMonth = isMonthDragContext(el);
		columnsRef.current = cacheScopedAlldayColumnRects(el);
		const baseRect = cacheSpanRect(rect);
		const columns = columnsRef.current;
		const anchorCol =
			findAlldayColumnAt(columns, event.clientX, event.clientY) ??
			columns.find((c) => c.index === colStart);
		const anchorDateKey = anchorCol?.dateKey ?? task.start ?? '';

		edgeColumnsRef.current = cacheSpanWeekRowColumnRects(el);
		const boundsColumns = edgeColumnsRef.current;
		weekBoundsRef.current =
			boundsColumns.length > 0
				? alldayHorizontalBounds(boundsColumns)
				: columns.length > 0
					? alldayHorizontalBounds(columns)
					: { left: 0, right: 0 };

		dragged.current = false;
		dragRef.current = {
			mode,
			startX: event.clientX,
			startY: event.clientY,
			activated: mode !== 'move',
			baseRect,
			initialColStart: colStart,
			initialColSpan: colSpan,
			anchorDateKey,
			isMonth,
		};
		draftSpanRef.current = { colStart, colSpan };

		if (mode !== 'move') {
			resizeSessionRef.current = beginSpanResize(el, mode, event.clientX);
			activateDrag(el, mode);
			const session = resizeSessionRef.current;
			if (session) {
				const edges = updateSpanResize(
					session,
					event.clientX,
					weekBoundsRef.current,
				);
				draftSpanRef.current = spanColumnsFromPixelEdges(
					edgeColumnsRef.current.length > 0
						? edgeColumnsRef.current
						: columnsRef.current,
					edges.left,
					edges.right,
				);
			}
		}

		const processMove = (moveEvent: MouseEvent) => {
			const drag = dragRef.current;
			const spanEl = spanRef.current;
			if (!drag || !spanEl) return;

			if (drag.mode === 'move' && !drag.activated) {
				const dx = moveEvent.clientX - drag.startX;
				const dy = moveEvent.clientY - drag.startY;
				if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
				drag.activated = true;
				dragged.current = true;
				pinSpanDragFrame(spanEl, drag.baseRect);
				activateDrag(spanEl, 'move');
			}

			if (!drag.activated) return;

			dragged.current = true;

			if (drag.mode === 'move') {
				const dx = moveEvent.clientX - drag.startX;
				const dy = drag.isMonth ? moveEvent.clientY - drag.startY : 0;
				applySpanMoveTransform(spanEl, dx, dy);
				if (!drag.isMonth) {
					draftSpanRef.current = spanFromMove(
						moveEvent.clientX,
						drag.initialColStart,
						drag.initialColSpan,
						drag.startX,
					);
				}
				return;
			}

			const session = resizeSessionRef.current;
			if (!session) return;

			const edges = updateSpanResize(
				session,
				moveEvent.clientX,
				weekBoundsRef.current,
			);
			draftSpanRef.current = spanColumnsFromPixelEdges(
				edgeColumnsRef.current.length > 0
					? edgeColumnsRef.current
					: columnsRef.current,
				edges.left,
				edges.right,
			);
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

	return (
		<div
			ref={spanRef}
			className={[
				'htt-task-week-allday-span',
				edgeClass,
				kindClass,
				className,
			]
				.filter(Boolean)
				.join(' ')}
			style={{
				gridColumn: `${safeSpan.colStart + gridColumnOffset} / span ${safeSpan.colSpan}`,
				gridRow: boardRow,
			}}
		>
			<div
				aria-hidden
				className={`htt-task-week-allday-bar-bg htt-task-calendar-chip htt-task-calendar-chip--cat-${categoryClass} ${edgeClass} ${kindClass}`}
			/>
			{canResizeLeft ? (
				<div
					className="htt-task-week-allday-resize-handle htt-task-week-allday-resize-handle--left"
					onMouseDown={beginDrag('left')}
				/>
			) : null}
			{canResizeRight ? (
				<div
					className="htt-task-week-allday-resize-handle htt-task-week-allday-resize-handle--right"
					onMouseDown={beginDrag('right')}
				/>
			) : null}
			<div className={`htt-task-week-allday-bar-content ${edgeClass} ${kindClass}`}>
				<div
					className="htt-task-week-allday-bar-move"
					onMouseDown={beginDrag('move')}
				>
					<div className="htt-task-week-allday-bar-inner">
						<TaskWeekStatusBadge
							status={task.status}
							onChange={(status) => void onStatusChange(status)}
						/>
						{timeLabel ? (
							<span className="htt-task-week-allday-bar-time">{timeLabel}</span>
						) : null}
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

export function layoutCoversDay(layout: WeekSpanLayout, dayIndex: number): boolean {
	return dayIndex >= layout.colStart && dayIndex < layout.colStart + layout.colSpan;
}

export { DRAG_PREVIEW_CLASS } from './alldayDragHelpers';
