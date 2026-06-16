import { Notice } from 'obsidian';
import { useCallback, useEffect, useMemo, type MouseEvent } from 'react';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import type { TaskCreateDefaults, TaskRecord } from '../types';
import {
	formatDateKey,
	getSingleDayTimedTasksForDate,
	layoutMonthWeekSpanningTasks,
	monthSpanRowCountForColumn,
	todayKey,
} from '../utils/taskDates';
import { formatMonthTitle, shiftMonth } from '../utils/habitMonth';
import { getTaskMonthCalendarSlots, getTaskWeekdayLabels } from '../utils/taskWeekStart';
import { formatLunarCellLabel } from '../utils/lunarDate';
import { TaskModal } from '../views/taskModal';
import { MonthTimedTaskBar } from './MonthTimedTaskBar';
import { WeekAllDayTaskSpan } from './WeekAllDayTaskBar';
import { PeriodStepper } from './PeriodStepper';
import { useMobileLayoutContext } from './MobileLayoutContext';
import { removeDragPreviews } from './alldayDragHelpers';

const MONTH_SPAN_ROW_PX = 26;
const MONTH_BODY_MIN_PX = 36;

interface TaskMonthCalendarProps {
	plugin: SeeMePlugin;
	tasks: TaskRecord[];
	manager: TaskManager;
	viewMonth: Date;
	onMonthChange: (month: Date) => void;
	onRefresh: () => Promise<void>;
}

function chunkWeekRows(slots: (Date | null)[]): (Date | null)[][] {
	const rows: (Date | null)[][] = [];
	for (let i = 0; i < slots.length; i += 7) {
		rows.push(slots.slice(i, i + 7));
	}
	return rows;
}

interface MonthWeekRowProps {
	week: (Date | null)[];
	rowIndex: number;
	tasks: TaskRecord[];
	monthIndex: number;
	today: string;
	categoryColors: SeeMePlugin['settings']['taskCategoryColors'];
	onOpenTask: (task: TaskRecord) => void;
	onSaveTask: (task: TaskRecord) => Promise<void>;
	onStatusChange: (task: TaskRecord, status: TaskRecord['status']) => void;
	onCreateDay: (dateKey: string) => void;
	touchFriendly: boolean;
}

function isMonthTaskInteraction(target: EventTarget | null): boolean {
	return !!(target as HTMLElement | null)?.closest?.(
		'.htt-task-month-span, .htt-task-week-allday-bar-move, .htt-task-week-allday-resize-handle, button, [role="button"]',
	);
}

function handleMonthDayDoubleClick(
	event: MouseEvent,
	dateKey: string,
	onCreateDay: (dateKey: string) => void,
) {
	if (isMonthTaskInteraction(event.target)) return;
	event.preventDefault();
	onCreateDay(dateKey);
}

function handleMonthDayTap(
	event: MouseEvent,
	dateKey: string,
	onCreateDay: (dateKey: string) => void,
	touchFriendly: boolean,
) {
	if (!touchFriendly) return;
	if (isMonthTaskInteraction(event.target)) return;
	event.preventDefault();
	onCreateDay(dateKey);
}

