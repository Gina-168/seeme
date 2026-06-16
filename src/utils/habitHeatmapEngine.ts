import { HabitDefinition, HabitRecord, HeatmapViewType } from '../types';
import { HabitThemeColors } from './habitColors';
import { formatDateKey, getMonthDays } from './date';

export interface MonthMarker {
	firstCol: number;
	lastCol: number;
	label: string;
}

export interface HeatmapLayout {
	dates: string[];
	columns: number;
	cellSize: number;
	gap: number;
	startX: number;
	startY: number;
	inCurrentMonth: boolean[];
	contentWidth?: number;
	contentHeight?: number;
	monthMarkers?: MonthMarker[];
}

export const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];
export const YEAR_WEEKDAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const YEAR_CELL = 13;
const YEAR_GAP = 3;
const YEAR_LABEL_LEFT = 40;
const YEAR_HEADER_TOP = 16;

function yearCellRadius(cellSize: number): number {
	return Math.max(2, Math.round(cellSize * 0.28));
}

/** 周 / 月 / 年视图统一画布高度，避免切换时布局跳动或被遮挡 */
export const HEATMAP_VIEW_HEIGHT = 200;

export function formatHabitValue(value: boolean | number, unit?: string): string {
	if (typeof value === 'boolean') return value ? '已完成' : '未完成';
	return `${value}${unit ?? ''}`;
}

