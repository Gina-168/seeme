import {
	App,
	Notice,
	Plugin,
	PluginManifest,
	WorkspaceLeaf,
} from 'obsidian';
import { SettingsTab } from './settingsTab';
import { DEFAULT_SETTINGS, PluginSettings, type TaskCategoryColorSettings } from './types';
import {
	applyTaskCategoryColorVars,
	mergeTaskCategoryColors,
} from './utils/taskCategoryColors';
import { SeeMeTaskView, TASK_MAIN_VIEW_TYPE } from './views/mainView';
import { SIDE_PANEL_VIEW_TYPE, SidePanelView } from './views/sideView';
import { TaskModal } from './views/taskModal';
import { TaskManager } from './modules/tasks/manager';
import { migratePmTasksIfNeeded } from './modules/tasks/migratePm';
import { HabitManager } from './modules/habit/manager';
import { FinanceManager } from './modules/finance/manager';
import {
	exportCsvFile,
	financeToCsv,
	habitsToCsv,
	tasksToCsv,
} from './utils/export';
import { habitFolderFromLegacyDataPath, normalizeHabitFolder } from './utils/habitPaths';
import { normalizeTaskWeekStart } from './utils/taskWeekStart';
import { destroyModalHost } from './react/modalPortal';
import { forceCleanupPluginUi, isPluginUnloading, markPluginUnloading } from './styles/animalIslandUi';
import { clearTaskCategoryColorVars } from './utils/taskCategoryColors';
import { preserveSettingsOnPluginUnload, detachSeeMeWorkspaceLeaves } from './utils/preserveSettingsOnUnload';
import { releasePluginBodyState } from './utils/releasePluginBodyState';
import { loadHabitRecordsFromSettings } from './utils/habitRecords';
import { registerSeeMeRibbonIcon, SEEME_RIBBON_ICON } from './icons/seemeRibbonIcon';

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export default class SeeMePlugin extends Plugin {
	public settings!: PluginSettings;
	public unloading = false;
	private ribbonIconEl: HTMLElement | null = null;

	constructor(app: App, manifest: PluginManifest) {
		super(app, manifest);
	}

	async onload() {
		try {
			await this.loadSettings();
		} catch (err) {
			console.error('[SeeMe] loadSettings failed, using defaults:', err);
			this.settings = { ...DEFAULT_SETTINGS };
		}

		registerSeeMeRibbonIcon();
		this.ensureRibbonIcon();
		this.app.workspace.onLayoutReady(() => {
			this.ensureRibbonIcon();
		});

		try {
			applyTaskCategoryColorVars(this.settings.taskCategoryColors);
			await this.runTaskMigrations();
		} catch (err) {
			console.error('[SeeMe] startup failed:', err);
		}

		this.registerView(
			TASK_MAIN_VIEW_TYPE,
			(leaf: WorkspaceLeaf) => new SeeMeTaskView(leaf, this)
		);

		this.registerView(
			SIDE_PANEL_VIEW_TYPE,
			(leaf: WorkspaceLeaf) => new SidePanelView(leaf, this)
		);

		this.addSettingTab(new SettingsTab(this.app, this));

		void loadHabitRecordsFromSettings(this).then(() => {
			this.app.workspace.trigger('seeme:habit-records-changed');
		});

		this.addCommand({
			id: 'open-task',
			name: 'Open task',
			callback: () => void this.openTaskView(),
		});

		this.addCommand({
			id: 'open-side-panel',
			name: '打开 seeme 侧边栏',
			callback: () => void this.activateSidePanelView(),
		});

		this.addCommand({
			id: 'add-task',
			name: '添加任务',
			callback: () => {
				new TaskModal(this, null, async (task) => {
					const manager = new TaskManager(this.app, this);
					await manager.createTask(task);
					new Notice('任务已添加');
				}).open();
			},
		});

		this.addCommand({
			id: 'export-habits-csv',
			name: '导出打卡数据为 CSV',
			callback: () => this.exportHabitsCsv(),
		});

		this.addCommand({
			id: 'export-tasks-csv',
			name: '导出任务数据为 CSV',
			callback: () => this.exportTasksCsv(),
		});

		this.addCommand({
			id: 'export-finance-csv',
			name: '导出记账数据为 CSV',
			callback: () => this.exportFinanceCsv(),
		});

		// register 回调 LIFO：最后注册的最先执行，优先拆掉工作区视图
		this.register(() => {
			this.unloading = true;
			this.ribbonIconEl = null;
			markPluginUnloading();
			preserveSettingsOnPluginUnload(this.app);
			detachSeeMeWorkspaceLeaves(this.app);
			destroyModalHost();
		});
	}

	private ensureRibbonIcon(): void {
		if (this.ribbonIconEl?.isConnected) return;

		this.ribbonIconEl = this.addRibbonIcon(SEEME_RIBBON_ICON, '打开 SeeMe', () => {
			void this.activateWorkspace();
		});
	}

	private async activateWorkspace(): Promise<void> {
		await this.openTaskView();
		await this.activateSidePanelView();
	}

	async openTaskView(): Promise<void> {
		const existing = this.app.workspace.getLeavesOfType(TASK_MAIN_VIEW_TYPE);
		if (existing.length > 0) {
			this.app.workspace.revealLeaf(existing[0]!);
			return;
		}

		const leaf = this.app.workspace.getLeaf('tab');
		await leaf.setViewState({
			type: TASK_MAIN_VIEW_TYPE,
			active: true,
		});
		this.app.workspace.revealLeaf(leaf);
	}

	private async activateSidePanelView(): Promise<void> {
		const existing = this.app.workspace.getLeavesOfType(SIDE_PANEL_VIEW_TYPE);
		if (existing.length > 0) {
			this.app.workspace.revealLeaf(existing[0]!);
			return;
		}

		const rightLeaf = this.app.workspace.getRightLeaf(false);
		const leaf = rightLeaf ?? this.app.workspace.getLeaf('split', 'vertical');
		await leaf.setViewState({
			type: SIDE_PANEL_VIEW_TYPE,
			active: true,
		});
		this.app.workspace.revealLeaf(leaf);
	}

	private async exportHabitsCsv(): Promise<void> {
		try {
			const manager = new HabitManager(this);
			const records = await manager.getAllRecords();
			if (records.length === 0) {
				new Notice('没有打卡数据可导出');
				return;
			}
			exportCsvFile(habitsToCsv(records), 'habit-data');
			new Notice('打卡数据已导出为 CSV');
		} catch (err) {
			new Notice('导出失败：' + (err as Error).message);
		}
	}

	private async exportTasksCsv(): Promise<void> {
		try {
			const manager = new TaskManager(this.app, this);
			const tasks = await manager.getTasks();
			if (tasks.length === 0) {
				new Notice('没有任务数据可导出');
				return;
			}
			exportCsvFile(tasksToCsv(tasks), 'tasks');
			new Notice('任务数据已导出为 CSV');
		} catch (err) {
			new Notice('导出失败：' + (err as Error).message);
		}
	}

	private async exportFinanceCsv(): Promise<void> {
		try {
			const manager = new FinanceManager(this.app, this);
			const records = await manager.getRecords();
			if (records.length === 0) {
				new Notice('没有记账数据可导出');
				return;
			}
			exportCsvFile(financeToCsv(records), 'finance');
			new Notice('记账数据已导出为 CSV');
		} catch (err) {
			new Notice('导出失败：' + (err as Error).message);
		}
	}

	onunload() {
		this.unloading = true;
		const app = this.app;

		markPluginUnloading();
		preserveSettingsOnPluginUnload(app);
		detachSeeMeWorkspaceLeaves(app);
		releasePluginBodyState();
		destroyModalHost();
		clearTaskCategoryColorVars();

		window.setTimeout(() => forceCleanupPluginUi(), 400);
	}

	async loadSettings() {
		const data = (await this.loadData()) as Record<string, unknown> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, data);

		if (data?.financeDataPath && !data.financeFolderPath) {
			const legacy = String(data.financeDataPath);
			this.settings.financeFolderPath = legacy.endsWith('.json')
				? legacy.replace(/\.json$/i, '/')
				: legacy.endsWith('/') ? legacy : `${legacy}/`;
		}

		if (data?.habitDataPath != null && data.habitFolderPath == null) {
			this.settings.habitFolderPath = habitFolderFromLegacyDataPath(String(data.habitDataPath));
		}
		this.settings.habitFolderPath = normalizeHabitFolder(
			this.settings.habitFolderPath ?? DEFAULT_SETTINGS.habitFolderPath,
		);

		if (this.settings.defaultHeatmapView === ('week' as string)) {
			this.settings.defaultHeatmapView = 'month';
		}

		if (!this.settings.taskFolderPath) {
			this.settings.taskFolderPath = DEFAULT_SETTINGS.taskFolderPath;
		}
		if (data?.projectsFolder && !data?.taskFolderPath) {
			this.settings.taskFolderPath = 'tasks/';
		}

		if (!this.settings.defaultTaskView) {
			this.settings.defaultTaskView = DEFAULT_SETTINGS.defaultTaskView;
		}

		this.settings.taskWeekStart = normalizeTaskWeekStart(this.settings.taskWeekStart);

		const legacyTop = data?.layoutTopRatio ?? data?.sideTopRatio;
		this.settings.sideTopRatio = clamp(
			Number(legacyTop) || DEFAULT_SETTINGS.sideTopRatio,
			0.2,
			0.85
		);

		this.settings.taskCategoryColors = mergeTaskCategoryColors(
			data?.taskCategoryColors as Partial<TaskCategoryColorSettings> | undefined,
		);
	}

	private async runTaskMigrations(): Promise<void> {
		try {
			await migratePmTasksIfNeeded(this.app, this);
		} catch (err) {
			console.error('[SeeMe] PM task migration failed:', err);
		}
	}

	async saveSettings() {
		if (this.unloading || isPluginUnloading()) return;
		await this.saveData(this.settings);
		applyTaskCategoryColorVars(this.settings.taskCategoryColors);
		this.app.workspace.trigger('seeme:settings-changed');
	}
}
