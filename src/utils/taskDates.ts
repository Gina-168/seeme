import type { TaskRecord } from '../types';
import { formatDateKey } from './date';
import type { TaskWeekStart } from './taskWeekStart';
import { getWeekDays as getWeekDaysForStart } from './taskWeekStart';
import { toDateString } from './taskFilter';

export function getTaskEndDate(task: TaskRecord): string | undefined {
	return task.end ?? task.due;
}

export function getTaskStartDate(task: TaskRecord): string | undefined {
	return task.start;
}

export function formatTaskDateTime(date?: string, time?: string): string {
	if (!date && !time) return '—';
	if (date && time) return `${date} ${time}`;
	return date ?? time ?? '—';
}

/** Task appears on a calendar day if the day falls within [start, end] or matches a lone start/end date. */
export function taskSpansDate(task: TaskRecord, dateKey: string): boolean {
	const start = getTaskStartDate(task);
	const end = getTaskEndDate(task);
	if (start && end) return dateKey >= start && dateKey <= end;
	if (end) return dateKey === end;
	if (start) return dateKey === start;
	return false;
}

export function getTasksForDate(tasks: TaskRecord[], dateKey: string): TaskRecord[] {
	return tasks.filter((task) => taskSpansDate(task, dateKey));
}

export function isAllDayTask(task: TaskRecord): boolean {
	return !task.startTime && !task.endTime;
}

export function parseTimeMinutes(time?: string): number | null {
	if (!time) return null;
	const parts = time.split(':').map(Number);
	const h = parts[0];
	const m = parts[1];
	if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) {
		return null;
	}
	return h * 60 + m;
}

export function getAllDayTasksForDate(tasks: TaskRecord[], dateKey: string): TaskRecord[] {
	return getTasksForDate(tasks, dateKey).filter(isAllDayTask);
}

export function getTimedTasksForDate(tasks: TaskRecord[], dateKey: string): TaskRecord[] {
	return getTasksForDate(tasks, dateKey).filter((task) => !isAllDayTask(task));
}

export function isMultiDayTask(task: TaskRecord): boolean {
	const start = getTaskStartDate(task);
	const end = getTaskEndDate(task);
	return !!(start && end && start !== end);
}

/** Timed tasks shown in the week time grid (single-day only; multi-day uses span row). */
export function getSingleDayTimedTasksForDate(
	tasks: TaskRecord[],
	dateKey: string,
): TaskRecord[] {
	return getTimedTasksForDate(tasks, dateKey).filter((task) => !isMultiDayTask(task));
}

export interface WeekSpanLayout {
	task: TaskRecord;
	colStart: number;
	colSpan: number;
	row: number;
	continuesBefore: boolean;
	continuesAfter: boolean;
}

export function getTaskWeekColumnSpan(
	task: TaskRecord,
	weekDays: Date[],
): { colStart: number; colSpan: number; continuesBefore: boolean; continuesAfter: boolean } | null {
	const weekStart = formatDateKey(weekDays[0]!);
	const weekEnd = formatDateKey(weekDays[6]!);
	const taskStart = getTaskStartDate(task) ?? getTaskEndDate(task);
	const taskEnd = getTaskEndDate(task) ?? taskStart;
	if (!taskStart) return null;

	const visibleStart = taskStart < weekStart ? weekStart : taskStart;
	const visibleEnd =
		taskEnd && taskEnd > visibleStart
			? taskEnd < weekEnd
				? taskEnd
				: weekEnd
			: visibleStart;
	if (visibleStart > weekEnd || visibleEnd < weekStart) return null;

	let colStart = -1;
	let colEnd = -1;
	weekDays.forEach((day, index) => {
		const key = formatDateKey(day);
		if (key >= visibleStart && key <= visibleEnd) {
			if (colStart === -1) colStart = index;
			colEnd = index;
		}
	});
	if (colStart === -1 || colEnd === -1) return null;

	return {
		colStart,
		colSpan: colEnd - colStart + 1,
		continuesBefore: taskStart < weekStart,
		continuesAfter: !!(taskEnd && taskEnd > weekEnd),
	};
}

export function taskShowsInWeekSpanRow(task: TaskRecord): boolean {
	return isAllDayTask(task) || isMultiDayTask(task);
}

