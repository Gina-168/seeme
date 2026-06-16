import { Modal, Notice } from 'obsidian';
import type SeeMePlugin from '../main';
import { HabitDefinition, HabitRecord } from '../types';

interface RowState {
	habit: HabitDefinition;
	checkbox?: HTMLInputElement;
	numberInput?: HTMLInputElement;
}

export class HabitRecordModal extends Modal {
	private rows: RowState[] = [];

	constructor(
		private plugin: SeeMePlugin,
		private date: string,
		private records: HabitRecord[],
		private onSave: (records: HabitRecord[]) => void
	) {
		super(plugin.app);
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.empty();
		this.rows = [];

		contentEl.createEl('h2', { text: `编辑 ${this.date}` });

		const list = contentEl.createDiv('htt-modal-list');
		this.plugin.settings.habits.forEach((habit) => {
			const existing = this.records.find(
				(r) => r.date === this.date && r.habitName === habit.name
			);

			const row = list.createDiv('htt-modal-row');
			row.createSpan({ text: habit.name });

			const state: RowState = { habit };

			if (habit.type === 'boolean') {
				const checkbox = row.createEl('input', { type: 'checkbox' });
				checkbox.checked = existing?.value === true;
				state.checkbox = checkbox;
			} else {
				const input = row.createEl('input', { type: 'number' });
				input.step = 'any';
				input.placeholder = habit.unit ? `数值 (${habit.unit})` : '数值';
				input.value =
					existing && typeof existing.value === 'number' ? String(existing.value) : '';
				state.numberInput = input;
			}

			this.rows.push(state);

			row.createEl('button', { text: '清除' }).addEventListener('click', () => {
				if (state.checkbox) state.checkbox.checked = false;
				if (state.numberInput) state.numberInput.value = '';
			});
		});

		const footer = contentEl.createDiv('modal-button-container');
		footer.createEl('button', { text: '保存' }).addEventListener('click', () => {
			const others = this.records.filter((r) => r.date !== this.date);
			const dayRecords: HabitRecord[] = [];

			for (const row of this.rows) {
				if (row.habit.type === 'boolean') {
					if (row.checkbox?.checked) {
						dayRecords.push({
							date: this.date,
							habitName: row.habit.name,
							value: true,
							unit: row.habit.unit,
						});
					}
					continue;
				}

				const raw = row.numberInput?.value.trim() ?? '';
				if (!raw) continue;
				const value = Number(raw);
				if (Number.isNaN(value)) {
					new Notice(`${row.habit.name} 的数值无效`);
					return;
				}
				dayRecords.push({
					date: this.date,
					habitName: row.habit.name,
					value,
					unit: row.habit.unit,
				});
			}

			this.onSave([...others, ...dayRecords]);
			this.close();
		});
		footer.createEl('button', { text: '取消' }).addEventListener('click', () => this.close());
	}

	onClose() {
		this.contentEl.empty();
	}
}
