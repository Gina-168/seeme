import { TASK_CATEGORIES } from '../modules/tasks/constants';
import {
	DEFAULT_SETTINGS,
	type TaskCategory,
	type TaskCategoryColorEntry,
	type TaskCategoryColorKey,
	type TaskCategoryColorSettings,
} from '../types';

export type { TaskCategoryColorEntry, TaskCategoryColorKey, TaskCategoryColorSettings } from '../types';

/** Summer-soft palette defaults (hex). */
export const DEFAULT_TASK_CATEGORY_COLORS: TaskCategoryColorSettings =
	structuredClone(DEFAULT_SETTINGS.taskCategoryColors);

export const TASK_CATEGORY_COLOR_OPTIONS: { key: TaskCategoryColorKey; label: string }[] = [
	{ key: 'default', label: '未分类' },
	...TASK_CATEGORIES.map((category) => ({ key: category, label: category })),
];

const CHIP_SLUG: Record<TaskCategoryColorKey, string> = {
	default: 'default',
	生活: 'life',
	休闲: 'leisure',
	健康: 'health',
	学习: 'study',
	工作: 'work',
};

function colorKeyToSlug(key: TaskCategoryColorKey): string {
	return CHIP_SLUG[key];
}

export function mergeTaskCategoryColors(
	partial?: Partial<TaskCategoryColorSettings>,
): TaskCategoryColorSettings {
	const merged = { ...DEFAULT_TASK_CATEGORY_COLORS };
	for (const { key } of TASK_CATEGORY_COLOR_OPTIONS) {
		const entry = partial?.[key];
		if (!entry) continue;
		merged[key] = {
			background: entry.background?.trim() || merged[key].background,
			color: entry.color?.trim() || merged[key].color,
		};
	}
	return merged;
}

export function getTaskCategoryChipColors(
	settings: Partial<TaskCategoryColorSettings> | undefined,
	category?: TaskCategory,
): TaskCategoryColorEntry {
	const colors = mergeTaskCategoryColors(settings);
	const key: TaskCategoryColorKey = category ?? 'default';
	return colors[key] ?? colors.default;
}

export function applyTaskCategoryColorVars(
	colors: TaskCategoryColorSettings,
	root: HTMLElement = document.body,
): void {
	for (const { key } of TASK_CATEGORY_COLOR_OPTIONS) {
		const slug = colorKeyToSlug(key);
		const entry = colors[key];
		root.style.setProperty(`--seeme-task-cat-${slug}-bg`, entry.background);
		root.style.setProperty(`--seeme-task-cat-${slug}-fg`, entry.color);
	}
}

export function clearTaskCategoryColorVars(root: HTMLElement = document.body): void {
	for (const { key } of TASK_CATEGORY_COLOR_OPTIONS) {
		const slug = colorKeyToSlug(key);
		root.style.removeProperty(`--seeme-task-cat-${slug}-bg`);
		root.style.removeProperty(`--seeme-task-cat-${slug}-fg`);
	}
}

/** Normalize color for Obsidian color picker (#RRGGBB). */
export function normalizeHexColor(value: string, fallback: string): string {
	const trimmed = value.trim();
	if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
	if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
		const r = trimmed[1]!;
		const g = trimmed[2]!;
		const b = trimmed[3]!;
		return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
	}
	return normalizeHexColor(fallback, '#888888');
}
