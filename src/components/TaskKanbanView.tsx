import { Button } from 'animal-island-ui';
import { Notice } from 'obsidian';
import {
	type DragEvent as ReactDragEvent,
	useCallback,
	useMemo,
	useState,
} from 'react';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import type { TaskRecord } from '../types';
import {
	type KanbanCardFieldKey,
	KANBAN_CARD_FIELD_ORDER,
} from '../utils/kanbanCardDisplay';
import { isTaskOverdue } from '../utils/taskDates';
import { TaskModal } from '../views/taskModal';
import { openKanbanDisplayConfigModal } from './modals/KanbanDisplayConfigModal';
import { NookSelect } from './NookSelect';
import {
	TASK_TABLE_COLUMN_DEFS,
	getTaskGroupKey,
	groupTasksForKanban,
	kanbanGroupSelectOptions,
	parseKanbanGroupValue,
	renderTaskTableCell,
} from './taskTableColumns';
import { useKanbanCardVisibility } from './useKanbanCardVisibility';
import { useKanbanGroupBy } from './useKanbanGroupBy';

interface TaskKanbanViewProps {
	plugin: SeeMePlugin;
	tasks: TaskRecord[];
	manager: TaskManager;
	onRefresh: () => Promise<void>;
}

function kanbanFieldValue(task: TaskRecord, field: KanbanCardFieldKey): string {
	const raw = renderTaskTableCell(task, field);
	return raw === '—' ? '' : raw;
}

function kanbanCardFields(
	task: TaskRecord,
	visibility: ReturnType<typeof useKanbanCardVisibility>['visibility'],
): { key: KanbanCardFieldKey; label: string; value: string }[] {
	return KANBAN_CARD_FIELD_ORDER.filter((key) => visibility[key])
		.map((key) => ({
			key,
			label: TASK_TABLE_COLUMN_DEFS[key].label,
			value: kanbanFieldValue(task, key),
		}))
		.filter((item) => item.value.length > 0);
}

export function TaskKanbanView({ plugin, tasks, manager, onRefresh }: TaskKanbanViewProps) {
	const { groupBy, setGroupBy } = useKanbanGroupBy();
	const [dragTaskId, setDragTaskId] = useState<string | null>(null);
	const [dragOverKey, setDragOverKey] = useState<string | null>(null);
	const { visibility, setVisibility } = useKanbanCardVisibility();

	const columns = useMemo(() => groupTasksForKanban(tasks, groupBy), [tasks, groupBy]);
	const groupOptions = useMemo(() => kanbanGroupSelectOptions(), []);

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

	const openDisplayConfig = () => {
		openKanbanDisplayConfigModal(visibility, setVisibility);
	};

	const moveTaskToGroup = useCallback(
		async (task: TaskRecord, groupKey: string) => {
			if (getTaskGroupKey(task, groupBy) === groupKey) return;
			const patch = parseKanbanGroupValue(groupBy, groupKey);
			await manager.saveTask({ ...task, ...patch });
			await onRefresh();
		},
		[groupBy, manager, onRefresh],
	);

	const handleCardDragStart = (
		event: ReactDragEvent<HTMLDivElement>,
		task: TaskRecord,
	) => {
		setDragTaskId(task.id);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', task.id);
	};

	const handleColumnDragOver = (
		event: ReactDragEvent<HTMLDivElement>,
		groupKey: string,
	) => {
		event.preventDefault();
		if (dragTaskId) {
			setDragOverKey(groupKey);
		}
	};

	const handleColumnDrop = async (
		event: ReactDragEvent<HTMLDivElement>,
		groupKey: string,
	) => {
		event.preventDefault();
		const taskId = dragTaskId ?? event.dataTransfer.getData('text/plain');
		const task = tasks.find((item) => item.id === taskId);
		setDragTaskId(null);
		setDragOverKey(null);
		if (!task) return;
		await moveTaskToGroup(task, groupKey);
	};

	const handleDragEnd = () => {
		setDragTaskId(null);
		setDragOverKey(null);
	};

	if (tasks.length === 0) {
		return <div className="htt-empty">暂无任务</div>;
	}

	return (
		<div className="htt-task-kanban">
			<div className="htt-task-kanban-toolbar">
				<span className="htt-task-kanban-toolbar-label">分类依据</span>
				<NookSelect
					className="htt-task-kanban-group-select"
					menuClassName="htt-nook-select-menu--kanban-toolbar"
					menuMinWidth={118}
					value={groupBy}
					options={groupOptions}
					onChange={(value) => setGroupBy(value)}
				/>
				<Button size="small" type="primary" onClick={openDisplayConfig}>
					配置
				</Button>
			</div>
			<div className="htt-task-kanban-board">
				{columns.map((column) => (
					<div
						key={column.key}
						className={[
							'htt-task-kanban-column',
							dragOverKey === column.key ? 'is-drag-over' : '',
						]
							.filter(Boolean)
							.join(' ')}
						onDragOver={(event) => handleColumnDragOver(event, column.key)}
						onDrop={(event) => void handleColumnDrop(event, column.key)}
					>
						<div className="htt-task-kanban-column-header">
							<span className="htt-task-kanban-column-title">{column.key}</span>
							<span className="htt-task-kanban-column-count">{column.tasks.length}</span>
						</div>
						<div className="htt-task-kanban-cards">
							{column.tasks.map((task) => {
								const fields = kanbanCardFields(task, visibility);
								return (
									<div
										key={task.id}
										className={[
											'htt-task-kanban-card',
											isTaskOverdue(task) ? 'htt-task-kanban-card--overdue' : '',
											dragTaskId === task.id ? 'is-dragging' : '',
										]
											.filter(Boolean)
											.join(' ')}
										draggable
										onDragStart={(event) => handleCardDragStart(event, task)}
										onDragEnd={handleDragEnd}
										onClick={() => openTask(task)}
									>
										<div className="htt-task-kanban-card-title">{task.title}</div>
										{fields.length > 0 ? (
											<div className="htt-task-kanban-card-fields">
												{fields.map((field) => (
													<div
														key={field.key}
														className="htt-task-kanban-card-field"
													>
														<span className="htt-task-kanban-card-field-label">
															{field.label}
														</span>
														<span className="htt-task-kanban-card-field-value">
															{field.value}
														</span>
													</div>
												))}
											</div>
										) : null}
									</div>
								);
							})}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
