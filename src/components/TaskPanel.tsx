import { Button, Radio } from 'animal-island-ui';
import { EventRef, Notice, TAbstractFile, TFile } from 'obsidian';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type SeeMePlugin from '../main';
import { TaskManager } from '../modules/tasks/manager';
import { TaskViewMode } from '../types';
import {
	copyTasksToClipboard,
	exportTasksCsvFile,
	exportTasksExcelFile,
} from '../utils/export';
import { TaskExportDropdown, type TaskExportFormat } from './TaskExportDropdown';
import { matchesTaskSearch } from '../utils/taskFilter';
import { resetScrollAncestors } from '../utils/useMobileVisualViewport';
import { TaskModal } from '../views/taskModal';
import { useMobileLayoutContext } from './MobileLayoutContext';
import { useMobileSearchViewport } from './MobileSearchViewportContext';
import { PanelSection } from './PanelCard';
import { TaskKanbanView } from './TaskKanbanView';
import { TaskMonthCalendar } from './TaskMonthCalendar';
import { TaskTableView } from './TaskTableView';
import { TaskWeekCalendar } from './TaskWeekCalendar';

interface TaskPanelProps {
	plugin: SeeMePlugin;
}

export function TaskPanel({ plugin }: TaskPanelProps) {
	const isMobile = useMobileLayoutContext();
	const { setSearchViewportActive } = useMobileSearchViewport();
	const manager = useMemo(() => new TaskManager(plugin.app, plugin), [plugin]);
	const [tasks, setTasks] = useState<Awaited<ReturnType<TaskManager['getTasks']>>>([]);
	const [viewMode, setViewMode] = useState<TaskViewMode>(plugin.settings.defaultTaskView);
	const [weekRef, setWeekRef] = useState(() => new Date());
	const [viewMonth, setViewMonth] = useState(() => {
		const now = new Date();
		return new Date(now.getFullYear(), now.getMonth(), 1);
	});
	const [searchOpen, setSearchOpen] = useState(false);
	const [searchFocused, setSearchFocused] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const searchInputRef = useRef<HTMLInputElement>(null);

	const loadTasks = useCallback(async () => {
		setTasks(await manager.getTasks());
	}, [manager]);

	const visibleTasks = useMemo(
		() => tasks.filter((task) => matchesTaskSearch(task, searchQuery)),
		[tasks, searchQuery],
	);

	const isSearching = searchQuery.trim().length > 0;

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
		const settingsRef = plugin.app.workspace.on('seeme:settings-changed', () => {
			setViewMode(plugin.settings.defaultTaskView);
			void loadTasks();
		});
		const tasksChangedRef = plugin.app.workspace.on('seeme:tasks-changed', () => {
			void loadTasks();
		});
		return () => {
			refs.forEach((ref) => plugin.app.vault.offref(ref));
			plugin.app.workspace.offref(settingsRef);
			plugin.app.workspace.offref(tasksChangedRef);
		};
	}, [plugin, loadTasks]);

	useEffect(() => {
		if (!isMobile) return;
		setSearchViewportActive(searchOpen && searchFocused);
		return () => setSearchViewportActive(false);
	}, [isMobile, searchOpen, searchFocused, setSearchViewportActive]);

	useEffect(() => {
		if (!searchOpen || isMobile) return;
		searchInputRef.current?.focus({ preventScroll: true });
	}, [searchOpen, isMobile]);

	const handleSearchFocus = () => {
		setSearchFocused(true);
		if (!isMobile || !searchInputRef.current) return;
		requestAnimationFrame(() => {
			if (searchInputRef.current) resetScrollAncestors(searchInputRef.current);
		});
	};

	const handleSearchBlur = () => {
		setSearchFocused(false);
	};

	const openCreate = () => {
		new TaskModal(plugin, null, async (task) => {
			await manager.createTask(task);
			await loadTasks();
			new Notice('任务已添加');
		}).open();
	};

	const handleExport = async (format: TaskExportFormat) => {
		const toExport = isSearching ? visibleTasks : tasks;
		if (toExport.length === 0) {
			new Notice(isSearching ? '没有匹配的任务可导出' : '没有任务数据可导出');
			return;
		}
		try {
			switch (format) {
				case 'excel':
					exportTasksExcelFile(toExport);
					new Notice(
						isSearching ? `已导出 ${toExport.length} 条匹配任务（Excel）` : '任务已导出为 Excel',
					);
					break;
				case 'csv':
					exportTasksCsvFile(toExport);
					new Notice(
						isSearching ? `已导出 ${toExport.length} 条匹配任务（CSV）` : '任务已导出为 CSV',
					);
					break;
				case 'clipboard':
					await copyTasksToClipboard(toExport);
					new Notice(
						isSearching
							? `已复制 ${toExport.length} 条匹配任务到剪贴板`
							: `已复制 ${toExport.length} 条任务到剪贴板`,
					);
					break;
			}
		} catch (err) {
			new Notice('导出失败：' + (err as Error).message);
		}
	};

	const toggleSearch = () => {
		setSearchOpen((open) => {
			if (open) {
				setSearchQuery('');
			}
			return !open;
		});
	};

	const isListView = viewMode === 'table' || viewMode === 'kanban';
	const showEmpty = tasks.length === 0;
	const showNoMatch = !showEmpty && isSearching && visibleTasks.length === 0;

	return (
		<div
			className={[
				'htt-task-content',
				searchOpen && 'htt-task-content--search-open',
				searchFocused && 'htt-task-content--search-focused',
			]
				.filter(Boolean)
				.join(' ')}
		>
			<div className="htt-task-top-stack">
				<div className="htt-section-header">
					<h3>任务</h3>
					<div className="htt-actions htt-task-header-actions">
						<Button size="small" type="primary" onClick={toggleSearch}>
							{searchOpen ? '关闭搜索' : '搜索'}
						</Button>
						<TaskExportDropdown onSelect={(format) => void handleExport(format)} />
						<Button size="small" type="primary" onClick={openCreate}>
							添加任务
						</Button>
					</div>
				</div>

				{searchOpen ? (
					<div className="htt-task-search-bar">
						<input
							ref={searchInputRef}
							type="text"
							className="htt-task-search-input"
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							onFocus={handleSearchFocus}
							onBlur={handleSearchBlur}
							placeholder="搜索标题、标签、分类、状态、日期…"
							enterKeyHint="search"
							autoComplete="off"
						/>
						{isSearching ? (
							<span className="htt-task-search-meta">
								{visibleTasks.length} / {tasks.length}
							</span>
						) : null}
					</div>
				) : null}

				<div className="htt-task-view-toolbar">
					<Radio
						size="small"
						direction="horizontal"
						className="htt-task-view-radio"
						value={viewMode}
						options={[
							{ label: '表格', value: 'table' },
							{ label: '看板', value: 'kanban' },
							{ label: '周历', value: 'week' },
							{ label: '月历', value: 'month' },
						]}
						onChange={(value) => setViewMode(value as TaskViewMode)}
					/>
				</div>
			</div>

			<div className="htt-task-body-scroll">
				<PanelSection className="htt-list-section htt-task-view-section">
				{showEmpty ? (
					<div className="htt-empty">暂无任务</div>
				) : showNoMatch ? (
					<div className="htt-empty">无匹配任务</div>
				) : viewMode === 'table' ? (
					<TaskTableView
						plugin={plugin}
						tasks={visibleTasks}
						manager={manager}
						onRefresh={loadTasks}
					/>
				) : viewMode === 'kanban' ? (
					<TaskKanbanView
						plugin={plugin}
						tasks={visibleTasks}
						manager={manager}
						onRefresh={loadTasks}
					/>
				) : viewMode === 'week' ? (
					<TaskWeekCalendar
						plugin={plugin}
						tasks={visibleTasks}
						manager={manager}
						weekRef={weekRef}
						onWeekChange={setWeekRef}
						onRefresh={loadTasks}
					/>
				) : (
					<TaskMonthCalendar
						plugin={plugin}
						tasks={visibleTasks}
						manager={manager}
						viewMonth={viewMonth}
						onMonthChange={setViewMonth}
						onRefresh={loadTasks}
					/>
				)}
				</PanelSection>
			</div>
		</div>
	);
}
