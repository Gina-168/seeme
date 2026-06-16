import { App, Notice, TFile, normalizePath } from 'obsidian';
import type SeeMePlugin from '../../main';
import { TaskManager } from './manager';
import { parseTaskMarkdown, serializeTaskMarkdown } from './taskMarkdown';

/** ? pm-task ???? tasks/???? seeme-task ?? */
export async function migratePmTasksIfNeeded(app: App, plugin: SeeMePlugin): Promise<void> {
	const folder = normalizePath(plugin.settings.taskFolderPath.replace(/\/$/, ''));
	if (!(await app.vault.adapter.exists(folder))) {
		await app.vault.createFolder(folder);
	}

	const candidates: TFile[] = [];
	for (const file of app.vault.getMarkdownFiles()) {
		if (!file.path.includes('_tasks/')) continue;
		const head = (await app.vault.read(file)).slice(0, 500);
		if (/pm-task:\s*true/m.test(head)) candidates.push(file);
	}

	if (candidates.length === 0) return;

	const idMap = new Map<string, string>();

	for (const file of candidates) {
		const content = await app.vault.read(file);
		const parsed = parseTaskMarkdown(content, file.path);
		if (!parsed) continue;

		const targetPath = `${folder}/${parsed.id}.md`;
		if (await app.vault.adapter.exists(targetPath)) {
			idMap.set(parsed.id, parsed.id);
			continue;
		}

		await app.vault.create(targetPath, serializeTaskMarkdown({ ...parsed, parent: undefined }));
		idMap.set(parsed.id, parsed.id);
	}

	for (const file of candidates) {
		const content = await app.vault.read(file);
		const parsed = parseTaskMarkdown(content, file.path);
		if (!parsed?.parent) continue;
		const newParent = idMap.get(parsed.parent);
		if (!newParent) continue;

		const targetPath = `${folder}/${parsed.id}.md`;
		const existing = app.vault.getAbstractFileByPath(targetPath);
		if (!(existing instanceof TFile)) continue;

		const updated = parseTaskMarkdown(await app.vault.read(existing), targetPath);
		if (!updated) continue;
		await app.vault.modify(existing, serializeTaskMarkdown({ ...updated, parent: newParent }));
	}

	for (const file of candidates) {
		await app.fileManager.trashFile(file);
	}

	const manager = new TaskManager(app, plugin);
	await manager.load();
	new Notice(`?? ${candidates.length} ? PM ????? ${folder}/`);

	const data = (await plugin.loadData()) as Record<string, unknown> | null;
	if (data) {
		delete data.projectsFolder;
		delete data.activeProjectId;
		await plugin.saveData({ ...data, ...plugin.settings });
	}
}
