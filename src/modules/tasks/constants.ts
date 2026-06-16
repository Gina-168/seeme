import type { TaskCategory, TaskPriority, TaskStatus } from '../../types';

/** frontmatter 标记，供 Bases 筛选 */
export const SEEME_TASK_KEY = 'seeme-task';
/** @deprecated 旧版标记，解析时仍兼容 */
export const LEGACY_TASK_KEY = 'htt-task';

export const TASK_STATUSES: { id: TaskStatus; label: string }[] = [
	{ id: 'todo', label: '待办' },
	{ id: 'in-progress', label: '进行中' },
	{ id: 'done', label: '完成' },
	{ id: 'cancelled', label: '取消' },
];

export const TASK_PRIORITIES: { id: TaskPriority; label: string }[] = [
	{ id: 'high', label: '高' },
	{ id: 'medium', label: '中' },
	{ id: 'low', label: '低' },
];

export const DEFAULT_TASK_PRIORITY: TaskPriority = 'low';

export const TASK_CATEGORIES: TaskCategory[] = ['生活', '休闲', '健康', '学习', '工作'];

/** CSS slug for calendar chip background by category */
export const TASK_CATEGORY_CHIP_SLUG: Record<TaskCategory, string> = {
	生活: 'life',
	休闲: 'leisure',
	健康: 'health',
	学习: 'study',
	工作: 'work',
};

export function taskCategoryChipClass(category?: TaskCategory): string {
	if (!category) return 'default';
	return TASK_CATEGORY_CHIP_SLUG[category] ?? 'default';
}

const TERMINAL = new Set<TaskStatus>(['done', 'cancelled']);

export function isTerminalTaskStatus(status: string): boolean {
	return TERMINAL.has(status as TaskStatus);
}

export function normalizeTaskStatus(status: string): TaskStatus {
	switch (status) {
		case 'pending':
		case 'todo':
			return 'todo';
		case 'in-progress':
		case 'blocked':
		case 'review':
			return 'in-progress';
		case 'done':
			return 'done';
		case 'cancelled':
			return 'cancelled';
		default:
			return 'todo';
	}
}

export function normalizeTaskCategory(value: unknown): TaskCategory | undefined {
	if (typeof value !== 'string') return undefined;
	return TASK_CATEGORIES.includes(value as TaskCategory) ? (value as TaskCategory) : undefined;
}

export function makeTaskId(): string {
	return `task-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
