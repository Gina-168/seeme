import { TASK_PRIORITIES, TASK_STATUSES, isTerminalTaskStatus } from '../modules/tasks/constants';
import { TaskFilter, TaskRecord } from '../types';
import { formatTaskDateTime, getTaskEndDate } from './taskDates';
import { DEFAULT_TASK_WEEK_START, getWeekRange as getWeekRangeForStart } from './taskWeekStart';

export function toDateString(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function getWeekRange(reference = new Date()): { start: string; end: string } {
	return getWeekRangeForStart(reference, DEFAULT_TASK_WEEK_START);
}

export function matchesTaskFilter(task: TaskRecord, filter: TaskFilter, today = toDateString(new Date())): boolean {
	switch (filter) {
		case 'all':
			return true;
		case 'completed':
			return task.status === 'done';
		case 'incomplete':
			return !isTerminalTaskStatus(task.status);
		case 'today': {
			const endDate = getTaskEndDate(task);
			return endDate === today || task.start === today;
		}
		case 'week': {
			const endDate = getTaskEndDate(task);
			const startDate = task.start;
			const { start, end } = getWeekRange();
			if (endDate && endDate >= start && endDate <= end) return true;
			if (startDate && startDate >= start && startDate <= end) return true;
			return false;
		}
	}
}

export function matchesTaskSearch(task: TaskRecord, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (!q) return true;

	const statusLabel = TASK_STATUSES.find((item) => item.id === task.status)?.label ?? task.status;
	const priorityLabel = task.priority
		? (TASK_PRIORITIES.find((item) => item.id === task.priority)?.label ?? task.priority)
		: '';

	const haystack = [
		task.title,
		task.id,
		task.status,
		statusLabel,
		task.category,
		task.priority,
		priorityLabel,
		task.tags?.join(' '),
		task.description,
		task.parent,
		task.start,
		task.end,
		task.startTime,
		task.endTime,
		formatTaskDateTime(task.start, task.startTime),
		formatTaskDateTime(getTaskEndDate(task), task.endTime),
	]
		.filter(Boolean)
		.join(' ')
		.toLowerCase();

	return haystack.includes(q);
}

export function collectVisibleTaskIds(
	tasks: TaskRecord[],
	filter: TaskFilter
): Set<string> {
	const visible = new Set<string>();
	if (filter === 'all') {
		tasks.forEach((task) => visible.add(task.id));
		return visible;
	}

	const byId = new Map(tasks.map((task) => [task.id, task]));

	for (const task of tasks) {
		if (!matchesTaskFilter(task, filter)) continue;
		visible.add(task.id);
		let parentId = task.parent;
		while (parentId) {
			visible.add(parentId);
			parentId = byId.get(parentId)?.parent;
		}
	}

	return visible;
}

export function isTaskTreeVisible(taskId: string, tasks: TaskRecord[], visibleIds: Set<string>): boolean {
	if (visibleIds.has(taskId)) return true;
	return tasks.some((task) => task.parent === taskId && isTaskTreeVisible(task.id, tasks, visibleIds));
}
