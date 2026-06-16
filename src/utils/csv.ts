export function escapeCsvField(value: unknown): string {
	return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
	const headerLine = headers.map(escapeCsvField).join(',');
	const body = rows.map((row) => row.map(escapeCsvField).join(','));
	return [headerLine, ...body].join('\n');
}

export function downloadCsv(content: string, filename: string): void {
	const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	anchor.click();
	URL.revokeObjectURL(url);
}
