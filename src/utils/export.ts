import { TASK_STATUSES, TASK_PRIORITIES } from '../modules/tasks/constants';
import { FinanceRecord, HabitRecord, TaskRecord } from '../types';
import { downloadCsv, toCsv } from './csv';
import { formatTaskDateTime, getTaskEndDate } from './taskDates';

export function habitsToCsv(records: HabitRecord[]): string {
	return toCsv(
		['日期', '习惯名称', '值', '单位'],
		records.map((r) => [r.date, r.habitName, r.value, r.unit ?? ''])
	);
}

export function tasksToCsv(tasks: TaskRecord[]): string {
	return toCsv(
		[
			'任务ID',
			'标题',
			'状态',
			'开始日期',
			'结束日期',
			'分类',
			'优先级',
			'标签',
			'父任务',
			'创建日期',
			'更新日期',
		],
		tasks.map((t) => [
			t.id,
			t.title,
			t.status,
			formatTaskDateTime(t.start, t.startTime),
			formatTaskDateTime(getTaskEndDate(t), t.endTime),
			t.category ?? '',
			t.priority ?? '',
			t.tags?.join('; ') ?? '',
			t.parent ?? '',
			t.created ?? '',
			t.updated ?? '',
		])
	);
}

export function financeToCsv(records: FinanceRecord[]): string {
	return toCsv(
		['ID', '日期', '类型', '类别', '金额', '备注'],
		records.map((r) => [
			r.id,
			r.date,
			r.type,
			r.category,
			r.amount,
			r.note ?? '',
		])
	);
}

export function exportCsvFile(content: string, basename: string): void {
	const date = new Date().toISOString().slice(0, 10);
	downloadCsv(content, `${basename}-${date}.csv`);
}

function taskStatusLabel(status: TaskRecord['status']): string {
	return TASK_STATUSES.find((item) => item.id === status)?.label ?? status;
}

function taskPriorityLabel(priority?: TaskRecord['priority']): string {
	if (!priority) return '';
	return TASK_PRIORITIES.find((item) => item.id === priority)?.label ?? priority;
}

function downloadExcelFile(content: string, filename: string): void {
	const blob = new Blob([content], { type: 'application/vnd.ms-excel;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	anchor.click();
	URL.revokeObjectURL(url);
}

export function financeToExcel(records: FinanceRecord[]): string {
	const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
	const rows = [
		excelRow(['日期', '类型', '类别', '金额', '备注']),
		...sorted.map((record) =>
			excelRow([
				record.date,
				record.type === 'income' ? '收入' : '支出',
				record.category,
				Number(record.amount.toFixed(2)),
				record.note ?? '',
			])
		),
	];
	return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="记账">
<Table>
${rows.join('\n')}
</Table>
</Worksheet>
</Workbook>`;
}

export function tasksToExcel(tasks: TaskRecord[]): string {
	const rows = [
		excelRow([
			'任务ID',
			'标题',
			'状态',
			'开始日期',
			'结束日期',
			'分类',
			'优先级',
			'标签',
			'父任务',
			'创建日期',
			'更新日期',
		]),
		...tasks.map((task) =>
			excelRow([
				task.id,
				task.title,
				taskStatusLabel(task.status),
				formatTaskDateTime(task.start, task.startTime),
				formatTaskDateTime(getTaskEndDate(task), task.endTime),
				task.category ?? '',
				taskPriorityLabel(task.priority),
				task.tags?.join('; ') ?? '',
				task.parent ?? '',
				task.created ?? '',
				task.updated ?? '',
			]),
		),
	];
	return buildExcelWorkbook('任务', rows);
}

function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function excelRow(cells: (string | number)[]): string {
	const body = cells
		.map((cell) => {
			const isNumber = typeof cell === 'number';
			const type = isNumber ? 'Number' : 'String';
			return `<Cell><Data ss:Type="${type}">${escapeXml(String(cell))}</Data></Cell>`;
		})
		.join('');
	return `<Row>${body}</Row>`;
}

function buildExcelWorkbook(sheetName: string, rows: string[]): string {
	return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="${escapeXml(sheetName)}">
<Table>
${rows.join('\n')}
</Table>
</Worksheet>
</Workbook>`;
}

export function exportFinanceExcelFile(records: FinanceRecord[]): void {
	const date = new Date().toISOString().slice(0, 10);
	const content = financeToExcel(records);
	downloadExcelFile(content, `finance-${date}.xls`);
}

export function exportTasksExcelFile(tasks: TaskRecord[]): void {
	const date = new Date().toISOString().slice(0, 10);
	const content = tasksToExcel(tasks);
	downloadExcelFile(content, `tasks-${date}.xls`);
}

export function exportTasksCsvFile(tasks: TaskRecord[]): void {
	exportCsvFile(tasksToCsv(tasks), 'tasks');
}

export async function copyTasksToClipboard(tasks: TaskRecord[]): Promise<void> {
	const text = tasksToCsv(tasks);
	if (navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(text);
		return;
	}
	const textarea = document.createElement('textarea');
	textarea.value = text;
	textarea.setAttribute('readonly', '');
	textarea.style.position = 'fixed';
	textarea.style.left = '-9999px';
	document.body.appendChild(textarea);
	textarea.select();
	document.execCommand('copy');
	document.body.removeChild(textarea);
}
