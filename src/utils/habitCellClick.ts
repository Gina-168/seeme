import { App, Notice } from 'obsidian';
import { HabitManager } from '../modules/habit/manager';
import { HabitDefinition } from '../types';
import { HabitNumericModal } from '../views/habitNumericModal';
import { isHabitRecordDone } from './habitWeek';

function formatNumericModalTitle(habitName: string, date: string): string {
	const [, month, day] = date.split('-');
	const shortDate = month && day ? `${month}-${day}` : date;
	return `「${habitName}」${shortDate}`;
}

export function handleHabitDayClick(
	app: App,
	manager: HabitManager,
	habit: HabitDefinition,
	date: string,
	recordValue: boolean | number | undefined,
	onRecordsChange: () => Promise<void>
): void {
	const done = isHabitRecordDone(recordValue);

	if (habit.type === 'numeric') {
		new HabitNumericModal(
			app,
			formatNumericModalTitle(habit.name, date),
			typeof recordValue === 'number' ? recordValue : (habit.defaultValue ?? 0),
			async (value) => {
				if (value <= 0) {
					await manager.deleteRecord(date, habit.name);
				} else {
					await manager.upsertRecord({
						date,
						habitName: habit.name,
						value,
						unit: habit.unit,
					});
				}
				new Notice('已保存');
				await onRecordsChange();
			}
		).open();
		return;
	}

	void (async () => {
		if (done) {
			await manager.deleteRecord(date, habit.name);
		} else {
			await manager.upsertRecord({
				date,
				habitName: habit.name,
				value: true,
				unit: habit.unit,
			});
		}
		await onRecordsChange();
	})();
}
