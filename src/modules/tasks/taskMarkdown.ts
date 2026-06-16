import { parseYaml } from 'obsidian';
import type { TaskPriority, TaskRecord, TaskStatus } from '../../types';
import {
	LEGACY_TASK_KEY,
	normalizeTaskCategory,
	normalizeTaskStatus,
	SEEME_TASK_KEY,
} from './constants';

function parseFrontmatter(content: string): {
	frontmatter: Record<string, unknown> | null;
	body: string;
} {
	if (!content.startsWith('---')) return { frontmatter: null, body: content };
	const end = content.indexOf('\n---', 4);
	if (end === -1) return { frontmatter: null, body: content };
	const raw = content.slice(4, end);
	const body = content.slice(end + 4).trim();
	try {
		return { frontmatter: parseYaml(raw) as Record<string, unknown>, body };
	} catch {
		return { frontmatter: null, body: content };
	}
}

function yamlString(value: string): string {
	const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
	return `"${escaped}"`;
}

function normalizePriority(value: unknown): TaskPriority | undefined {
	if (value === 'low' || value === 'medium' || value === 'high') return value;
	if (value === 'critical') return 'high';
	return undefined;
}

function readTags(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value.map((v) => String(v)).filter(Boolean);
}

function readDateField(value: unknown): string | undefined {
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function readTimeField(value: unknown): string | undefined {
	if (typeof value !== 'string' || !value.trim()) return undefined;
	const trimmed = value.trim();
	return /^\d{1,2}:\d{2}$/.test(trimmed) ? trimmed : undefined;
}

function isTaskFile(frontmatter: Record<string, unknown>): boolean {
	return (
		frontmatter[SEEME_TASK_KEY] === true ||
		frontmatter[LEGACY_TASK_KEY] === true ||
		frontmatter['pm-task'] === true
	);
}

export function parseTaskMarkdown(content: string, filePath: string): TaskRecord | null {
	const { frontmatter, body } = parseFrontmatter(content);
	if (!frontmatter || !isTaskFile(frontmatter)) return null;

	const id = String(frontmatter.id ?? '').trim();
	const title = String(frontmatter.title ?? '').trim();
	if (!id || !title) return null;

	const parentRaw = frontmatter.parent ?? frontmatter.parentId;
	const parent =
		typeof parentRaw === 'string' && parentRaw.trim() ? parentRaw.trim() : undefined;

	const end = readDateField(frontmatter.end) ?? readDateField(frontmatter.due);

	return {
		id,
		title,
		status: normalizeTaskStatus(String(frontmatter.status ?? 'todo')) as TaskStatus,
		start: readDateField(frontmatter.start),
		startTime: readTimeField(frontmatter.startTime),
		end,
		endTime: readTimeField(frontmatter.endTime),
		due: end,
		priority: normalizePriority(frontmatter.priority),
		category: normalizeTaskCategory(frontmatter.category),
		tags: readTags(frontmatter.tags),
		parent,
		filePath,
		description: body || undefined,
		created: typeof frontmatter.created === 'string' ? frontmatter.created : undefined,
		updated: typeof frontmatter.updated === 'string' ? frontmatter.updated : undefined,
	};
}

export function serializeTaskMarkdown(task: TaskRecord): string {
	const end = task.end ?? task.due;
	const lines = ['---'];
	lines.push(`${SEEME_TASK_KEY}: true`);
	lines.push(`id: ${task.id}`);
	lines.push(`title: ${yamlString(task.title)}`);
	lines.push(`status: ${task.status}`);
	if (task.start) lines.push(`start: ${task.start}`);
	if (task.startTime) lines.push(`startTime: ${task.startTime}`);
	if (end) {
		lines.push(`end: ${end}`);
		lines.push(`due: ${end}`);
	}
	if (task.endTime) lines.push(`endTime: ${task.endTime}`);
	if (task.priority) lines.push(`priority: ${task.priority}`);
	if (task.category) lines.push(`category: ${yamlString(task.category)}`);
	if (task.tags && task.tags.length > 0) {
		lines.push(`tags: [${task.tags.map((t) => JSON.stringify(t)).join(', ')}]`);
	}
	if (task.parent) lines.push(`parent: ${task.parent}`);
	if (task.created) lines.push(`created: ${task.created}`);
	if (task.updated) lines.push(`updated: ${task.updated}`);
	lines.push('---');
	if (task.description?.trim()) {
		lines.push('', task.description.trim());
	}
	return lines.join('\n');
}
