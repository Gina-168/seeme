import { HabitDefinition, HabitRecord } from '../types';
import { formatDateKey } from './date';

function isCompleted(record: HabitRecord): boolean {
	if (typeof record.value === 'boolean') return record.value;
	if (typeof record.value === 'number') return record.value > 0;
	return false;
}

/** Streak reference: today for current year, year-end for past years, year-start for future. */
export function getStreakReferenceDate(viewYear: number, now = new Date()): Date {
	const currentYear = now.getFullYear();
	if (viewYear < currentYear) {
		return new Date(viewYear, 11, 31);
	}
	if (viewYear > currentYear) {
		return new Date(viewYear, 0, 1);
	}
	return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function startOfLocalDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Consecutive completed days ending at `reference` (inclusive).
 * If `reference` is not completed, count from the previous day — so an
 * unchecked today does not zero out an ongoing streak.
 */
export function getHabitStreak(
	records: HabitRecord[],
	habitName: string,
	reference: Date = new Date()
): number {
	const dateSet = new Set(
		records.filter((r) => r.habitName === habitName && isCompleted(r)).map((r) => r.date)
	);
	if (dateSet.size === 0) return 0;

	const cursor = startOfLocalDay(reference);
	if (!dateSet.has(formatDateKey(cursor))) {
		cursor.setDate(cursor.getDate() - 1);
	}

	let streak = 0;
	for (;;) {
		const key = formatDateKey(cursor);
		if (!dateSet.has(key)) break;
		streak += 1;
		cursor.setDate(cursor.getDate() - 1);
	}

	return streak;
}

export function getMonthProgress(
	records: HabitRecord[],
	habit: HabitDefinition,
	reference = new Date()
): { completed: number; total: number; label: string } {
	const year = reference.getFullYear();
	const month = reference.getMonth();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

	const monthRecords = records.filter(
		(r) => r.habitName === habit.name && r.date.startsWith(monthPrefix)
	);

	if (habit.type === 'boolean') {
		const completed = monthRecords.filter(isCompleted).length;
		return {
			completed,
			total: daysInMonth,
			label: `本月 ${completed}/${daysInMonth} 天`,
		};
	}

	const sum = monthRecords.reduce((acc, r) => {
		return acc + (typeof r.value === 'number' ? r.value : 0);
	}, 0);
	const target = (habit.targetValue ?? 1) * daysInMonth;
	return {
		completed: sum,
		total: target,
		label: `本月累计 ${sum}${habit.unit ?? ''}${habit.targetValue ? ` / 目标 ${target}${habit.unit ?? ''}` : ''}`,
	};
}

function daysInYear(year: number): number {
	return new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
}

export function getYearProgress(
	records: HabitRecord[],
	habit: HabitDefinition,
	year: number
): { completed: number; total: number; label: string } {
	const yearPrefix = `${year}-`;
	const totalDays = daysInYear(year);

	const yearRecords = records.filter(
		(r) => r.habitName === habit.name && r.date.startsWith(yearPrefix)
	);

	if (habit.type === 'boolean') {
		const completed = yearRecords.filter(isCompleted).length;
		return {
			completed,
			total: totalDays,
			label: `本年 ${completed}/${totalDays} 天`,
		};
	}

	const sum = yearRecords.reduce((acc, r) => {
		return acc + (typeof r.value === 'number' ? r.value : 0);
	}, 0);
	const target = (habit.targetValue ?? 1) * totalDays;
	return {
		completed: sum,
		total: target,
		label: `本年累计 ${sum}${habit.unit ?? ''}${habit.targetValue ? ` / 目标 ${target}${habit.unit ?? ''}` : ''}`,
	};
}