export function toDateString(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

function mondayIndex(date: Date): number {
	return (date.getDay() + 6) % 7;
}

function buildYearGrid(year: number): {
	dates: string[];
	inYear: boolean[];
	columns: number;
	monthMarkers: MonthMarker[];
} {
	const jan1 = new Date(year, 0, 1);
	const dec31 = new Date(year, 11, 31);

	const firstMonday = new Date(jan1);
	firstMonday.setDate(jan1.getDate() - mondayIndex(jan1));

	const lastSunday = new Date(dec31);
	lastSunday.setDate(dec31.getDate() + (6 - mondayIndex(dec31)));

	const msPerWeek = 7 * 86_400_000;
	const columns =
		Math.round((lastSunday.getTime() - firstMonday.getTime()) / msPerWeek) + 1;

	const dates: string[] = [];
	const inYear: boolean[] = [];

	for (let row = 0; row < 7; row++) {
		for (let col = 0; col < columns; col++) {
			const d = new Date(firstMonday);
			d.setDate(firstMonday.getDate() + col * 7 + row);
			dates.push(formatDateKey(d));
			inYear.push(d.getFullYear() === year);
		}
	}

	const monthMarkers: MonthMarker[] = [];

	for (let month = 1; month <= 12; month++) {
		let firstCol: number | null = null;
		let lastCol: number | null = null;

		for (let index = 0; index < dates.length; index++) {
			if (!inYear[index]) continue;
			const dateStr = dates[index]!;
			const [y, m] = dateStr.split('-').map(Number);
			if (y !== year || m !== month) continue;
			const col = index % columns;
			if (firstCol === null) firstCol = col;
			lastCol = col;
		}

		if (firstCol !== null && lastCol !== null) {
			monthMarkers.push({ firstCol, lastCol, label: `${month}月` });
		}
	}

	return { dates, inYear, columns, monthMarkers };
}

export function buildHeatmapLayout(
	view: HeatmapViewType,
	canvasWidth: number,
	habit: HabitDefinition,
	records: HabitRecord[],
	options?: { viewYear?: number; touchFriendly?: boolean }
): HeatmapLayout {
	const today = new Date();
	const monthPrefix = formatDateKey(today).slice(0, 7);

	if (view === 'month') {
		const days = getMonthDays(today);
		const dates = days.map(formatDateKey);
		const columns = 7;
		const gap = 4;
		const maxCellFromWidth = Math.floor((canvasWidth - (columns - 1) * gap) / columns);
		const cellSize = options?.touchFriendly
			? Math.min(44, Math.max(28, maxCellFromWidth))
			: 22;
		const totalWidth = columns * cellSize + (columns - 1) * gap;
		return {
			dates,
			columns,
			cellSize,
			gap,
			startX: Math.max(0, canvasWidth / 2 - totalWidth / 2),
			startY: 28,
			inCurrentMonth: dates.map((d) => d.startsWith(monthPrefix)),
			contentHeight: HEATMAP_VIEW_HEIGHT,
		};
	}

	void habit;
	void records;

	const year = options?.viewYear ?? today.getFullYear();
	const { dates, inYear, columns, monthMarkers } = buildYearGrid(year);
	const cellSize = YEAR_CELL;
	const gap = YEAR_GAP;
	const gridWidth = columns * cellSize + (columns - 1) * gap;
	const gridHeight = 7 * cellSize + 6 * gap;
	// Tight fit: month labels + grid + stroke on bottom row — no trailing gap
	const contentHeight = YEAR_HEADER_TOP + gridHeight + 2;

	return {
		dates,
		columns,
		cellSize,
		gap,
		startX: YEAR_LABEL_LEFT,
		startY: YEAR_HEADER_TOP,
		inCurrentMonth: inYear,
		contentWidth: YEAR_LABEL_LEFT + gridWidth + 8,
		contentHeight,
		monthMarkers,
	};
}

function getRecordColor(
	colors: HabitThemeColors,
	habit: HabitDefinition,
	record: HabitRecord | undefined,
	allRecords: HabitRecord[],
	view: HeatmapViewType
): string {
	if (!record) return view === 'year' ? colors.yearEmpty : colors.empty;
	if (habit.type === 'boolean') {
		if (!record.value) return view === 'year' ? colors.yearEmpty : colors.empty;
		return view === 'year' ? colors.booleanDoneSoft() : colors.booleanDone();
	}

	const value = typeof record.value === 'number' ? record.value : 0;
	const numericValues = allRecords
		.map((r) => r.value)
		.filter((v): v is number => typeof v === 'number');
	const historicalMax = numericValues.length > 0 ? Math.max(...numericValues) : 0;
	const target = habit.targetValue ?? (historicalMax > 0 ? historicalMax : 1);
	return colors.numericDone(value / target);
}

function buildColorMap(
	colors: HabitThemeColors,
	habit: HabitDefinition,
	layout: HeatmapLayout,
	habitRecords: HabitRecord[],
	view: HeatmapViewType
): Map<string, string> {
	const map = new Map<string, string>();
	layout.dates.forEach((dateStr) => {
		const record = habitRecords.find((r) => r.date === dateStr);
		map.set(dateStr, getRecordColor(colors, habit, record, habitRecords, view));
	});
	return map;
}

function drawWeekdayHeader(ctx: CanvasRenderingContext2D, layout: HeatmapLayout, colors: HabitThemeColors) {
	ctx.fillStyle = colors.textMuted;
	ctx.font = '11px sans-serif';
	ctx.textAlign = 'center';
	WEEKDAY_LABELS.forEach((label, i) => {
		const x = layout.startX + i * (layout.cellSize + layout.gap) + layout.cellSize / 2;
		ctx.fillText(label, x, 16);
	});
}

function drawYearMonthLabels(
	ctx: CanvasRenderingContext2D,
	layout: HeatmapLayout,
	colors: HabitThemeColors
) {
	if (!layout.monthMarkers) return;
	ctx.fillStyle = colors.yearLabel;
	ctx.font = '10px sans-serif';
	ctx.textAlign = 'center';
	const step = layout.cellSize + layout.gap;
	for (const marker of layout.monthMarkers) {
		const left = layout.startX + marker.firstCol * step;
		const right = layout.startX + marker.lastCol * step + layout.cellSize;
		ctx.fillText(marker.label, (left + right) / 2, 12);
	}
}

function drawYearWeekdayLabels(
	ctx: CanvasRenderingContext2D,
	layout: HeatmapLayout,
	colors: HabitThemeColors
) {
	ctx.fillStyle = colors.yearLabel;
	ctx.font = '10px sans-serif';
	ctx.textAlign = 'right';
	YEAR_WEEKDAY_LABELS.forEach((label, row) => {
		const y = layout.startY + row * (layout.cellSize + layout.gap) + layout.cellSize / 2 + 3;
		ctx.fillText(label, layout.startX - 8, y);
	});
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

export interface HeatmapPointerCoords {
	clientX: number;
	clientY: number;
}

export function hitTestHeatmapCell(
	coords: HeatmapPointerCoords,
	canvas: HTMLCanvasElement,
	layout: HeatmapLayout,
	logicalWidth: number,
	logicalHeight: number
): { date: string; index: number; localX: number; localY: number } | null {
	const rect = canvas.getBoundingClientRect();
	if (rect.width <= 0 || rect.height <= 0) return null;

	// Map display pixels → canvas logical coords (handles any CSS scaling)
	const localX = ((coords.clientX - rect.left) / rect.width) * logicalWidth;
	const localY = ((coords.clientY - rect.top) / rect.height) * logicalHeight;

	const step = layout.cellSize + layout.gap;
	const relX = localX - layout.startX;
	const relY = localY - layout.startY;
	if (relX < 0 || relY < 0) return null;

	const col = Math.floor(relX / step);
	const row = Math.floor(relY / step);
	if (col < 0 || row < 0 || col >= layout.columns || row >= 7) return null;

	const inCellX = relX - col * step;
	const inCellY = relY - row * step;
	if (inCellX > layout.cellSize || inCellY > layout.cellSize) return null;

	const index = row * layout.columns + col;
	const date = layout.dates[index];
	if (!date) return null;
	return { date, index, localX, localY };
}

export interface HeatmapDrawHandlers {
	onHover: (hit: { date: string; index: number; localX: number; localY: number } | null) => void;
	onCellClick: (date: string) => void;
}

export function drawHabitHeatmap(
	canvas: HTMLCanvasElement,
	colors: HabitThemeColors,
	habit: HabitDefinition,
	records: HabitRecord[],
	view: HeatmapViewType,
	handlers: HeatmapDrawHandlers,
	options?: { viewYear?: number; touchFriendly?: boolean; preferTouch?: boolean }
): HeatmapLayout {
	const ctx = canvas.getContext('2d');
	const cssWidth = canvas.clientWidth || 300;

	const layout = buildHeatmapLayout(view, cssWidth, habit, records, options);
	const drawWidth = layout.contentWidth ?? cssWidth;
	const drawHeight = layout.contentHeight ?? HEATMAP_VIEW_HEIGHT;

	if (!ctx) return layout;

	const dpr = window.devicePixelRatio || 1;
	canvas.width = Math.floor(drawWidth * dpr);
	canvas.height = Math.floor(drawHeight * dpr);
	canvas.style.width = `${drawWidth}px`;
	canvas.style.height = `${drawHeight}px`;
	canvas.style.maxWidth = 'none';
	canvas.style.minWidth = '0';
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, drawWidth, drawHeight);

	const habitRecords = records.filter((r) => r.habitName === habit.name);
	const today = toDateString(new Date());
	const colorMap = buildColorMap(colors, habit, layout, habitRecords, view);
	const cellRadius = view === 'year' ? yearCellRadius(layout.cellSize) : 2;

	if (view === 'month') {
		drawWeekdayHeader(ctx, layout, colors);
	}
	if (view === 'year') {
		drawYearMonthLabels(ctx, layout, colors);
		drawYearWeekdayLabels(ctx, layout, colors);
	}

	layout.dates.forEach((date, index) => {
		const inRange = layout.inCurrentMonth[index] ?? true;
		if (!inRange) return;

		const col = index % layout.columns;
		const row = Math.floor(index / layout.columns);
		const x = layout.startX + col * (layout.cellSize + layout.gap);
		const y = layout.startY + row * (layout.cellSize + layout.gap);
		const color = colorMap.get(date) ?? colors.empty;

		ctx.fillStyle = color;
		roundRect(ctx, x, y, layout.cellSize, layout.cellSize, cellRadius);
		ctx.fill();

		if (date === today) {
			ctx.strokeStyle = colors.accent;
			ctx.lineWidth = 1.5;
		} else {
			ctx.strokeStyle = colors.border;
			ctx.lineWidth = 0.5;
		}
		roundRect(ctx, x, y, layout.cellSize, layout.cellSize, cellRadius);
		ctx.stroke();
	});

	const preferTouch = options?.preferTouch ?? false;
	const hitTest = (coords: HeatmapPointerCoords) =>
		hitTestHeatmapCell(coords, canvas, layout, drawWidth, drawHeight);

	const handleCellActivate = (coords: HeatmapPointerCoords) => {
		const hit = hitTest(coords);
		if (!hit || !layout.inCurrentMonth[hit.index]) return;
		handlers.onCellClick(hit.date);
	};

	canvas.onmousemove = preferTouch
		? null
		: (event) => {
				const hit = hitTest(event);
				if (!hit || !layout.inCurrentMonth[hit.index]) {
					handlers.onHover(null);
					return;
				}
				handlers.onHover(hit);
			};
	canvas.onmouseleave = preferTouch ? null : () => handlers.onHover(null);
	canvas.onclick = preferTouch
		? null
		: (event) => {
				handleCellActivate(event);
			};

	canvas.ontouchend = (event) => {
		const touch = event.changedTouches[0];
		if (!touch) return;
		handleCellActivate(touch);
		event.preventDefault();
	};

	return layout;
}

export function getHeatmapTooltipText(
	hit: { date: string },
	habit: HabitDefinition,
	records: HabitRecord[],
	_view: HeatmapViewType,
	_layout: HeatmapLayout
): string {
	const habitRecords = records.filter((r) => r.habitName === habit.name);
	const record = habitRecords.find((r) => r.date === hit.date);
	return record
		? `${hit.date} · ${formatHabitValue(record.value, record.unit)}`
		: `${hit.date} · 未打卡`;
}

/** Scroll position so the current week is visible on the right side of the viewport. */
export function getYearViewScrollLeft(
	layout: HeatmapLayout,
	viewportWidth: number,
	reference = new Date()
): number {
	const todayKey = toDateString(reference);
	const todayIndex = layout.dates.indexOf(todayKey);
	if (todayIndex < 0) return 0;

	const col = todayIndex % layout.columns;
	const weekX = layout.startX + col * (layout.cellSize + layout.gap);
	const contentWidth = layout.contentWidth ?? 0;
	const target = weekX - viewportWidth + layout.cellSize * 4;
	return Math.max(0, Math.min(target, contentWidth - viewportWidth));
}
