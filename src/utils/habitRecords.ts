import { Notice } from 'obsidian';
import type SeeMePlugin from '../main';
import { HabitManager } from '../modules/habit/manager';
import { getHabitDataFilePath } from './habitPaths';

/** 从当前设置路径读取 habit-data.json（不创建空文件） */
export async function loadHabitRecordsFromSettings(plugin: SeeMePlugin) {
	const manager = new HabitManager(plugin);
	const records = await manager.getAllRecords();
	const path = getHabitDataFilePath(plugin.settings.habitFolderPath);
	return { records, path };
}

export async function notifyHabitRecordsLoaded(plugin: SeeMePlugin): Promise<void> {
	const { records, path } = await loadHabitRecordsFromSettings(plugin);
	plugin.app.workspace.trigger('seeme:habit-records-changed');
	if (records.length > 0) {
		new Notice(`已读取 ${records.length} 条习惯打卡记录（${path}）`);
	}
}
