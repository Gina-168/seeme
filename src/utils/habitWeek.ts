export function isHabitRecordDone(value: boolean | number | undefined): boolean {
	if (value === undefined) return false;
	if (typeof value === 'boolean') return value;
	return value > 0;
}
