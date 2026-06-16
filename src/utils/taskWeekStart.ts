import { toDateString } from './taskFilter';

export type TaskWeekStart = 'monday' | 'sunday';

export const DEFAULT_TASK_WEEK_START: TaskWeekStart = 'monday';

export function normalizeTaskWeekStart(value: unknown): TaskWeekStart {
	return value === 'sunday' ? 'sunday' : 'monday';
}

/** 周历表头：与列顺序一致 */
export function getTaskWeekdayLabels(weekStart: TaskWeekStart): readonly string[] {
	return weekStart === 'sunday'
		? ['日', '一', '二', '三', '四', '五', '六']
		: ['一', '二', '三', '四', '五', '六', '日'];
}

export function getWeekStartDate(reference: Date, weekStart: TaskWeekStart): Date {
	const day = reference.getDay();
	const diff = weekStart === 'sunday' ? -day : day === 0 ? -6 : 1 - day;
	const start = new Date(reference);
	start.setHours(0, 0, 0, 0);
	start.setDate(reference.getDate() + diff);
	return start;
}

export function getWeekRange(
	reference = new Date(),
	weekStart: TaskWeekStart = DEFAULT_TASK_WEEK_START,
): { start: string; end: string } {
	const startDate = getWeekStartDate(reference, weekStart);
	const endDate = new Date(startDate);
	endDate.setDate(startDate.getDate() + 6);
	return { start: toDateString(startDate), end: toDateString(endDate) };
}

export function getWeekDays(
	reference = new Date(),
	weekStart: TaskWeekStart = DEFAULT_TASK_WEEK_START,
): Date[] {
	const start = getWeekStartDate(reference, weekStart);
	return Array.from({ length: 7 }, (_, index) => {
		const day = new Date(start);
		day.setDate(start.getDate() + index);
		return day;
	});
}

/** 任务月历格：当月日期 + null 占位，按周起始对齐 */
export function getTaskMonthCalendarSlots(
	month: Date,
	weekStart: TaskWeekStart = DEFAULT_TASK_WEEK_START,
): (Date | null)[] {
	const year = month.getFullYear();
	const monthIndex = month.getMonth();
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
	const firstWeekday = new Date(year, monthIndex, 1).getDay();
	const padding =
		weekStart === 'sunday' ? firstWeekday : (firstWeekday + 6) % 7;

	const slots: (Date | null)[] = [];
	for (let i = 0; i < padding; i++) {
		slots.push(null);
	}
	for (let day = 1; day <= daysInMonth; day++) {
		slots.push(new Date(year, monthIndex, day));
	}
	while (slots.length % 7 !== 0) {
		slots.push(null);
	}
	return slots;
}
