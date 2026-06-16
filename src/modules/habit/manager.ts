import { HabitRecord } from '../../types';
import { createHabitStore } from '../../utils/jsonStore';
import type SeeMePlugin from '../../main';

export class HabitManager {
	private readonly store;

	constructor(private plugin: SeeMePlugin) {
		this.store = createHabitStore(plugin);
	}

	async getAllRecords(): Promise<HabitRecord[]> {
		try {
			const data = await this.store.read();
			return Array.isArray(data) ? data : [];
		} catch {
			return [];
		}
	}

	async saveAllRecords(list: HabitRecord[]): Promise<void> {
		await this.store.write(list);
	}

	async upsertRecord(record: HabitRecord): Promise<void> {
		const list = await this.getAllRecords();
		const index = list.findIndex(
			(r) => r.date === record.date && r.habitName === record.habitName
		);
		if (index >= 0) {
			list[index] = record;
		} else {
			list.push(record);
		}
		await this.saveAllRecords(list);
	}

	async deleteRecord(date: string, habitName: string): Promise<void> {
		const list = await this.getAllRecords();
		await this.saveAllRecords(
			list.filter((r) => !(r.date === date && r.habitName === habitName))
		);
	}

	getTodayRecord(records: HabitRecord[], habitName: string): HabitRecord | undefined {
		const today = this.toDateString(new Date());
		return records.find((r) => r.date === today && r.habitName === habitName);
	}

	toDateString(date: Date): string {
		const y = date.getFullYear();
		const m = String(date.getMonth() + 1).padStart(2, '0');
		const d = String(date.getDate()).padStart(2, '0');
		return `${y}-${m}-${d}`;
	}
}
