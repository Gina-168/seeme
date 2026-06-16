import type { TaskTableSortColumn } from './taskDates';

export type KanbanCardFieldKey = Exclude<TaskTableSortColumn, 'title'>;

export type KanbanCardFieldVisibility = Record<KanbanCardFieldKey, boolean>;

export const KANBAN_CARD_FIELD_ORDER: KanbanCardFieldKey[] = [
	'status',
	'start',
	'end',
	'category',
	'priority',
	'tags',
];

export const DEFAULT_KANBAN_CARD_VISIBILITY: KanbanCardFieldVisibility = {
	status: true,
	start: true,
	end: true,
	tags: true,
	category: true,
	priority: true,
};

export type KanbanGroupByKey = TaskTableSortColumn;

export const KANBAN_GROUP_BY_OPTIONS: KanbanGroupByKey[] = [
	'title',
	'start',
	'end',
	'tags',
	'category',
	'priority',
	'status',
];

export const DEFAULT_KANBAN_GROUP_BY: KanbanGroupByKey = 'status';

const GROUP_BY_STORAGE_KEY = 'seeme-kanban-group-by';

export function loadKanbanGroupBy(): KanbanGroupByKey {
	try {
		const raw = localStorage.getItem(GROUP_BY_STORAGE_KEY);
		if (!raw) return DEFAULT_KANBAN_GROUP_BY;
		if (KANBAN_GROUP_BY_OPTIONS.includes(raw as KanbanGroupByKey)) {
			return raw as KanbanGroupByKey;
		}
		return DEFAULT_KANBAN_GROUP_BY;
	} catch {
		return DEFAULT_KANBAN_GROUP_BY;
	}
}

export function saveKanbanGroupBy(groupBy: KanbanGroupByKey): void {
	localStorage.setItem(GROUP_BY_STORAGE_KEY, groupBy);
}

const STORAGE_KEY = 'seeme-kanban-card-visibility';

export function loadKanbanCardVisibility(): KanbanCardFieldVisibility {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { ...DEFAULT_KANBAN_CARD_VISIBILITY };
		const parsed = JSON.parse(raw) as Partial<KanbanCardFieldVisibility>;
		return {
			...DEFAULT_KANBAN_CARD_VISIBILITY,
			...parsed,
		};
	} catch {
		return { ...DEFAULT_KANBAN_CARD_VISIBILITY };
	}
}

export function saveKanbanCardVisibility(visibility: KanbanCardFieldVisibility): void {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(visibility));
}