function MonthWeekRow({
	week,
	rowIndex,
	tasks,
	monthIndex,
	today,
	categoryColors,
	onOpenTask,
	onSaveTask,
	onStatusChange,
	onCreateDay,
	touchFriendly,
}: MonthWeekRowProps) {
	const spanLayouts = useMemo(
		() => layoutMonthWeekSpanningTasks(tasks, week),
		[tasks, week],
	);
	const spanRowCount = useMemo(() => {
		if (spanLayouts.length === 0) return 0;
		return Math.max(...spanLayouts.map((layout) => layout.row + 1));
	}, [spanLayouts]);

	const spanStartRow = 2;
	const bodyRow = spanStartRow + spanRowCount;
	const gridTemplateRows =
		spanRowCount > 0
			? `auto repeat(${spanRowCount}, ${MONTH_SPAN_ROW_PX}px) minmax(${MONTH_BODY_MIN_PX}px, 1fr)`
			: `auto minmax(${MONTH_BODY_MIN_PX}px, 1fr)`;

	const columnEdgeClass = (colIndex: number) => (colIndex === 0 ? 'is-col-first' : '');

	return (
		<div
			className="htt-task-month-week"
			role="row"
			style={{ gridTemplateRows }}
		>
			<div className="htt-task-month-grid-lines" aria-hidden>
				{week.map((_, colIndex) => (
					<div
						key={`line-${rowIndex}-${colIndex}`}
						className={colIndex === 0 ? 'is-col-first' : ''}
					/>
				))}
			</div>
			{week.map((day, colIndex) => {
				const col = colIndex + 1;
				const dateKey = day ? formatDateKey(day) : null;
				const isEmpty = !day;
				return (
					<div
						key={`col-${rowIndex}-${colIndex}`}
						className={[
							'htt-task-month-day-col',
							columnEdgeClass(colIndex),
							isEmpty ? 'htt-task-month-cell--empty' : '',
						]
							.filter(Boolean)
							.join(' ')}
						style={{ gridColumn: col, gridRow: `1 / ${bodyRow + 1}` }}
						data-allday-date={dateKey ?? undefined}
						data-allday-index={colIndex}
						aria-hidden
					/>
				);
			})}
			{week.map((day, colIndex) => {
				const col = colIndex + 1;
				const dateKey = day ? formatDateKey(day) : null;
				if (!day || dateKey !== today) return null;
				return (
					<div
						key={`today-${rowIndex}-${colIndex}`}
						className="htt-task-month-today-highlight"
						style={{ gridColumn: col, gridRow: `1 / ${bodyRow + 1}` }}
						aria-hidden
					/>
				);
			})}
			{week.map((day, colIndex) => {
				const col = colIndex + 1;
				if (!day) {
					return null;
				}

				const dateKey = formatDateKey(day);
				const timedTasks = getSingleDayTimedTasksForDate(tasks, dateKey);
				const isCurrentMonth = day.getMonth() === monthIndex;
				const colEdgeClass = columnEdgeClass(colIndex);
				const spanRowsOnDay = monthSpanRowCountForColumn(colIndex, spanLayouts);
				const bodyStartRow = spanStartRow + spanRowsOnDay;
				const weekBodyEndRow = bodyRow + 1;

				return (
					<div key={dateKey} className="htt-task-month-day" style={{ display: 'contents' }}>
						<div
							className={[
								'htt-task-month-cell-header',
								colEdgeClass,
								!isCurrentMonth ? 'is-outside' : '',
							]
								.filter(Boolean)
								.join(' ')}
							style={{ gridColumn: col, gridRow: 1 }}
							onDoubleClick={(event) =>
								handleMonthDayDoubleClick(event, dateKey, onCreateDay)
							}
							onClick={(event) =>
								handleMonthDayTap(event, dateKey, onCreateDay, touchFriendly)
							}
						>
							<span className="htt-task-month-cell-solar">{day.getDate()}</span>
							<span className="htt-task-month-cell-lunar">
								{formatLunarCellLabel(day)}
							</span>
						</div>
						<div
							className={[
								'htt-task-month-cell-body',
								colEdgeClass,
								!isCurrentMonth ? 'is-outside' : '',
							]
								.filter(Boolean)
								.join(' ')}
							style={{
								gridColumn: col,
								gridRow: `${bodyStartRow} / ${weekBodyEndRow}`,
							}}
							onDoubleClick={(event) =>
								handleMonthDayDoubleClick(event, dateKey, onCreateDay)
							}
							onClick={(event) =>
								handleMonthDayTap(event, dateKey, onCreateDay, touchFriendly)
							}
						>
							{timedTasks.map((task) => (
								<MonthTimedTaskBar
									key={task.id}
									task={task}
									categoryColors={categoryColors}
									touchFriendly={touchFriendly}
									onOpen={() => onOpenTask(task)}
									onSave={onSaveTask}
									onStatusChange={(status) => onStatusChange(task, status)}
								/>
							))}
						</div>
					</div>
				);
			})}
			{spanLayouts.map((layout) => (
				<WeekAllDayTaskSpan
					key={`${layout.task.id}-${rowIndex}`}
					layout={layout}
					boardRow={spanStartRow + layout.row}
					weekDays={week}
					gridColumnOffset={1}
					className="htt-task-month-span"
					touchFriendly={touchFriendly}
					onOpen={() => onOpenTask(layout.task)}
					onSave={onSaveTask}
					onStatusChange={(status) => onStatusChange(layout.task, status)}
				/>
			))}
		</div>
	);
}

