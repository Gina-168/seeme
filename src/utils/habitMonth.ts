import { HabitDefinition, HabitRecord } from '../types';
import { getMonthProgress, getHabitStreak } from './habitStats';

export function formatMonthKey(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	return `${y}-${m}`;
}

/** 月视图标题，如「2026年 6月」 */
export function formatMonthTitle(date: Date): string {
	return `${date.getFullYear()}年 ${date.getMonth() + 1}月`;
}

export function shiftMonth(date: Date, delta: number): Date {
	return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export function parseMonthKey(key: string): Date {
	const [y, m] = key.split('-').map(Number);
	return new Date(y!, (m ?? 1) - 1, 1);
}

/** 月历格：仅当月日期，前后用 null 占位对齐星期 */
export function getMonthCalendarSlots(month: Date): (Date | null)[] {
	const year = month.getFullYear();
	const monthIndex = month.getMonth();
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
	const startWeekday = new Date(year, monthIndex, 1).getDay();

	const slots: (Date | null)[] = [];
	for (let i = 0; i < startWeekday; i++) {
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

export function buildMonthSelectOptions(
	selected: Date,
	anchor = new Date(),
	rangeBefore = 24,
	rangeAfter = 12
): { key: string; label: string }[] {
	const byKey = new Map<string, string>();

	const add = (d: Date) => {
		const key = formatMonthKey(d);
		byKey.set(key, formatMonthTitle(d));
	};

	for (let delta = -rangeBefore; delta <= rangeAfter; delta++) {
		add(shiftMonth(anchor, delta));
	}
	add(selected);

	return [...byKey.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([key, label]) => ({ key, label }));
}

export function buildYearSelectOptions(
	selectedYear: number,
	anchorYear = new Date().getFullYear(),
	rangeBefore = 5,
	rangeAfter = 1
): { key: string; label: string }[] {
	const years = new Set<number>();
	for (let y = anchorYear - rangeBefore; y <= anchorYear + rangeAfter; y++) {
		years.add(y);
	}
	years.add(selectedYear);

	return [...years]
		.sort((a, b) => b - a)
		.map((y) => ({ key: String(y), label: `${y}年` }));
}

export interface HabitMonthCardStats {
	streak: number;
	completedLabel: string;
	percent: number;
}

export function getHabitMonthCardStats(
	records: HabitRecord[],
	habit: HabitDefinition,
	month: Date
): HabitMonthCardStats {
	const progress = getMonthProgress(records, habit, month);
	const percent =
		progress.total > 0 ? Math.min(100, Math.round((progress.completed / progress.total) * 100)) : 0;

	let completedLabel: string;
	if (habit.type === 'boolean') {
		completedLabel = `${progress.completed}天`;
	} else {
		completedLabel = `${progress.completed}${habit.unit ?? ''}`;
	}

	return {
		streak: getHabitStreak(records, habit.name),
		completedLabel,
		percent,
	};
}
