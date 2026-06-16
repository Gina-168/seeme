export const HABIT_DATA_FILENAME = 'habit-data.json';

/** 习惯打卡 JSON 所在文件夹，空字符串表示库根目录 */
export function normalizeHabitFolder(folder: string): string {
	const trimmed = folder.trim().replace(/\\/g, '/');
	if (!trimmed) return '';
	return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

export function getHabitDataFilePath(folderPath: string): string {
	return `${normalizeHabitFolder(folderPath)}${HABIT_DATA_FILENAME}`;
}

/** 从旧版 habitDataPath（文件路径）推断文件夹 */
export function habitFolderFromLegacyDataPath(legacyPath: string): string {
	const normalized = legacyPath.trim().replace(/\\/g, '/');
	if (!normalized) return '';
	if (!normalized.endsWith('.json')) {
		return normalizeHabitFolder(normalized);
	}
	const slash = normalized.lastIndexOf('/');
	if (slash < 0) return '';
	return normalized.slice(0, slash + 1);
}
