import { App, Notice } from 'obsidian';
import type SeeMePlugin from '../../main';
import { FinanceRecord, FinanceType } from '../../types';

export class FinanceManager {
	private records: FinanceRecord[] = [];

	constructor(private app: App, private plugin: SeeMePlugin) {}

	async load(): Promise<FinanceRecord[]> {
		await this.migrateFromJsonIfNeeded();

		const folder = this.normalizeFolder(this.plugin.settings.financeFolderPath);
		const files = this.app.vault.getMarkdownFiles().filter((file) => file.path.startsWith(folder));
		const parsed: FinanceRecord[] = [];

		for (const file of files) {
			const content = await this.app.vault.read(file);
			const record = this.parseMarkdownRecord(content);
			if (record) {
				parsed.push(record);
			}
		}

		this.records = parsed;
		return parsed;
	}

	async getRecords(): Promise<FinanceRecord[]> {
		if (this.records.length === 0) {
			await this.load();
		}
		return this.records;
	}

	async createRecord(input: Omit<FinanceRecord, 'id' | 'created' | 'updated'> & { id?: string }): Promise<FinanceRecord> {
		const today = new Date().toISOString().slice(0, 10);
		const record: FinanceRecord = {
			id: input.id || `fin-${Date.now()}`,
			date: input.date,
			type: input.type,
			category: input.category,
			amount: input.amount,
			note: input.note,
			created: today,
			updated: today,
		};
		await this.saveRecord(record);
		return record;
	}

	async saveRecord(record: FinanceRecord): Promise<void> {
		const folder = this.normalizeFolder(this.plugin.settings.financeFolderPath);
		if (!(await this.app.vault.adapter.exists(folder))) {
			await this.app.vault.adapter.mkdir(folder);
		}

		const updated: FinanceRecord = {
			...record,
			updated: new Date().toISOString().slice(0, 10),
			created: record.created || new Date().toISOString().slice(0, 10),
		};

		const path = `${folder}${updated.id}.md`;
		await this.app.vault.adapter.write(path, this.toMarkdown(updated));
		await this.load();
	}

	async deleteRecord(record: FinanceRecord): Promise<void> {
		const folder = this.normalizeFolder(this.plugin.settings.financeFolderPath);
		const path = `${folder}${record.id}.md`;
		if (await this.app.vault.adapter.exists(path)) {
			await this.app.vault.adapter.remove(path);
		}
		await this.load();
	}

	getTotals(records: FinanceRecord[]): { income: number; expense: number } {
		return records.reduce(
			(acc, r) => {
				if (r.type === 'income') acc.income += r.amount;
				else acc.expense += r.amount;
				return acc;
			},
			{ income: 0, expense: 0 }
		);
	}

	private async migrateFromJsonIfNeeded(): Promise<void> {
		const legacyPath = 'finance.json';
		const adapter = this.app.vault.adapter;
		if (!(await adapter.exists(legacyPath))) {
			return;
		}

		try {
			const content = await adapter.read(legacyPath);
			const parsed = JSON.parse(content);
			if (!Array.isArray(parsed) || parsed.length === 0) {
				return;
			}

			await adapter.rename(legacyPath, 'finance.json.bak');

			let migrated = 0;
			for (const item of parsed) {
				if (!item?.id || !item?.date || !item?.category) continue;
				await this.createRecord({
					id: item.id,
					date: item.date,
					type: (item.type as FinanceType) || 'expense',
					category: item.category,
					amount: Number(item.amount) || 0,
					note: item.note,
				});
				migrated += 1;
			}

			if (migrated > 0) {
				new Notice(`已从 finance.json 迁移 ${migrated} 条记账记录`);
			}
		} catch (err) {
			console.error('Finance JSON migration failed:', err);
		}
	}

	private parseMarkdownRecord(content: string): FinanceRecord | null {
		const frontmatter = this.extractFrontmatter(content);
		if (!frontmatter) return null;

		const id = this.extractYamlValue(frontmatter, 'id');
		const date = this.extractYamlValue(frontmatter, 'date');
		const category = this.extractYamlValue(frontmatter, 'category');
		const amountStr = this.extractYamlValue(frontmatter, 'amount');
		if (!id || !date || !category || !amountStr) return null;

		const amount = Number(amountStr);
		if (Number.isNaN(amount)) return null;

		return {
			id,
			date,
			type: (this.extractYamlValue(frontmatter, 'type') as FinanceType) || 'expense',
			category,
			amount,
			note: this.extractYamlValue(frontmatter, 'note') || undefined,
			created: this.extractYamlValue(frontmatter, 'created') || undefined,
			updated: this.extractYamlValue(frontmatter, 'updated') || undefined,
		};
	}

	private toMarkdown(record: FinanceRecord): string {
		const lines = ['---'];
		lines.push(`id: ${record.id}`);
		lines.push(`date: ${record.date}`);
		lines.push(`type: ${record.type}`);
		lines.push(`category: ${record.category}`);
		lines.push(`amount: ${record.amount}`);
		if (record.note) lines.push(`note: ${record.note}`);
		if (record.created) lines.push(`created: ${record.created}`);
		if (record.updated) lines.push(`updated: ${record.updated}`);
		lines.push('---');
		if (record.note) {
			lines.push('');
			lines.push(record.note);
		}
		return lines.join('\n');
	}

	private extractFrontmatter(content: string): string | null {
		const match = content.match(/^---\n([\s\S]*?)\n---/);
		return match ? (match[1] ?? null) : null;
	}

	private extractYamlValue(frontmatter: string, key: string): string | undefined {
		const regex = new RegExp(`^${key}:\\s*(.*)$`, 'm');
		const match = frontmatter.match(regex);
		return match?.[1]?.trim();
	}

	private normalizeFolder(folder: string): string {
		return folder.replace(/\\/g, '/').replace(/\/$/, '') + '/';
	}
}