export function layoutWeekSpanningTasks(
	tasks: TaskRecord[],
	weekDays: Date[],
): WeekSpanLayout[] {
	const seen = new Set<string>();
	const spans: Array<{
		task: TaskRecord;
		colStart: number;
		colSpan: number;
		continuesBefore: boolean;
		continuesAfter: boolean;
	}> = [];

	for (const task of tasks) {
		if (!taskShowsInWeekSpanRow(task)) continue;
		if (!weekDays.some((day) => taskSpansDate(task, formatDateKey(day)))) continue;
		if (seen.has(task.id)) continue;
		seen.add(task.id);
		const span = getTaskWeekColumnSpan(task, weekDays);
		if (!span) continue;
		spans.push({ task, ...span });
	}

	spans.sort((a, b) => a.colStart - b.colStart || b.colSpan - a.colSpan);

	const rowEnds: number[] = [];
	const layouts: WeekSpanLayout[] = [];

	for (const item of spans) {
		const endCol = item.colStart + item.colSpan - 1;
		let row = rowEnds.findIndex((end) => end < item.colStart);
		if (row === -1) {
			row = rowEnds.length;
			rowEnds.push(endCol);
		} else {
			rowEnds[row] = endCol;
		}
		layouts.push({ ...item, row });
	}

	return layouts;
}

export function getTaskMonthColumnSpan(
	task: TaskRecord,
	weekSlots: (Date | null)[],
): { colStart: number; colSpan: number; continuesBefore: boolean; continuesAfter: boolean } | null {
	const dated = weekSlots
		.map((day, index) => (day ? { index, key: formatDateKey(day) } : null))
		.filter((slot): slot is { index: number; key: string } => slot !== null);
	if (dated.length === 0) return null;

	const taskStart = getTaskStartDate(task) ?? getTaskEndDate(task);
	const taskEnd = getTaskEndDate(task) ?? taskStart;
	if (!taskStart) return null;

	const weekStart = dated[0]!.key;
	const weekEnd = dated[dated.length - 1]!.key;
	const visibleStart = taskStart < weekStart ? weekStart : taskStart;
	const visibleEnd =
		taskEnd && taskEnd > visibleStart
			? taskEnd < weekEnd
				? taskEnd
				: weekEnd
			: visibleStart;
	if (visibleStart > weekEnd || visibleEnd < weekStart) return null;

	let colStart = -1;
	let colEnd = -1;
	weekSlots.forEach((day, index) => {
		if (!day) return;
		const key = formatDateKey(day);
		if (key >= visibleStart && key <= visibleEnd) {
			if (colStart === -1) colStart = index;
			colEnd = index;
		}
	});
	if (colStart === -1 || colEnd === -1) return null;

	return {
		colStart,
		colSpan: colEnd - colStart + 1,
		continuesBefore: taskStart < weekStart,
		continuesAfter: !!(taskEnd && taskEnd > weekEnd),
	};
}

export function layoutMonthWeekSpanningTasks(
	tasks: TaskRecord[],
	weekSlots: (Date | null)[],
): WeekSpanLayout[] {
	const seen = new Set<string>();
	const spans: Array<{
		task: TaskRecord;
		colStart: number;
		colSpan: number;
		continuesBefore: boolean;
		continuesAfter: boolean;
	}> = [];

	for (const task of tasks) {
		if (!taskShowsInWeekSpanRow(task)) continue;
		if (!weekSlots.some((day) => day && taskSpansDate(task, formatDateKey(day)))) continue;
		if (seen.has(task.id)) continue;
		seen.add(task.id);
		const span = getTaskMonthColumnSpan(task, weekSlots);
		if (!span) continue;
		spans.push({ task, ...span });
	}

	spans.sort((a, b) => a.colStart - b.colStart || b.colSpan - a.colSpan);

	const rowEnds: number[] = [];
	const layouts: WeekSpanLayout[] = [];

	for (const item of spans) {
		const endCol = item.colStart + item.colSpan - 1;
		let row = rowEnds.findIndex((end) => end < item.colStart);
		if (row === -1) {
			row = rowEnds.length;
			rowEnds.push(endCol);
		} else {
			rowEnds[row] = endCol;
		}
		layouts.push({ ...item, row });
	}

	return layouts;
}

