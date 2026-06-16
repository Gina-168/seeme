import { App, Notice, TFile, normalizePath } from 'obsidian';
import type SeeMePlugin from '../../main';
import type { TaskRecord, TaskStatus } from '../../types';
import { makeTaskId, normalizeTaskStatus, DEFAULT_TASK_PRIORITY } from './constants';
import { parseTaskMarkdown, serializeTaskMarkdown } from './taskMarkdown';

export class TaskManager {
	private tasks: TaskRecord[] = [];

	constructor(
		private app: App,
		private plugin: SeeMePlugin
	) {}

	private taskFolder(): string {
		return normalizePath(this.plugin.settings.taskFolderPath.replace(/\/$/, '')) + '/';
	}

	async load(): Promise<TaskRecord[]> {
		const folder = this.taskFolder();
		if (!(await this.app.vault.adapter.exists(folder.replace(/\/$/, '')))) {
			this.tasks = [];
			return [];
		}

		const parsed: TaskRecord[] = [];
		for (const file of this.app.vault.getMarkdownFiles()) {
			if (!file.path.startsWith(folder)) continue;
			const content = await this.app.vault.read(file);
			const task = parseTaskMarkdown(content, file.path);
			if (task) parsed.push(task);
		}

		this.tasks = parsed;
		return parsed;
	}

	async getTasks(): Promise<TaskRecord[]> {
		return this.load();
	}

	private notifyTasksChanged(): void {
		this.plugin.app.workspace.trigger('seeme:tasks-changed');
	}

	private async writeTaskFile(path: string, content: string): Promise<void> {
		const normalized = normalizePath(path);
		const existing = this.app.vault.getAbstractFileByPath(normalized);
		if (existing instanceof TFile) {
			await this.app.vault.modify(existing, content);
			return;
		}
		await this.app.vault.create(normalized, content);
	}

	getChildren(parentId: string): TaskRecord[] {
		return this.tasks.filter((task) => task.parent === parentId);
	}

	getSubtaskProgress(parentId: string): { completed: number; total: number } {
		const children = this.getChildren(parentId);
		return {
			total: children.length,
			completed: children.filter((child) => child.status === 'done').length,
		};
	}

	hasChildren(taskId: string): boolean {
		return this.tasks.some((task) => task.parent === taskId);
	}

	private taskPath(id: string): string {
		return `${this.taskFolder()}${id}.md`;
	}

	async saveTask(task: TaskRecord): Promise<void> {
		const folder = this.taskFolder();
		const dir = folder.replace(/\/$/, '');
		if (!(await this.app.vault.adapter.exists(dir))) {
			await this.app.vault.createFolder(dir);
		}

		const today = new Date().toISOString().slice(0, 10);
		const updated: TaskRecord = {
			...task,
			status: normalizeTaskStatus(task.status) as TaskStatus,
			created: task.created || today,
			updated: today,
		};

		await this.writeTaskFile(this.taskPath(updated.id), serializeTaskMarkdown(updated));
		await this.load();
		this.notifyTasksChanged();
	}

	async createTask(
		input: Omit<TaskRecord, 'id' | 'created' | 'updated' | 'filePath'> & { id?: string }
	): Promise<TaskRecord> {
		const today = new Date().toISOString().slice(0, 10);
		const end = input.end ?? input.due;
		const task: TaskRecord = {
			id: input.id || makeTaskId(),
			title: input.title,
			status: normalizeTaskStatus(input.status || 'todo') as TaskStatus,
			start: input.start,
			startTime: input.startTime,
			end,
			endTime: input.endTime,
			due: end,
			priority: input.priority ?? DEFAULT_TASK_PRIORITY,
			category: input.category,
			tags: input.tags || [],
			parent: input.parent,
			description: input.description,
			created: today,
			updated: today,
		};

		await this.saveTask(task);
		if (task.parent) await this.syncParentStatus(task.parent);
		return task;
	}

	async updateStatus(task: TaskRecord, status: TaskStatus): Promise<void> {
		await this.saveTask({ ...task, status: normalizeTaskStatus(status) as TaskStatus });
		if (task.parent) await this.syncParentStatus(task.parent);
	}

	async deleteTask(task: TaskRecord): Promise<void> {
		const path = normalizePath(this.taskPath(task.id));
		const parentId = task.parent;
		const file = this.app.vault.getAbstractFileByPath(path);
		if (file instanceof TFile) {
			await this.app.vault.delete(file);
		}
		await this.load();
		if (parentId) await this.syncParentStatus(parentId);
		this.notifyTasksChanged();
	}

	async addSubtask(
		parentId: string,
		subtask: Omit<TaskRecord, 'id' | 'created' | 'updated' | 'filePath' | 'parent'> & {
			id?: string;
		}
	): Promise<TaskRecord | null> {
		const parent = this.tasks.find((t) => t.id === parentId);
		if (!parent) {
			new Notice('父任务不存在');
			return null;
		}
		return this.createTask({
			...subtask,
			title: subtask.title,
			parent: parentId,
			status: subtask.status || 'todo',
		});
	}

	private async syncParentStatus(parentId: string): Promise<void> {
		const parent = this.tasks.find((t) => t.id === parentId);
		if (!parent) return;

		const { completed, total } = this.getSubtaskProgress(parentId);
		if (total === 0) return;

		const status: TaskStatus = completed >= total ? 'done' : 'todo';
		if (parent.status === status) return;
		await this.saveTask({ ...parent, status });
	}
}

