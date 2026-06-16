import {
	TASK_CATEGORIES,
	TASK_PRIORITIES,
	TASK_STATUSES,
} from '../modules/tasks/constants';
import type { TaskCategory, TaskPriority, TaskRecord, TaskStatus } from '../types';
import {
	formatTaskDateTime,
	getTaskEndDate,
	type TaskTableSortColumn,
} from '../utils/taskDates';

export type TaskTableColumnKey = TaskTableSortColumn;

export const TASK_TABLE_COLUMN_DEFS: Record<
	TaskTableColumnKey,
	{ label: string; cellClass?: string }
> = {
	title: { label: '标题', cellClass: 'htt-task-table-title' },
	start: { label: '开始日期' },
	end: { label: '结束日期' },
	tags: { label: '标签' },
	category: { label: '分类' },
	priority: { label: '优先级' },
	status: { label: '状态' },
};

export const DEFAULT_TASK_TABLE_COLUMN_ORDER: TaskTableColumnKey[] = [
	'title',
	'start',
	'end',
	'tags',
	'category',
	'priority',
	'status',
];

export const DEFAULT_TASK_TABLE_COLUMN_WIDTHS: Record<TaskTableColumnKey, number> = {
	title: 200,
	start: 120,
	end: 120,
	tags: 100,
	category: 80,
	priority: 72,
	status: 72,
};

export function taskStatusLabel(status: TaskRecord['status']): string {
	return TASK_STATUSES.find((item) => item.id === status)?.label ?? status;
}

export function taskPriorityLabel(priority?: TaskRecord['priority']): string {
	if (!priority) return '—';
	return TASK_PRIORITIES.find((item) => item.id === priority)?.label ?? priority;
}

export function renderTaskTableCell(task: TaskRecord, key: TaskTableColumnKey): string {
	switch (key) {
		case 'title':
			return task.title;
		case 'start':
			return formatTaskDateTime(task.start, task.startTime);
		case 'end':
			return formatTaskDateTime(getTaskEndDate(task), task.endTime);
		case 'tags':
			return task.tags?.length ? task.tags.join(', ') : '—';
		case 'category':
			return task.category ?? '—';
		case 'priority':
			return taskPriorityLabel(task.priority);
		case 'status':
			return taskStatusLabel(task.status);
	}
}

export function getTaskGroupKey(task: TaskRecord, column: TaskTableColumnKey): string {
	switch (column) {
		case 'title':
			return task.title.trim() || '（无标题）';
		case 'start':
			return task.start ?? '未设置';
		case 'end':
			return getTaskEndDate(task) ?? '未设置';
		case 'tags':
			return task.tags?.[0]?.trim() || '无标签';
		case 'category':
			return task.category ?? '未分类';
		case 'priority':
			return task.priority ? taskPriorityLabel(task.priority) : '未设置';
		case 'status':
			return taskStatusLabel(task.status);
	}
}

const STATUS_GROUP_ORDER = TASK_STATUSES.map((item) => item.label);
const PRIORITY_GROUP_ORDER = [...TASK_PRIORITIES.map((item) => item.label), '未设置'];
const CATEGORY_GROUP_ORDER: string[] = [...TASK_CATEGORIES, '未分类'];

export function getOrderedKanbanGroupKeys(
	tasks: TaskRecord[],
	column: TaskTableColumnKey,
): string[] {
	const keys = new Set(tasks.map((task) => getTaskGroupKey(task, column)));

	if (column === 'status') {
		const ordered = STATUS_GROUP_ORDER.filter((key) => keys.has(key));
		const rest = [...keys].filter((key) => !ordered.includes(key)).sort((a, b) =>
			a.localeCompare(b, 'zh-CN'),
		);
		return [...ordered, ...rest];
	}

	if (column === 'priority') {
		const ordered = PRIORITY_GROUP_ORDER.filter((key) => keys.has(key));
		const rest = [...keys].filter((key) => !ordered.includes(key)).sort((a, b) =>
			a.localeCompare(b, 'zh-CN'),
		);
		return [...ordered, ...rest];
	}

	if (column === 'category') {
		const ordered = CATEGORY_GROUP_ORDER.filter((key) => keys.has(key));
		const rest = [...keys].filter((key) => !ordered.includes(key)).sort((a, b) =>
			a.localeCompare(b, 'zh-CN'),
		);
		return [...ordered, ...rest];
	}

	return [...keys].sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

export function groupTasksForKanban(
	tasks: TaskRecord[],
	column: TaskTableColumnKey,
): { key: string; tasks: TaskRecord[] }[] {
	const keys = getOrderedKanbanGroupKeys(tasks, column);
	const buckets = new Map<string, TaskRecord[]>();
	for (const key of keys) {
		buckets.set(key, []);
	}
	for (const task of tasks) {
		const key = getTaskGroupKey(task, column);
		if (!buckets.has(key)) {
			buckets.set(key, []);
		}
		buckets.get(key)!.push(task);
	}
	return keys.map((key) => ({ key, tasks: buckets.get(key) ?? [] }));
}

export function kanbanGroupSelectOptions(): { value: TaskTableColumnKey; label: string }[] {
	return DEFAULT_TASK_TABLE_COLUMN_ORDER.map((key) => ({
		value: key,
		label: TASK_TABLE_COLUMN_DEFS[key].label,
	}));
}

export function parseKanbanGroupValue(
	column: TaskTableColumnKey,
	groupKey: string,
): Partial<TaskRecord> {
	switch (column) {
		case 'title':
			return { title: groupKey === '（无标题）' ? '' : groupKey };
		case 'start':
			return groupKey === '未设置' ? { start: undefined } : { start: groupKey };
		case 'end':
			return groupKey === '未设置'
				? { end: undefined, due: undefined }
				: { end: groupKey, due: groupKey };
		case 'tags':
			return {
				tags: groupKey === '无标签' ? [] : [groupKey],
			};
		case 'category':
			return {
				category:
					groupKey === '未分类'
						? undefined
						: (groupKey as TaskCategory),
			};
		case 'priority': {
			if (groupKey === '未设置') return { priority: undefined };
			const match = TASK_PRIORITIES.find((item) => item.label === groupKey);
			return { priority: match?.id as TaskPriority | undefined };
		}
		case 'status': {
			const match = TASK_STATUSES.find((item) => item.label === groupKey);
			return { status: (match?.id ?? 'todo') as TaskStatus };
		}
	}
}
