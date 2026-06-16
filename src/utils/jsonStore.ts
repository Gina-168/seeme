import { TFile, normalizePath } from 'obsidian';
import SeeMePlugin from '../main';
import { getHabitDataFilePath } from './habitPaths';
import { HabitRecord } from '../types';

export class JsonFileStore<T> {
    private getPath: () => string;

	constructor(
		private plugin: SeeMePlugin,
		private defaultPath: string,
        private defaultData: T,
        getPath?: () => string
    ) {
        this.getPath = getPath ?? (() => this.defaultPath);
	}

    private get path(): string {
        return this.getPath();
    }

	async read(): Promise<T> {
		const path = this.path;
		try {
			if (!(await this.plugin.app.vault.adapter.exists(path))) {
				return this.defaultData;
			}

			const content = await this.plugin.app.vault.adapter.read(path);
			if (!content.trim()) {
				return this.defaultData;
			}

			return JSON.parse(content) as T;
		} catch (error) {
			console.error(`Failed to read ${path}:`, error);
			return this.defaultData;
		}
	}

	async write(data: T): Promise<void> {
		const path = normalizePath(this.path);
		const content = JSON.stringify(data, null, 2);
		const dir = path.split('/').slice(0, -1).filter(Boolean).join('/');
		if (dir && !(await this.plugin.app.vault.adapter.exists(dir))) {
			await this.plugin.app.vault.createFolder(dir);
		}

		const existing = this.plugin.app.vault.getAbstractFileByPath(path);
		if (existing instanceof TFile) {
			await this.plugin.app.vault.modify(existing, content);
		} else {
			await this.plugin.app.vault.create(path, content);
		}
		this.plugin.app.workspace.trigger('seeme:habit-records-changed');
	}
}

export function createHabitStore(plugin: SeeMePlugin) {
    return new JsonFileStore<HabitRecord[]>(plugin, 'habit-data.json', [], () =>
        getHabitDataFilePath(plugin.settings.habitFolderPath),
    );
}

