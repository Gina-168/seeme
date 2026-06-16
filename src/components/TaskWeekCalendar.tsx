import { Notice } from 'obsidian';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import type { TaskCreateDefaults, TaskRecord } from '../types';
import {
	FULL_DAY_TIMELINE_RANGE,
	formatDateKey,
	formatWeekRangeLabel,
	getSingleDayTimedTasksForDate,
	getTimelineHours,
	getWeekDays,
	layoutWeekSpanningTasks,
	shiftWeek,
	todayKey,
} from '../utils/taskDates';
import { getTaskWeekdayLabels } from '../utils/taskWeekStart';
import { TaskModal } from '../views/taskModal';
import { useMobileLayoutContext } from './MobileLayoutContext';
import { PeriodStepper } from './PeriodStepper';
import { WeekAllDayTaskSpan } from './WeekAllDayTaskBar';
import { WeekTimelineDayColumn } from './WeekTimelineDayColumn';

interface TaskWeekCalendarProps {
	plugin: SeeMePlugin;
	tasks: TaskRecord[];
	manager: TaskManager;
	weekRef: Date;
	onWeekChange: (date: Date) => void;
	onRefresh: () => Promise<void>;
}

const DESKTOP_PX_PER_HOUR = 42;
const MOBILE_PX_PER_HOUR = 34;
const TIMELINE_RANGE = FULL_DAY_TIMELINE_RANGE;
const TIMELINE_DEFAULT_START_HOUR = 9;
/** Desktop: visible window fits 9:00–24:00 (15 hours); scroll up for 0:00–9:00. */
const DESKTOP_TIMELINE_VIEWPORT_PX = 15 * DESKTOP_PX_PER_HOUR;
/** Mobile: minimum scroll area height before flex growth (about 10 hours). */
const MOBILE_TIMELINE_MIN_HEIGHT_PX = 10 * MOBILE_PX_PER_HOUR;

function formatTimelineHourLabel(hour: number, compact: boolean): string {
	if (compact) {
		return hour % 2 === 0 ? String(hour) : '';
	}
	return `${String(hour).padStart(2, '0')}:00`;
}

function weekdayLabel(day: Date, weekStart: SeeMePlugin['settings']['taskWeekStart']): string {
	const labels = getTaskWeekdayLabels(weekStart);
	const index = weekStart === 'sunday' ? day.getDay() : day.getDay() === 0 ? 6 : day.getDay() - 1;
	return labels[index] ?? '';
}