export function TaskMonthCalendar({
	plugin,
	tasks,
	manager,
	viewMonth,
	onMonthChange,
	onRefresh,
}: TaskMonthCalendarProps) {
	const touchFriendly = useMobileLayoutContext();
	const weekStart = plugin.settings.taskWeekStart;
	const weekdayLabels = useMemo(() => getTaskWeekdayLabels(weekStart), [weekStart]);
	const slots = useMemo(
		() => getTaskMonthCalendarSlots(viewMonth, weekStart),
		[viewMonth, weekStart],
	);
	const rows = useMemo(() => chunkWeekRows(slots), [slots]);
	const today = todayKey();
	const monthIndex = viewMonth.getMonth();

	useEffect(() => {
		removeDragPreviews();
	}, [viewMonth]);

	const openTask = useCallback(
		(task: TaskRecord) => {
			new TaskModal(
				plugin,
				task,
				async (updated) => {
					await manager.saveTask(updated);
					await onRefresh();
				},
				undefined,
				async () => {
					await manager.deleteTask(task);
					await onRefresh();
					new Notice('任务已删除');
				},
			).open();
		},
		[plugin, manager, onRefresh],
	);

	const openCreateTask = useCallback(
		(defaults: TaskCreateDefaults) => {
			new TaskModal(
				plugin,
				null,
				async (task) => {
					await manager.createTask(task);
					await onRefresh();
				},
				undefined,
				undefined,
				defaults,
			).open();
		},
		[plugin, manager, onRefresh],
	);

	const openCreateDay = useCallback(
		(dateKey: string) => {
			openCreateTask({
				start: dateKey,
				end: dateKey,
				allDay: true,
			});
		},
		[openCreateTask],
	);

	const updateTaskStatus = useCallback(
		async (task: TaskRecord, status: TaskRecord['status']) => {
			await manager.updateStatus(task, status);
			await onRefresh();
		},
		[manager, onRefresh],
	);

	const saveTask = useCallback(
		async (task: TaskRecord) => {
			await manager.saveTask(task);
			await onRefresh();
		},
		[manager, onRefresh],
	);

	return (
		<div className="htt-task-month-calendar">
			<div className="htt-task-calendar-toolbar">
				<PeriodStepper
					label="月"
					display={formatMonthTitle(viewMonth)}
					onPrev={() => onMonthChange(shiftMonth(viewMonth, -1))}
					onNext={() => onMonthChange(shiftMonth(viewMonth, 1))}
					canPrev
					canNext
					wide
				/>
			</div>
			<div className="htt-task-month-board" role="grid" aria-label={formatMonthTitle(viewMonth)}>
				<div className="htt-task-week-allday-drag-host" aria-hidden />
				<div className="htt-task-month-weekdays" role="row">
					{weekdayLabels.map((label, index) => (
						<div
							key={`${label}-${index}`}
							className={[
								'htt-task-month-weekday',
								index === 0 ? 'is-col-first' : '',
							]
								.filter(Boolean)
								.join(' ')}
							role="columnheader"
						>
							{label}
						</div>
					))}
				</div>
				{rows.map((week, rowIndex) => (
					<MonthWeekRow
						key={`month-week-${rowIndex}`}
						week={week}
						rowIndex={rowIndex}
						tasks={tasks}
						monthIndex={monthIndex}
						today={today}
						categoryColors={plugin.settings.taskCategoryColors}
						onOpenTask={openTask}
						onSaveTask={saveTask}
						onStatusChange={updateTaskStatus}
						onCreateDay={openCreateDay}
						touchFriendly={touchFriendly}
					/>
				))}
			</div>
		</div>
	);
}
