import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { TaskCreateDefaults, TaskRecord, TaskStatus } from '../types';
import {
	formatMinutesToTime,
	layoutDayTimedTasks,
	snapMinutes,
	type TimedTaskLayout,
	type WeekTimelineRange,
} from '../utils/taskDates';
import { WeekTimedTaskBlock } from './WeekTimedTaskBlock';

const MIN_DURATION_MINUTES = 15;
const MOBILE_TAP_DURATION_MINUTES = 60;
const DRAG_THRESHOLD_PX = 5;

interface WeekTimelineDayColumnProps {
	dateKey: string;
	timedTasks: TaskRecord[];
	timelineRange: WeekTimelineRange;
	pxPerHour: number;
	touchFriendly?: boolean;
	onOpenTask: (task: TaskRecord) => void;
	onSave: (task: TaskRecord) => Promise<void>;
	onStatusChange: (task: TaskRecord, status: TaskStatus) => Promise<void>;
	onCreateTask: (defaults: TaskCreateDefaults) => void;
}

function clientYToMinutes(clientY: number, container: HTMLElement, pxPerHour: number): number {
	const rect = container.getBoundingClientRect();
	const y = Math.max(0, Math.min(clientY - rect.top, rect.height));
	return snapMinutes((y / pxPerHour) * 60);
}

function minutesToTopPx(minutes: number, pxPerHour: number): number {
	return (minutes / 60) * pxPerHour;
}

function normalizeRange(
	startMinutes: number,
	endMinutes: number,
): { startMinutes: number; endMinutes: number } {
	let start = snapMinutes(Math.min(startMinutes, endMinutes));
	let end = snapMinutes(Math.max(startMinutes, endMinutes));
	if (end - start < MIN_DURATION_MINUTES) {
		end = Math.min(24 * 60, start + MIN_DURATION_MINUTES);
	}
	return { startMinutes: start, endMinutes: end };
}

export function WeekTimelineDayColumn({
	dateKey,
	timedTasks,
	timelineRange,
	pxPerHour,
	touchFriendly = false,
	onOpenTask,
	onSave,
	onStatusChange,
	onCreateTask,
}: WeekTimelineDayColumnProps) {
	const backdropRef = useRef<HTMLDivElement>(null);
	const touchTapStartYRef = useRef(0);
	const layouts: TimedTaskLayout[] = layoutDayTimedTasks(
		timedTasks,
		timelineRange,
		pxPerHour,
	);

	const createFromTap = (clientY: number) => {
		const backdrop = backdropRef.current;
		if (!backdrop) return;
		const startMinutes = clientYToMinutes(clientY, backdrop, pxPerHour);
		const endMinutes = Math.min(24 * 60, startMinutes + MOBILE_TAP_DURATION_MINUTES);
		onCreateTask({
			start: dateKey,
			end: dateKey,
			startTime: formatMinutesToTime(startMinutes),
			endTime: formatMinutesToTime(endMinutes),
			allDay: false,
		});
	};

	const beginSlotSelect = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.button !== 0) return;

		const backdrop = backdropRef.current;
		if (!backdrop) return;

		if (touchFriendly) {
			touchTapStartYRef.current = event.clientY;
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		const scrollParent = backdrop.closest<HTMLElement>('.htt-task-week-timeline-scroll');
		const prevScrollOverflow = scrollParent?.style.overflow ?? '';
		if (scrollParent) {
			scrollParent.style.overflow = 'hidden';
		}

		backdrop.setPointerCapture(event.pointerId);

		const startClientY = event.clientY;
		const anchorMinutes = clientYToMinutes(startClientY, backdrop, pxPerHour);

		const preview = document.createElement('div');
		preview.className = 'htt-task-week-timeline-slot-preview';
		backdrop.appendChild(preview);
		backdrop.classList.add('is-slot-selecting');

		const applyPreview = (startMinutes: number, endMinutes: number) => {
			const range = normalizeRange(startMinutes, endMinutes);
			preview.style.top = `${minutesToTopPx(range.startMinutes, pxPerHour)}px`;
			preview.style.height = `${minutesToTopPx(
				range.endMinutes - range.startMinutes,
				pxPerHour,
			)}px`;
			return range;
		};

		let lastRange = applyPreview(anchorMinutes, anchorMinutes + MIN_DURATION_MINUTES);
		let dragged = false;

		const finish = (upEvent: PointerEvent) => {
			if (backdrop.hasPointerCapture(upEvent.pointerId)) {
				backdrop.releasePointerCapture(upEvent.pointerId);
			}
			backdrop.removeEventListener('pointermove', onMove);
			backdrop.removeEventListener('pointerup', finish);
			backdrop.removeEventListener('pointercancel', finish);
			preview.remove();
			backdrop.classList.remove('is-slot-selecting');
			if (scrollParent) {
				scrollParent.style.overflow = prevScrollOverflow;
			}

			if (!dragged) return;

			onCreateTask({
				start: dateKey,
				end: dateKey,
				startTime: formatMinutesToTime(lastRange.startMinutes),
				endTime: formatMinutesToTime(lastRange.endMinutes),
				allDay: false,
			});
		};

		const onMove = (moveEvent: PointerEvent) => {
			const deltaY = Math.abs(moveEvent.clientY - startClientY);
			if (deltaY >= DRAG_THRESHOLD_PX) dragged = true;
			const currentMinutes = clientYToMinutes(moveEvent.clientY, backdrop, pxPerHour);
			lastRange = applyPreview(anchorMinutes, currentMinutes);
		};

		backdrop.addEventListener('pointermove', onMove);
		backdrop.addEventListener('pointerup', finish);
		backdrop.addEventListener('pointercancel', finish);
	};

	const handleBackdropPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (!touchFriendly) return;
		if (event.button !== 0) return;
		if ((event.target as HTMLElement).closest('.htt-task-week-timed-event')) return;
		if (Math.abs(event.clientY - touchTapStartYRef.current) >= DRAG_THRESHOLD_PX) return;
		createFromTap(event.clientY);
	};

	return (
		<div className="htt-task-week-timeline-events">
			<div
				ref={backdropRef}
				className="htt-task-week-timeline-slot-backdrop"
				onPointerDown={beginSlotSelect}
				onPointerUp={handleBackdropPointerUp}
				aria-hidden
			/>
			{layouts.map((layout) => (
				<WeekTimedTaskBlock
					key={layout.task.id}
					task={layout.task}
					layout={layout}
					pxPerHour={pxPerHour}
					dateKey={dateKey}
					touchFriendly={touchFriendly}
					onOpen={() => onOpenTask(layout.task)}
					onSave={onSave}
					onStatusChange={(status) => onStatusChange(layout.task, status)}
				/>
			))}
		</div>
	);
}
