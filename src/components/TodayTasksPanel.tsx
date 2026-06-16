import { Button, Icon } from 'animal-island-ui';
import { EventRef, Notice, TAbstractFile, TFile } from 'obsidian';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import type { TaskRecord, TaskStatus } from '../types';
import { TaskModal } from '../views/taskModal';
import {
	formatTimedTaskRangeLabel,
	getAllDayTasksForDate,
	getTaskEndDate,
	getTaskTimeRangeMinutes,
	getTasksForDate,
	getTimedTasksForDate,
	isAllDayTask,
	isTaskOverdue,
	parseTimeMinutes,
	sortTasksBySchedule,
	taskSpansDate,
	todayKey,
} from '../utils/taskDates';
import { TaskWeekStatusBadge } from './TaskWeekStatusBadge';

interface TodayTasksPanelProps {
	plugin: SeeMePlugin;
}

function compareTimedTasks(a: TaskRecord, b: TaskRecord): number {
	const aStart = parseTimeMinutes(a.startTime) ?? 0;
	const bStart = parseTimeMinutes(b.startTime) ?? 0;
	if (aStart !== bStart) return aStart - bStart;
	return a.title.localeCompare(b.title, 'zh-CN');
}

function compareAllDayTasks(a: TaskRecord, b: TaskRecord): number {
	return a.title.localeCompare(b.title, 'zh-CN');
}

function formatTaskListLabel(task: TaskRecord, today: string): string {
	const onToday = taskSpansDate(task, today);
	const endDate = getTaskEndDate(task);

	if (!onToday && endDate) {
		return `${endDate} ${task.title}`;
	}

	if (isAllDayTask(task)) return task.title;

	const { start, end } = getTaskTimeRangeMinutes(task);
	if (start != null && end != null) {
		return `${formatTimedTaskRangeLabel(start, end)} ${task.title}`;
	}

	return task.title;
}

export function TodayTasksPanel({ plugin }: TodayTasksPanelProps) {
	const manager = useMemo(() => new TaskManager(plugin.app, plugin), [plugin]);
	const [tasks, setTasks] = useState<TaskRecord[]>([]);

	const loadTasks = useCallback(async () => {
		setTasks(await manager.getTasks());
	}, [manager]);

	useEffect(() => {
		void loadTasks();
	}, [loadTasks]);

	useEffect(() => {
		const folder = plugin.settings.taskFolderPath.replace(/\\/g, '/');
		const onVaultChange = (file: TAbstractFile) => {
			if (file instanceof TFile && file.path.startsWith(folder)) {
				void loadTasks();
			}
		};
		const refs: EventRef[] = [
			plugin.app.vault.on('modify', onVaultChange),
			plugin.app.vault.on('create', onVaultChange),
			plugin.app.vault.on('delete', onVaultChange),
		];
		const settingsRef = plugin.app.workspace.on('seeme:settings-changed', () => void loadTasks());
		const tasksChangedRef = plugin.app.workspace.on('seeme:tasks-changed', () => void loadTasks());
		return () => {
			refs.forEach((ref) => plugin.app.vault.offref(ref));
			plugin.app.workspace.offref(settingsRef);
			plugin.app.workspace.offref(tasksChangedRef);
		};
	}, [plugin, loadTasks]);

	const today = todayKey();

	const { allDayTasks, timedTasks, overdueTasks } = useMemo(() => {
		const active = tasks.filter((task) => task.status !== 'cancelled');
		const overdue = active.filter((task) => isTaskOverdue(task)).sort(sortTasksBySchedule);
		const overdueIds = new Set(overdue.map((task) => task.id));

		const todayActive = getTasksForDate(active, today).filter((task) => !overdueIds.has(task.id));
		const allDay = getAllDayTasksForDate(todayActive, today).sort(compareAllDayTasks);
		const timed = getTimedTasksForDate(todayActive, today).sort(compareTimedTasks);

		return { allDayTasks: allDay, timedTasks: timed, overdueTasks: overdue };
	}, [tasks, today]);

	const orderedTasks = useMemo(
		() => [...allDayTasks, ...timedTasks, ...overdueTasks],
		[allDayTasks, timedTasks, overdueTasks],
	);

	const openTaskView = () => {
		void plugin.openTaskView();
	};

	const openCreateTask = useCallback(() => {
		new TaskModal(
			plugin,
			null,
			async (task) => {
				await manager.createTask(task);
				await loadTasks();
				new Notice('任务已添加');
			},
			undefined,
			undefined,
			{
				start: today,
				end: today,
				allDay: true,
			},
		).open();
	}, [plugin, manager, loadTasks, today]);

	const openEditTask = useCallback(
		(task: TaskRecord) => {
			new TaskModal(
				plugin,
				task,
				async (updated) => {
					await manager.saveTask(updated);
					await loadTasks();
				},
				undefined,
				async () => {
					await manager.deleteTask(task);
					await loadTasks();
					new Notice('任务已删除');
				},
			).open();
		},
		[plugin, manager, loadTasks],
	);

	const handleStatusChange = useCallback(
		async (task: TaskRecord, status: TaskStatus) => {
			await manager.updateStatus(task, status);
			await loadTasks();
		},
		[manager, loadTasks],
	);

	return (
		<section className="htt-today-tasks-panel" aria-label="今日任务">
			<div className="htt-today-tasks-header">
				<span
					className="htt-today-tasks-icon-hit"
					role="button"
					tabIndex={0}
					onClick={openTaskView}
					onKeyDown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							openTaskView();
						}
					}}
					title="打开任务标签页"
					aria-label="打开任务标签页"
				>
					<Icon item={20} size={22} className="htt-today-tasks-icon" />
				</span>
				<Button
					type="default"
					size="small"
					className="htt-today-tasks-title-btn"
					onClick={openCreateTask}
					title="新建今日任务"
				>
					今日任务
				</Button>
			</div>
			<ul className="htt-today-tasks-list">
				{orderedTasks.length === 0 ? (
					<li className="htt-today-tasks-item htt-today-tasks-item--empty">今日暂无任务</li>
				) : (
					orderedTasks.map((task) => {
						const overdue = isTaskOverdue(task);
						return (
							<li key={task.id}>
								<button
									type="button"
									className={[
										'htt-today-tasks-item',
										task.status === 'done' ? 'is-done' : '',
										overdue ? 'is-overdue' : '',
									]
										.filter(Boolean)
										.join(' ')}
									onClick={() => openEditTask(task)}
								>
									<TaskWeekStatusBadge
										status={task.status}
										onChange={(status) => void handleStatusChange(task, status)}
									/>
									<span className="htt-today-tasks-item-label">
										{formatTaskListLabel(task, today)}
									</span>
								</button>
							</li>
						);
					})
				)}
			</ul>
		</section>
	);
}
