import { Notice, TFile } from 'obsidian';
import {
	type DragEvent as ReactDragEvent,
	type KeyboardEvent as ReactKeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import {
	TASK_CATEGORIES,
	TASK_PRIORITIES,
	TASK_STATUSES,
	DEFAULT_TASK_PRIORITY,
} from '../modules/tasks/constants';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import type { TaskCategory, TaskPriority, TaskRecord, TaskStatus } from '../types';
import {
	formatTaskDateTime,
	getTaskEndDate,
	isTaskOverdue,
	sortTasks,
	type TaskSortDirection,
	type TaskTableSortColumn,
} from '../utils/taskDates';
import { TaskModal } from '../views/taskModal';
import { NookCalendarPicker } from './NookCalendarPicker';
import { NookSelect } from './NookSelect';
import {
	DEFAULT_TASK_TABLE_COLUMN_ORDER,
	DEFAULT_TASK_TABLE_COLUMN_WIDTHS,
	renderTaskTableCell,
	TASK_TABLE_COLUMN_DEFS,
} from './taskTableColumns';
import { useReorderableTableColumns } from './useReorderableTableColumns';
import { useResizableTableColumns, fitTableColumnWidthsToContainer, type ColumnWidthMap } from './useResizableTableColumns';

function todayIso(): string {
	return new Date().toISOString().slice(0, 10);
}

interface TaskTableViewProps {
	plugin: SeeMePlugin;
	tasks: TaskRecord[];
	manager: TaskManager;
	onRefresh: () => Promise<void>;
}

type TaskTableColumnKey = TaskTableSortColumn;

const COLUMN_DEFS = TASK_TABLE_COLUMN_DEFS;
const DEFAULT_COLUMN_ORDER = DEFAULT_TASK_TABLE_COLUMN_ORDER;
const DEFAULT_COLUMN_WIDTHS = DEFAULT_TASK_TABLE_COLUMN_WIDTHS;

function draftValue(task: TaskRecord, column: TaskTableColumnKey): string {
	switch (column) {
		case 'tags':
			return task.tags?.join(', ') ?? '';
		default:
			return '';
	}
}

interface EditingCell {
	taskId: string;
	column: TaskTableColumnKey;
}

export function TaskTableView({ plugin, tasks, manager, onRefresh }: TaskTableViewProps) {
	const tableWrapRef = useRef<HTMLDivElement>(null);
	const { order, moveColumn } = useReorderableTableColumns(
		'task-table',
		DEFAULT_COLUMN_ORDER,
	);
	const { widths, applyWidths, onResizeStart } = useResizableTableColumns(DEFAULT_COLUMN_WIDTHS, {
		onResizeEnd: (currentWidths) => {
			const wrap = tableWrapRef.current;
			if (!wrap) return;
			const fitted = fitTableColumnWidthsToContainer(
				wrap.clientWidth,
				order,
				currentWidths,
			);
			if (fitted) applyWidths(fitted);
			wrap.scrollLeft = 0;
		},
	});
	const [dragKey, setDragKey] = useState<TaskTableColumnKey | null>(null);
	const [dragOverKey, setDragOverKey] = useState<TaskTableColumnKey | null>(null);
	const [sortColumn, setSortColumn] = useState<TaskTableColumnKey | null>(null);
	const [sortDirection, setSortDirection] = useState<TaskSortDirection>('asc');
	const [editing, setEditing] = useState<EditingCell | null>(null);
	const [draft, setDraft] = useState('');
	const draftRef = useRef(draft);

	const columns = useMemo(
		() => order.map((key) => ({ key, ...COLUMN_DEFS[key] })),
		[order],
	);

	const sorted = useMemo(
		() => sortTasks(tasks, sortColumn, sortDirection),
		[tasks, sortColumn, sortDirection],
	);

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

	const openNote = useCallback((task: TaskRecord) => {
		if (!task.filePath) return;
		const file = plugin.app.vault.getAbstractFileByPath(task.filePath);
		if (file instanceof TFile) {
			void plugin.app.workspace.getLeaf().openFile(file);
		}
	}, [plugin.app]);

	const readHeaderWidths = useCallback((): ColumnWidthMap => {
		const ths = tableWrapRef.current?.querySelectorAll('thead th');
		const next: ColumnWidthMap = { ...widths };
		for (let index = 0; index < columns.length; index += 1) {
			const column = columns[index];
			if (!column) continue;
			const th = ths?.[index] as HTMLTableCellElement | undefined;
			if (th) next[column.key] = th.offsetWidth;
		}
		return next;
	}, [columns, widths]);

	const handleResizeMouseDown = (
		event: ReactMouseEvent<HTMLSpanElement>,
		columnKey: TaskTableColumnKey,
		columnIndex: number,
	) => {
		event.preventDefault();
		event.stopPropagation();

		const syncedWidths = readHeaderWidths();
		applyWidths(syncedWidths);

		const th = event.currentTarget.closest('th');
		if (!th) return;

		const ths = tableWrapRef.current?.querySelectorAll('thead th');
		const nextColumn = columns[columnIndex + 1];
		const prevColumn = columns[columnIndex - 1];
		const nextTh = ths?.[columnIndex + 1] as HTMLTableCellElement | undefined;
		const prevTh = ths?.[columnIndex - 1] as HTMLTableCellElement | undefined;

		let neighborKey: TaskTableColumnKey | undefined;
		let neighborStartWidth: number | undefined;

		if (nextColumn && nextTh) {
			neighborKey = nextColumn.key;
			neighborStartWidth = nextTh.offsetWidth;
		} else if (prevColumn && prevTh) {
			neighborKey = prevColumn.key;
			neighborStartWidth = prevTh.offsetWidth;
		}

		onResizeStart(columnKey, event.clientX, {
			startWidth: th.offsetWidth,
			neighborKey,
			neighborStartWidth,
		});
	};

	const handleSort = (columnKey: TaskTableColumnKey) => {
		if (sortColumn === columnKey) {
			setSortDirection((dir) => (dir === 'asc' ? 'desc' : 'asc'));
			return;
		}
		setSortColumn(columnKey);
		setSortDirection('asc');
	};

	const handleDragStart = (
		event: ReactDragEvent<HTMLSpanElement>,
		columnKey: TaskTableColumnKey,
	) => {
		setDragKey(columnKey);
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', columnKey);
	};

	const handleDragOver = (
		event: ReactDragEvent<HTMLTableCellElement>,
		columnKey: TaskTableColumnKey,
	) => {
		event.preventDefault();
		if (dragKey && dragKey !== columnKey) {
			setDragOverKey(columnKey);
		}
	};

	const handleDrop = (
		event: ReactDragEvent<HTMLTableCellElement>,
		columnKey: TaskTableColumnKey,
	) => {
		event.preventDefault();
		const fromKey = dragKey ?? (event.dataTransfer.getData('text/plain') as TaskTableColumnKey);
		if (!fromKey || fromKey === columnKey) {
			setDragKey(null);
			setDragOverKey(null);
			return;
		}
		const fromIndex = order.indexOf(fromKey);
		const toIndex = order.indexOf(columnKey);
		if (fromIndex >= 0 && toIndex >= 0) {
			moveColumn(fromIndex, toIndex);
		}
		setDragKey(null);
		setDragOverKey(null);
	};

	const handleDragEnd = () => {
		setDragKey(null);
		setDragOverKey(null);
	};

	const cancelEdit = useCallback(() => {
		setEditing(null);
		setDraft('');
		draftRef.current = '';
	}, []);

	const startEdit = useCallback((task: TaskRecord, column: TaskTableColumnKey) => {
		if (column === 'title') return;
		const nextDraft = draftValue(task, column);
		draftRef.current = nextDraft;
		setDraft(nextDraft);
		setEditing({ taskId: task.id, column });
	}, []);

	const handleCellClick = useCallback(
		(task: TaskRecord, column: TaskTableColumnKey, isEditing: boolean) => {
			if (column === 'title') {
				cancelEdit();
				openTask(task);
				return;
			}
			if (isEditing) return;
			if (
				editing &&
				(editing.taskId !== task.id || editing.column !== column)
			) {
				cancelEdit();
			}
			startEdit(task, column);
		},
		[openTask, startEdit, cancelEdit, editing],
	);

	useEffect(() => {
		if (!editing) return;

		const onPointerDown = (event: PointerEvent) => {
			const target = event.target as HTMLElement;
			if (target.closest('.htt-nook-calendar-popup')) return;
			if (target.closest('.htt-nook-select-menu')) return;
			if (target.closest('td.is-editing')) return;
			if (tableWrapRef.current?.contains(target)) {
				if (editing.column === 'tags') return;
				cancelEdit();
				return;
			}
			cancelEdit();
		};

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') cancelEdit();
		};

		document.addEventListener('pointerdown', onPointerDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('pointerdown', onPointerDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [editing, cancelEdit]);

	const saveTask = useCallback(
		async (task: TaskRecord) => {
			await manager.saveTask(task);
			await onRefresh();
		},
		[manager, onRefresh],
	);

	const commitTextEdit = useCallback(
		async (task: TaskRecord, column: TaskTableColumnKey) => {
			const value = draftRef.current;
			let updated: TaskRecord = task;

			switch (column) {
				case 'tags':
					updated = {
						...task,
						tags: value
							.split(',')
							.map((tag) => tag.trim())
							.filter(Boolean),
					};
					break;
				default:
					cancelEdit();
					return;
			}

			cancelEdit();
			await saveTask(updated);
		},
		[cancelEdit, saveTask],
	);

	const commitDateEdit = useCallback(
		async (task: TaskRecord, column: 'start' | 'end', date: string) => {
			let updated: TaskRecord = task;
			if (column === 'start') {
				updated = { ...task, start: date || undefined };
			} else {
				const end = date || undefined;
				updated = { ...task, end, due: end };
			}
			cancelEdit();
			await saveTask(updated);
		},
		[cancelEdit, saveTask],
	);

	const commitSelectEdit = useCallback(
		async (
			task: TaskRecord,
			column: TaskTableColumnKey,
			value: string,
		) => {
			let updated: TaskRecord = task;
			switch (column) {
				case 'category':
					updated = {
						...task,
						category: value ? (value as TaskCategory) : undefined,
					};
					break;
				case 'priority':
					updated = { ...task, priority: value as TaskPriority };
					break;
				case 'status':
					updated = { ...task, status: value as TaskStatus };
					break;
				default:
					return;
			}
			cancelEdit();
			await saveTask(updated);
		},
		[cancelEdit, saveTask],
	);

	const handleTextKeyDown = (
		event: ReactKeyboardEvent<HTMLInputElement>,
		task: TaskRecord,
		column: TaskTableColumnKey,
	) => {
		if (event.key === 'Enter') {
			event.preventDefault();
			void commitTextEdit(task, column);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelEdit();
		}
	};

	const renderEditor = (task: TaskRecord, column: TaskTableColumnKey) => {
		switch (column) {
			case 'tags':
				return (
					<input
						type="text"
						className="htt-task-table-cell-input"
						value={draft}
						autoFocus
						onChange={(event) => {
							draftRef.current = event.target.value;
							setDraft(event.target.value);
						}}
						onBlur={() => void commitTextEdit(task, column)}
						onKeyDown={(event) => handleTextKeyDown(event, task, column)}
						onClick={(event) => event.stopPropagation()}
					/>
				);
			case 'start':
				return (
					<div
						className="htt-habit-edit-control htt-habit-edit-control--calendar"
						onClick={(event) => event.stopPropagation()}
					>
						<NookCalendarPicker
							autoOpen
							value={task.start || todayIso()}
							onChange={(date) => void commitDateEdit(task, 'start', date)}
						/>
					</div>
				);
			case 'end':
				return (
					<div
						className="htt-habit-edit-control htt-habit-edit-control--calendar"
						onClick={(event) => event.stopPropagation()}
					>
						<NookCalendarPicker
							autoOpen
							value={getTaskEndDate(task) || task.start || todayIso()}
							onChange={(date) => void commitDateEdit(task, 'end', date)}
						/>
					</div>
				);
			case 'category':
				return (
					<div
						className="htt-task-table-nook-control"
						onClick={(event) => event.stopPropagation()}
					>
						<NookSelect
							value={task.category ?? ''}
							options={[
								{ value: '', label: '未分类' },
								...TASK_CATEGORIES.map((category) => ({
									value: category,
									label: category,
								})),
							]}
							onChange={(value) => void commitSelectEdit(task, column, value)}
						/>
					</div>
				);
			case 'priority':
				return (
					<div
						className="htt-task-table-nook-control"
						onClick={(event) => event.stopPropagation()}
					>
						<NookSelect
							value={task.priority ?? DEFAULT_TASK_PRIORITY}
							options={TASK_PRIORITIES.map((priority) => ({
								value: priority.id,
								label: priority.label,
							}))}
							onChange={(value) => void commitSelectEdit(task, column, value)}
						/>
					</div>
				);
			case 'status':
				return (
					<div
						className="htt-task-table-nook-control"
						onClick={(event) => event.stopPropagation()}
					>
						<NookSelect
							value={task.status}
							options={TASK_STATUSES.map((status) => ({
								value: status.id,
								label: status.label,
							}))}
							onChange={(value) => void commitSelectEdit(task, column, value)}
						/>
					</div>
				);
			default:
				return null;
		}
	};

	if (sorted.length === 0) {
		return <div className="htt-empty">暂无任务</div>;
	}

	return (
		<div ref={tableWrapRef} className="htt-task-table-wrap">
			<table className="htt-task-table htt-task-table--resizable htt-task-table--editable">
				<colgroup>
					{columns.map((column) => (
						<col key={column.key} style={{ width: widths[column.key] }} />
					))}
				</colgroup>
				<thead>
					<tr>
						{columns.map((column, columnIndex) => (
							<th
								key={column.key}
								className={[
									'htt-task-table-col-header',
									dragKey === column.key ? 'is-dragging' : '',
									dragOverKey === column.key ? 'is-drag-over' : '',
									sortColumn === column.key ? 'is-sorted' : '',
								]
									.filter(Boolean)
									.join(' ')}
								style={{ width: widths[column.key] }}
								onDragOver={(event) => handleDragOver(event, column.key)}
								onDrop={(event) => handleDrop(event, column.key)}
							>
								<span
									className="htt-task-table-col-grip"
									draggable
									aria-hidden
									title="拖动调整列顺序"
									onDragStart={(event) => handleDragStart(event, column.key)}
									onDragEnd={handleDragEnd}
								>
									⋮⋮
								</span>
								<span
									className="htt-task-table-col-label htt-task-table-col-sort-label"
									role="button"
									tabIndex={0}
									title={`按${column.label}排序`}
									onClick={() => handleSort(column.key)}
									onKeyDown={(event) => {
										if (event.key === 'Enter' || event.key === ' ') {
											event.preventDefault();
											handleSort(column.key);
										}
									}}
								>
									{column.label}
								</span>
								<span
									className="htt-task-table-col-resizer"
									role="separator"
									aria-orientation="vertical"
									aria-label={`调整${column.label}列宽`}
									onMouseDown={(event) =>
										handleResizeMouseDown(event, column.key, columnIndex)
									}
								/>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{sorted.map((task) => (
						<tr
							key={task.id}
							className={isTaskOverdue(task) ? 'htt-task-table-row--overdue' : undefined}
							onDoubleClick={() => openNote(task)}
						>
							{columns.map((column) => {
								const isEditing =
									editing?.taskId === task.id && editing.column === column.key;
								return (
									<td
										key={column.key}
										className={[
											column.cellClass,
											isEditing ? 'is-editing' : '',
											column.key === 'title' ? 'htt-task-table-cell--title' : '',
										]
											.filter(Boolean)
											.join(' ')}
										style={{ width: widths[column.key] }}
										onClick={(event) => {
											event.stopPropagation();
											handleCellClick(task, column.key, isEditing);
										}}
										onContextMenu={
											column.key === 'title'
												? (event) => {
														event.preventDefault();
														event.stopPropagation();
														openNote(task);
													}
												: undefined
										}
										onDoubleClick={(event) => event.stopPropagation()}
									>
										{isEditing
											? renderEditor(task, column.key)
											: renderTaskTableCell(task, column.key)}
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