export function TaskWeekCalendar({
	plugin,
	tasks,
	manager,
	weekRef,
	onWeekChange,
	onRefresh,
}: TaskWeekCalendarProps) {
	const isMobile = useMobileLayoutContext();
	const pxPerHour = isMobile ? MOBILE_PX_PER_HOUR : DESKTOP_PX_PER_HOUR;
	const weekStart = plugin.settings.taskWeekStart;
	const days = useMemo(() => getWeekDays(weekRef, weekStart), [weekRef, weekStart]);
	const spanLayouts = useMemo(() => layoutWeekSpanningTasks(tasks, days), [tasks, days]);
	const spanRowCount = useMemo(() => {
		if (spanLayouts.length === 0) return 1;
		return Math.max(...spanLayouts.map((layout) => layout.row + 1));
	}, [spanLayouts]);
	const today = todayKey();
	const timelineHours = useMemo(() => getTimelineHours(TIMELINE_RANGE), []);
	const timelineHeightPx = timelineHours.length * pxPerHour;
	const boardWrapRef = useRef<HTMLDivElement>(null);
	const timelineScrollRef = useRef<HTMLDivElement>(null);
	const alldayTapYRef = useRef(0);
	const alldayStartRow = 2;

	useLayoutEffect(() => {
		const el = timelineScrollRef.current;
		if (!el) return;
		el.scrollTop = TIMELINE_DEFAULT_START_HOUR * pxPerHour;
	}, [weekRef, pxPerHour]);

	useEffect(() => {
		document
			.querySelectorAll(
				'.htt-task-week-allday-drag-preview, .htt-task-week-allday-span--drag-layer',
			)
			.forEach((node) => node.remove());
	}, [weekRef]);

	useLayoutEffect(() => {
		const scroll = timelineScrollRef.current;
		const wrap = boardWrapRef.current;
		if (!scroll || !wrap) return;
		const syncScrollbarGutter = () => {
			const gutter = scroll.offsetWidth - scroll.clientWidth;
			wrap.style.setProperty('--htt-week-scrollbar-gutter', `${gutter}px`);
		};
		syncScrollbarGutter();
		const observer = new ResizeObserver(syncScrollbarGutter);
		observer.observe(scroll);
		return () => observer.disconnect();
	}, [spanRowCount]);

	const saveTask = useCallback(
		async (task: TaskRecord) => {
			await manager.saveTask(task);
			await onRefresh();
		},
		[manager, onRefresh],
	);

	const updateTaskStatus = useCallback(
		async (task: TaskRecord, status: TaskRecord['status']) => {
			await manager.updateStatus(task, status);
			await onRefresh();
		},
		[manager, onRefresh],
	);

	const openTask = (task: TaskRecord) => {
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
	};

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

	const handleAlldayTap = (dateKey: string) => {
		if (!isMobile) return;
		openCreateTask({
			start: dateKey,
			end: dateKey,
			allDay: true,
		});
	};

	return (
		<div
			className={`htt-task-week-calendar${isMobile ? ' htt-task-week-calendar--mobile' : ''}`}
		>
			<div className="htt-task-calendar-toolbar">
				<PeriodStepper
					label="周"
					display={formatWeekRangeLabel(weekRef, weekStart)}
					onPrev={() => onWeekChange(shiftWeek(weekRef, -1))}
					onNext={() => onWeekChange(shiftWeek(weekRef, 1))}
					canPrev
					canNext
					wide
				/>
			</div>
			<div ref={boardWrapRef} className="htt-task-week-board-wrap">
				<div className="htt-task-week-board htt-task-week-board--chrome">
				<div className="htt-task-week-allday-drag-host" aria-hidden />
				<div className="htt-task-week-board-row htt-task-week-board-row--head">
					<div
						className="htt-task-week-gutter htt-task-week-gutter--head"
						style={{ gridColumn: 1, gridRow: 1 }}
					/>
					{days.map((day, dayIndex) => {
						const dateKey = formatDateKey(day);
						const isToday = dateKey === today;
						return (
							<div
								key={dateKey}
								className={`htt-task-week-col-header htt-task-week-day-head htt-task-week-day-col${
									dayIndex === 0 ? ' is-day-first' : ''
								}${dayIndex === 6 ? ' is-day-last' : ''}${
									isToday ? ' is-today' : ''
								}`}
								style={{ gridColumn: dayIndex + 2, gridRow: 1 }}
							>
								<span className="htt-task-week-date">{day.getDate()}</span>
								<span className="htt-task-week-weekday">{weekdayLabel(day, weekStart)}</span>
							</div>
						);
					})}
				</div>

				<div className="htt-task-week-board-row htt-task-week-board-row--allday">
					<div
						className="htt-task-week-gutter htt-task-week-gutter--label"
						style={{ gridColumn: 1, gridRow: `${alldayStartRow} / span ${spanRowCount}` }}
					>
						全天
					</div>
					{days.map((day, dayIndex) => {
						const dateKey = formatDateKey(day);
						const isToday = dateKey === today;
						return (
							<div
								key={dateKey}
								data-allday-date={dateKey}
								data-allday-index={dayIndex}
								className={`htt-task-week-allday-cell htt-task-week-day-col${
									dayIndex === 0 ? ' is-day-first' : ''
								}${dayIndex === 6 ? ' is-day-last' : ''}${
									isToday ? ' is-today' : ''
								}${isMobile ? ' htt-task-week-allday-cell--touch' : ''}`}
								style={{
									gridColumn: dayIndex + 2,
									gridRow: `${alldayStartRow} / span ${spanRowCount}`,
								}}
								onPointerDown={(event) => {
									if (!isMobile) return;
									alldayTapYRef.current = event.clientY;
								}}
								onPointerUp={(event) => {
									if (!isMobile) return;
									if (event.button !== 0) return;
									if (
										(event.target as HTMLElement).closest(
											'.htt-task-week-allday-span',
										)
									) {
										return;
									}
									if (
										Math.abs(event.clientY - alldayTapYRef.current) >= 5
									) {
										return;
									}
									handleAlldayTap(dateKey);
								}}
							>
								{spanLayouts.length === 0 && dayIndex === 0 ? (
									<span className="htt-task-calendar-empty htt-task-week-allday-empty">
										—
									</span>
								) : null}
							</div>
						);
					})}
					{spanLayouts.map((layout) => (
						<WeekAllDayTaskSpan
							key={layout.task.id}
							layout={layout}
							boardRow={alldayStartRow + layout.row}
							weekDays={days}
							onOpen={() => openTask(layout.task)}
							onSave={saveTask}
							onStatusChange={(status) => updateTaskStatus(layout.task, status)}
						/>
					))}
				</div>
				</div>

				<div
					ref={timelineScrollRef}
					className={`htt-task-week-timeline-scroll${
						isMobile ? ' htt-task-week-timeline-scroll--mobile' : ''
					}`}
					style={
						isMobile
							? { minHeight: MOBILE_TIMELINE_MIN_HEIGHT_PX }
							: { maxHeight: DESKTOP_TIMELINE_VIEWPORT_PX }
					}
				>
				<div className="htt-task-week-board htt-task-week-board--timeline">
				<div className="htt-task-week-board-row htt-task-week-board-row--timeline">
					<div
						className="htt-task-week-gutter htt-task-week-time-axis"
						style={{ gridColumn: 1, gridRow: 1, height: timelineHeightPx }}
					>
						{timelineHours.map((hour) => (
							<div
								key={hour}
								className="htt-task-week-hour-label"
								style={{ height: pxPerHour }}
							>
								{formatTimelineHourLabel(hour, isMobile)}
							</div>
						))}
					</div>
					{days.map((day, dayIndex) => {
						const dateKey = formatDateKey(day);
						const timedTasks = getSingleDayTimedTasksForDate(tasks, dateKey);
						const isToday = dateKey === today;
						return (
							<div
								key={dateKey}
								data-timeline-date={dateKey}
								className={`htt-task-week-timeline-cell htt-task-week-day-col${
									dayIndex === 0 ? ' is-day-first' : ''
								}${dayIndex === 6 ? ' is-day-last' : ''}${
									isToday ? ' is-today' : ''
								}`}
								style={{
									gridColumn: dayIndex + 2,
									gridRow: 1,
									height: timelineHeightPx,
								}}
							>
								<div className="htt-task-week-timeline-grid">
									{timelineHours.map((hour) => (
										<div
											key={hour}
											className="htt-task-week-hour-line"
											style={{ height: pxPerHour }}
										/>
									))}
								</div>
								<WeekTimelineDayColumn
									dateKey={dateKey}
									timedTasks={timedTasks}
									timelineRange={TIMELINE_RANGE}
									pxPerHour={pxPerHour}
									touchFriendly={isMobile}
									onOpenTask={openTask}
									onSave={saveTask}
									onStatusChange={updateTaskStatus}
									onCreateTask={openCreateTask}
								/>
							</div>
						);
					})}
				</div>
				</div>
				</div>
			</div>
		</div>
	);
}
