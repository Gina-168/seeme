import { App, TFolder, prepareFuzzySearch } from 'obsidian';

/** 收集库内所有文件夹路径（含根目录，统一以 / 结尾，根为 `/`） */
export function collectVaultFolderPaths(app: App): string[] {
	const paths = new Set<string>();

	const addFolder = (folder: TFolder) => {
		paths.add(folder.path === '' ? '/' : `${folder.path}/`);
	};

	const walk = (folder: TFolder) => {
		addFolder(folder);
		for (const child of folder.children) {
			if (child instanceof TFolder) walk(child);
		}
	};

	walk(app.vault.getRoot());

	for (const file of app.vault.getAllLoadedFiles()) {
		if (file instanceof TFolder) addFolder(file);
	}

	return Array.from(paths).sort((a, b) => a.localeCompare(b));
}

export function formatFolderPathLabel(path: string): string {
	return path === '/' ? '库根目录 /' : path;
}

export function folderPathFromPicker(path: string): string {
	return path === '/' ? '' : path;
}

export function filterFolderPaths(paths: string[], query: string, limit = 50): string[] {
	const trimmed = query.trim();
	if (!trimmed) return paths.slice(0, limit);

	const fuzzy = prepareFuzzySearch(trimmed);
	const scored: Array<{ path: string; score: number }> = [];

	for (const path of paths) {
		const match = fuzzy(path);
		if (match) scored.push({ path, score: match.score });
	}

	scored.sort((a, b) => b.score - a.score);
	return scored.slice(0, limit).map((entry) => entry.path);
}

/** 任务/记账文件夹：非空且以 / 结尾 */
export function normalizeTrailingSlashFolder(folder: string): string {
	const trimmed = folder.trim().replace(/\\/g, '/');
	if (!trimmed) return '';
	return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}