/** 月历某列（天）上占用的跨日条行数（0 = 该日无跨日条，时间段任务可顶格） */
export function monthSpanRowCountForColumn(
	colIndex: number,
	spanLayouts: WeekSpanLayout[],
): number {
	let maxRow = -1;
	for (const layout of spanLayouts) {
		const endCol = layout.colStart + layout.colSpan - 1;
		if (layout.colStart <= colIndex && colIndex <= endCol) {
			maxRow = Math.max(maxRow, layout.row);
		}
	}
	return maxRow === -1 ? 0 : maxRow + 1;
}

export function formatSpanTaskTimeLabel(task: TaskRecord): string | null {
	if (isAllDayTask(task)) return null;
	const start = task.startTime ?? '00:00';
	const end = task.endTime ?? '23:59';
	return `${start}–${end}`;
}

export function shiftDateKey(dateKey: string, dayDelta: number): string {
	const [y, m, d] = dateKey.split('-').map(Number);
	const date = new Date(y!, m! - 1, d!);
	date.setDate(date.getDate() + dayDelta);
	return formatDateKey(date);
}

export interface AlldayColumnRect {
	index: number;
	dateKey: string;
	left: number;
	right: number;
	top: number;
	bottom: number;
}

export function cacheAlldayColumnRects(scope?: ParentNode | null): AlldayColumnRect[] {
	const root = scope ?? document;
	return Array.from(root.querySelectorAll<HTMLElement>('[data-allday-date]'))
		.map((el) => {
			const rect = el.getBoundingClientRect();
			return {
				index: Number(el.dataset.alldayIndex),
				dateKey: el.dataset.alldayDate!,
				left: rect.left,
				right: rect.right,
				top: rect.top,
				bottom: rect.bottom,
			};
		})
		.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export function findAlldayColumnAt(
	columns: AlldayColumnRect[],
	clientX: number,
	clientY: number,
): AlldayColumnRect | null {
	for (const col of columns) {
		if (
			clientX >= col.left &&
			clientX < col.right &&
			clientY >= col.top &&
			clientY < col.bottom
		) {
			return col;
		}
	}
	return null;
}

/** 月历：取与给定 Y 同一周行内的列（7 天） */
export function alldayColumnsInWeekRow(
	columns: AlldayColumnRect[],
	midY: number,
): AlldayColumnRect[] {
	return columns.filter((col) => midY >= col.top && midY < col.bottom);
}

export function alldayHorizontalBounds(columns: AlldayColumnRect[]): {
	left: number;
	right: number;
} {
	if (columns.length === 0) return { left: 0, right: 0 };
	let left = columns[0]!.left;
	let right = columns[0]!.right;
	for (const col of columns) {
		left = Math.min(left, col.left);
		right = Math.max(right, col.right);
	}
	return { left, right };
}

/** 周/月跨天条：当前周行 7 列边界（月历读 day-col，周历读 allday-cell） */
export function cacheSpanWeekRowColumnRects(source: HTMLElement): AlldayColumnRect[] {
	const monthWeek = source.closest('.htt-task-month-week');
	if (monthWeek) {
		return cacheMonthWeekColumnRects(source);
	}
	const weekBoard = source.closest('.htt-task-week-board--chrome');
	if (weekBoard) {
		return cacheAlldayColumnRects(weekBoard);
	}
	return [];
}

/** 月历周行：从 DOM 列单元读取真实边界（与周视图 data-allday-date 列一致，避免均分误差） */
export function cacheMonthWeekColumnRects(source: HTMLElement): AlldayColumnRect[] {
	const weekEl = source.closest('.htt-task-month-week');
	if (!weekEl) return [];

	const dayCols = Array.from(
		weekEl.querySelectorAll<HTMLElement>('.htt-task-month-day-col[data-allday-index]'),
	);
	if (dayCols.length > 0) {
		return dayCols
			.map((el) => {
				const rect = el.getBoundingClientRect();
				return {
					index: Number(el.dataset.alldayIndex),
					dateKey: el.dataset.alldayDate ?? '',
					left: rect.left,
					right: rect.right,
					top: rect.top,
					bottom: rect.bottom,
				};
			})
			.sort((a, b) => a.index - b.index);
	}

	const gridLines = weekEl.querySelectorAll<HTMLElement>(
		'.htt-task-month-grid-lines > div',
	);
	if (gridLines.length === 7) {
		return Array.from(gridLines).map((el, index) => {
			const rect = el.getBoundingClientRect();
			return {
				index: index,
				dateKey: '',
				left: rect.left,
				right: rect.right,
				top: rect.top,
				bottom: rect.bottom,
			};
		});
	}

	return [];
}

export function dayDeltaBetween(fromKey: string, toKey: string): number {
	const [y1, m1, d1] = fromKey.split('-').map(Number);
	const [y2, m2, d2] = toKey.split('-').map(Number);
	const from = new Date(y1!, m1! - 1, d1!);
	const to = new Date(y2!, m2! - 1, d2!);
	return Math.round((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
}

export function taskDatesFromMonthSpanDrag(
	task: TaskRecord,
	mode: SpanDragMode,
	pointerDateKey: string,
	anchorDateKey: string,
): Pick<TaskRecord, 'start' | 'end'> {
	const taskStart = getTaskStartDate(task) ?? pointerDateKey;
	const taskEnd = getTaskEndDate(task) ?? taskStart;

	if (mode === 'move') {
		const delta = dayDeltaBetween(anchorDateKey, pointerDateKey);
		return ensureOrderedTaskDates(
			shiftDateKey(taskStart, delta),
			shiftDateKey(taskEnd, delta),
		);
	}
	if (mode === 'left') {
		return ensureOrderedTaskDates(pointerDateKey, taskEnd);
	}
	return ensureOrderedTaskDates(taskStart, pointerDateKey);
}

export function columnIndexAtX(columns: AlldayColumnRect[], clientX: number): number {
	if (columns.length === 0) return 0;
	for (const col of columns) {
		if (clientX >= col.left && clientX < col.right) return col.index;
	}
	if (clientX < columns[0]!.left) return columns[0]!.index;
	return columns[columns.length - 1]!.index;
}

/** Left edge pixel → start column (inclusive). */
export function columnStartFromPixel(columns: AlldayColumnRect[], px: number): number {
	for (let i = columns.length - 1; i >= 0; i--) {
		if (px >= columns[i]!.left) return columns[i]!.index;
	}
	return columns[0]!.index;
}

/** Right edge pixel → end column (inclusive). */
export function columnEndFromPixel(columns: AlldayColumnRect[], px: number): number {
	for (const col of columns) {
		if (px <= col.right) return col.index;
	}
	return columns[columns.length - 1]!.index;
}

export function spanColumnsFromPixelEdges(
	columns: AlldayColumnRect[],
	leftPx: number,
	rightPx: number,
): { colStart: number; colSpan: number } {
	if (columns.length === 0) return { colStart: 0, colSpan: 1 };
	const colStart = columnStartFromPixel(columns, leftPx);
	const colEnd = columnEndFromPixel(columns, Math.max(rightPx, leftPx + 1));
	return clampSpanColumns(colStart, Math.max(1, colEnd - colStart + 1));
}

export function clampSpanColumns(
	colStart: number,
	colSpan: number,
	maxCol = 6,
): { colStart: number; colSpan: number } {
	const span = Math.max(1, colSpan);
	const start = Math.max(0, Math.min(colStart, maxCol - span + 1));
	return { colStart: start, colSpan: span };
}

export type SpanDragMode = 'move' | 'left' | 'right';

function ensureOrderedTaskDates(start: string, end: string): { start: string; end: string } {
	return start <= end ? { start, end } : { start: end, end: start };
}

export function taskDatesFromSpanDrag(
	task: TaskRecord,
	initial: WeekSpanLayout,
	colStart: number,
	colSpan: number,
	weekDays: (Date | null)[],
	mode: SpanDragMode,
): Pick<TaskRecord, 'start' | 'end'> {
	const firstDay = weekDays.find((day) => day != null);
	const taskStart = getTaskStartDate(task) ?? (firstDay ? formatDateKey(firstDay) : todayKey());
	const taskEnd = getTaskEndDate(task) ?? taskStart;

	if (mode === 'move') {
		const delta = colStart - initial.colStart;
		return ensureOrderedTaskDates(
			shiftDateKey(taskStart, delta),
			shiftDateKey(taskEnd, delta),
		);
	}
	if (mode === 'left') {
		const day = weekDays[colStart];
		if (!day) return { start: taskStart, end: taskEnd };
		return ensureOrderedTaskDates(formatDateKey(day), taskEnd);
	}
	const endCol = colStart + colSpan - 1;
	const endDay = weekDays[endCol];
	if (!endDay) return { start: taskStart, end: taskEnd };
	return ensureOrderedTaskDates(taskStart, formatDateKey(endDay));
}

export interface WeekTimelineRange {
	startHour: number;
	endHour: number;
}

export const FULL_DAY_TIMELINE_RANGE: WeekTimelineRange = {
	startHour: 0,
	endHour: 24,
};

export interface TimedTaskLayout {
	task: TaskRecord;
	topPx: number;
	heightPx: number;
	column: number;
	columnCount: number;
}

export function formatMinutesToTime(minutes: number): string {
	const clamped = Math.max(0, Math.min(24 * 60 - 1, minutes));
	const h = Math.floor(clamped / 60);
	const m = clamped % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimedTaskRangeLabel(startMinutes: number, endMinutes: number): string {
	return `${formatMinutesToTime(startMinutes)}-${formatMinutesToTime(endMinutes)}`;
}

export function snapMinutes(minutes: number, step = 5): number {
	return Math.round(minutes / step) * step;
}

export function getTaskTimeRangeMinutes(
	task: TaskRecord,
	fallbackStartMinutes = 9 * 60,
): { start: number; end: number } {
	const start = parseTimeMinutes(task.startTime) ?? fallbackStartMinutes;
	let end = parseTimeMinutes(task.endTime) ?? start + 60;
	if (end <= start) end = start + 30;
	return { start, end };
}

export function layoutDayTimedTasks(
	tasks: TaskRecord[],
	range: WeekTimelineRange,
	pxPerHour: number,
): TimedTaskLayout[] {
	const events = tasks
		.map((task) => {
			const { start, end } = getTaskTimeRangeMinutes(task, range.startHour * 60 + 9 * 60);
			return { task, start, end };
		})
		.sort((a, b) => a.start - b.start || b.end - a.end);

	const columnEnds: number[] = [];
	const placed: Array<{
		task: TaskRecord;
		start: number;
		end: number;
		column: number;
	}> = [];

	for (const event of events) {
		let column = columnEnds.findIndex((end) => end <= event.start);
		if (column === -1) {
			column = columnEnds.length;
			columnEnds.push(event.end);
		} else {
			columnEnds[column] = event.end;
		}
		placed.push({ ...event, column });
	}

	return placed.map((event) => {
		const overlapping = placed.filter(
			(other) => other.start < event.end && other.end > event.start,
		);
		const columnCount = Math.max(...overlapping.map((other) => other.column), 0) + 1;
		const durationMinutes = Math.max(15, event.end - event.start);
		return {
			task: event.task,
			topPx: ((event.start - range.startHour * 60) / 60) * pxPerHour,
			heightPx: Math.max(22, (durationMinutes / 60) * pxPerHour),
			column: event.column,
			columnCount,
		};
	});
}

export function getTimelineHours(range: WeekTimelineRange): number[] {
	return Array.from(
		{ length: range.endHour - range.startHour },
		(_, index) => range.startHour + index,
	);
}

export function getTaskTimelineTopPx(
	task: TaskRecord,
	range: WeekTimelineRange,
	pxPerHour: number,
): number {
	const startMinutes = parseTimeMinutes(task.startTime) ?? range.startHour * 60;
	return ((startMinutes - range.startHour * 60) / 60) * pxPerHour;
}

export function getTaskTimelineHeightPx(
	task: TaskRecord,
	pxPerHour: number,
	minHeightPx = 22,
): number {
	const start = parseTimeMinutes(task.startTime) ?? 0;
	const end = parseTimeMinutes(task.endTime) ?? start + 60;
	const durationMinutes = Math.max(30, end - start);
	return Math.max(minHeightPx, (durationMinutes / 60) * pxPerHour);
}

export function getWeekDays(
	reference = new Date(),
	weekStart?: TaskWeekStart,
): Date[] {
	return getWeekDaysForStart(reference, weekStart);
}

export function formatWeekRangeLabel(
	reference = new Date(),
	weekStart?: TaskWeekStart,
): string {
	const days = getWeekDays(reference, weekStart);
	const first = days[0]!;
	const last = days[6]!;
	const sameMonth = first.getMonth() === last.getMonth();
	if (sameMonth) {
		return `${first.getFullYear()}年${first.getMonth() + 1}月${first.getDate()}日 – ${last.getDate()}日`;
	}
	return `${first.getMonth() + 1}/${first.getDate()} – ${last.getMonth() + 1}/${last.getDate()}`;
}

export function shiftWeek(reference: Date, deltaWeeks: number): Date {
	const next = new Date(reference);
	next.setDate(next.getDate() + deltaWeeks * 7);
	return next;
}

export function todayKey(): string {
	return toDateString(new Date());
}

export function isTaskOverdue(task: TaskRecord, now = new Date()): boolean {
	if (task.status === 'done' || task.status === 'cancelled') return false;
	const endDate = getTaskEndDate(task);
	if (!endDate) return false;
	const today = toDateString(now);
	if (endDate < today) return true;
	if (endDate > today) return false;
	if (task.endTime) {
		const [h, min] = task.endTime.split(':').map(Number);
		if (h == null || min == null) return false;
		return now.getHours() > h || (now.getHours() === h && now.getMinutes() > min);
	}
	return false;
}

export type TaskTableSortColumn =
	| 'title'
	| 'start'
	| 'end'
	| 'tags'
	| 'category'
	| 'priority'
	| 'status';

export type TaskSortDirection = 'asc' | 'desc';

const PRIORITY_ORDER: Record<NonNullable<TaskRecord['priority']>, number> = {
	high: 0,
	medium: 1,
	low: 2,
};

const STATUS_ORDER: Record<TaskRecord['status'], number> = {
	todo: 0,
	'in-progress': 1,
	done: 2,
	cancelled: 3,
};

export function compareTasksByColumn(
	a: TaskRecord,
	b: TaskRecord,
	column: TaskTableSortColumn,
): number {
	switch (column) {
		case 'title':
			return a.title.localeCompare(b.title, 'zh-CN');
		case 'start': {
			const av = `${a.start ?? ''} ${a.startTime ?? ''}`.trim();
			const bv = `${b.start ?? ''} ${b.startTime ?? ''}`.trim();
			if (!av && !bv) return 0;
			if (!av) return 1;
			if (!bv) return -1;
			return av.localeCompare(bv);
		}
		case 'end': {
			const av = `${getTaskEndDate(a) ?? ''} ${a.endTime ?? ''}`.trim();
			const bv = `${getTaskEndDate(b) ?? ''} ${b.endTime ?? ''}`.trim();
			if (!av && !bv) return 0;
			if (!av) return 1;
			if (!bv) return -1;
			return av.localeCompare(bv);
		}
		case 'tags': {
			const av = a.tags?.join(', ') ?? '';
			const bv = b.tags?.join(', ') ?? '';
			if (!av && !bv) return 0;
			if (!av) return 1;
			if (!bv) return -1;
			return av.localeCompare(bv, 'zh-CN');
		}
		case 'category': {
			const av = a.category ?? '';
			const bv = b.category ?? '';
			if (!av && !bv) return 0;
			if (!av) return 1;
			if (!bv) return -1;
			return av.localeCompare(bv, 'zh-CN');
		}
		case 'priority': {
			const av = a.priority ? PRIORITY_ORDER[a.priority] : 3;
			const bv = b.priority ? PRIORITY_ORDER[b.priority] : 3;
			return av - bv;
		}
		case 'status':
			return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
	}
}

export function sortTasks(
	tasks: TaskRecord[],
	column: TaskTableSortColumn | null,
	direction: TaskSortDirection,
): TaskRecord[] {
	const copy = [...tasks];
	if (!column) {
		copy.sort(sortTasksBySchedule);
		return copy;
	}
	copy.sort((a, b) => {
		const cmp = compareTasksByColumn(a, b, column);
		if (cmp !== 0) return direction === 'asc' ? cmp : -cmp;
		return sortTasksBySchedule(a, b);
	});
	return copy;
}

export function sortTasksBySchedule(a: TaskRecord, b: TaskRecord): number {
	const overdueA = isTaskOverdue(a) ? 0 : 1;
	const overdueB = isTaskOverdue(b) ? 0 : 1;
	if (overdueA !== overdueB) return overdueA - overdueB;
	const aEnd = getTaskEndDate(a) || '9999-12-31';
	const bEnd = getTaskEndDate(b) || '9999-12-31';
	if (aEnd !== bEnd) return aEnd.localeCompare(bEnd);
	const aStart = getTaskStartDate(a) || '';
	const bStart = getTaskStartDate(b) || '';
	return aStart.localeCompare(bStart);
}

export { formatDateKey };
