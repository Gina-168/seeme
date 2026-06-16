import { Button, Radio } from 'animal-island-ui';
import { EventRef, TAbstractFile, TFile } from 'obsidian';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type SeeMePlugin from '../main';
import { HabitManager } from '../modules/habit/manager';
import { HabitRecord, HeatmapViewType, type HabitDefinition } from '../types';
import { getHabitStreak, getStreakReferenceDate, getYearProgress } from '../utils/habitStats';
import { HabitManagementModal } from '../views/habitManagementModal';
import { handleHabitDayClick } from '../utils/habitCellClick';
import { getHabitDataFilePath } from '../utils/habitPaths';
import { isPluginUnloading } from '../styles/animalIslandUi';
import { HabitHeatmapCanvas } from './HabitHeatmapCanvas';
import { HabitMonthGrid } from './HabitMonthGrid';
import { HabitDropdown } from './HabitDropdown';
import { HabitPeriodPicker } from './HabitPeriodPicker';
import { PanelSection } from './PanelCard';

interface HabitPanelProps {
	plugin: SeeMePlugin;
}

export function HabitPanel({ plugin }: HabitPanelProps) {
	const manager = useMemo(() => new HabitManager(plugin), [plugin]);
	const [records, setRecords] = useState<HabitRecord[]>([]);
	const [settingsVersion, setSettingsVersion] = useState(0);
	const [currentView, setCurrentView] = useState<HeatmapViewType>(
		plugin.settings.defaultHeatmapView
	);
	const [currentHabit, setCurrentHabit] = useState<string | null>(
		plugin.settings.habits[0]?.name ?? null
	);
	const [viewMonth, setViewMonth] = useState(() => {
		const now = new Date();
		return new Date(now.getFullYear(), now.getMonth(), 1);
	});
	const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
	const defaultViewRef = useRef(plugin.settings.defaultHeatmapView);

	const [habits, setHabits] = useState<HabitDefinition[]>(() => [...plugin.settings.habits]);
	const habitsKey = useMemo(() => habits.map((h) => h.name).join('\0'), [habits]);
	const habitDef = habits.find((h) => h.name === currentHabit);

	const syncHabitsFromSettings = useCallback(() => {
		setHabits([...plugin.settings.habits]);
		setSettingsVersion((v) => v + 1);
	}, [plugin]);

	const loadRecords = useCallback(async () => {
		const data = await manager.getAllRecords();
		setRecords(data);
	}, [manager]);

	useEffect(() => {
		void loadRecords();
	}, [loadRecords]);

	useEffect(() => {
		if (habits.length === 0) {
			setCurrentHabit(null);
			return;
		}
		if (!currentHabit || !habits.some((h) => h.name === currentHabit)) {
			setCurrentHabit(habits[0]!.name);
		}
	}, [habits, currentHabit, settingsVersion]);

	useEffect(() => {
		const dataPath = getHabitDataFilePath(plugin.settings.habitFolderPath);
		const onVaultChange = (file: TAbstractFile) => {
			if (file instanceof TFile && file.path === dataPath) void loadRecords();
		};
		const onSettingsChanged = () => {
			syncHabitsFromSettings();
			void loadRecords();
			const nextDefault = plugin.settings.defaultHeatmapView;
			if (nextDefault !== defaultViewRef.current) {
				defaultViewRef.current = nextDefault;
				setCurrentView(nextDefault);
			}
		};

		const vaultRefs: EventRef[] = [
			plugin.app.vault.on('modify', onVaultChange),
			plugin.app.vault.on('create', onVaultChange),
			plugin.app.vault.on('delete', onVaultChange),
			plugin.app.vault.on('rename', (file, oldPath) => {
				if (file.path === dataPath || oldPath === dataPath) void loadRecords();
			}),
		];
		const settingsRef = plugin.app.workspace.on('seeme:settings-changed', onSettingsChanged);
		const habitsChangedRef = plugin.app.workspace.on('seeme:habits-changed', onSettingsChanged);
		const recordsChangedRef = plugin.app.workspace.on('seeme:habit-records-changed', () => {
			void loadRecords();
		});

		return () => {
			vaultRefs.forEach((ref) => plugin.app.vault.offref(ref));
			plugin.app.workspace.offref(settingsRef);
			plugin.app.workspace.offref(habitsChangedRef);
			plugin.app.workspace.offref(recordsChangedRef);
		};
	}, [plugin, loadRecords, syncHabitsFromSettings, plugin.settings.habitFolderPath]);

	const handleRecordsChange = useCallback(async () => {
		await loadRecords();
	}, [loadRecords]);

	const handleCellClick = useCallback(
		(date: string) => {
			if (!habitDef) return;
			const record = records.find(
				(r) => r.date === date && r.habitName === habitDef.name
			);
			handleHabitDayClick(
				plugin.app,
				manager,
				habitDef,
				date,
				record?.value,
				handleRecordsChange
			);
		},
		[habitDef, manager, plugin.app, records, handleRecordsChange]
	);

	const openHabitManagement = useCallback(() => {
		new HabitManagementModal(plugin, syncHabitsFromSettings).open();
	}, [plugin, syncHabitsFromSettings]);

	const rootRef = useRef<HTMLDivElement>(null);
	const monthLayoutInactive = { contentHeight: 0, active: false } as const;

	useEffect(() => {
		return () => {
			if (isPluginUnloading()) return;
			plugin.app.workspace.trigger('htt:habit-month-layout', monthLayoutInactive);
		};
	}, [plugin]);

	useEffect(() => {
		if (isPluginUnloading()) return;
		if (currentView !== 'month' || habits.length === 0) {
			plugin.app.workspace.trigger('htt:habit-month-layout', monthLayoutInactive);
			return;
		}

		plugin.app.workspace.trigger('htt:habit-month-row-unlock');

		const el = rootRef.current;
		if (!el) return;

		let rafId = 0;
		let debounceTimer: ReturnType<typeof setTimeout> | undefined;

		const report = () => {
			if (isPluginUnloading()) return;
			plugin.app.workspace.trigger('htt:habit-month-layout', {
				contentHeight: el.getBoundingClientRect().height,
				active: true,
			});
		};

		const scheduleReport = () => {
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(report);
		};

		const debouncedReport = () => {
			if (debounceTimer) clearTimeout(debounceTimer);
			debounceTimer = setTimeout(scheduleReport, 48);
		};

		rafId = requestAnimationFrame(() => {
			rafId = requestAnimationFrame(scheduleReport);
		});

		const observer = new ResizeObserver(debouncedReport);
		observer.observe(el);
		return () => {
			cancelAnimationFrame(rafId);
			if (debounceTimer) clearTimeout(debounceTimer);
			observer.disconnect();
		};
	}, [currentView, habitsKey, viewMonth, records, settingsVersion, plugin]);

	return (
		<div
			ref={rootRef}
			className={`htt-habit-heatmap${currentView === 'month' ? ' htt-habit-heatmap--month' : ''}${currentView === 'year' ? ' htt-habit-heatmap--year' : ''}`}
		>
			<div className="htt-habit-header-stack">
				<div className="htt-section-header htt-habit-header-row-title">
					<Button
						type="default"
						size="small"
						className="htt-habit-title-btn"
						onClick={openHabitManagement}
						title="管理习惯"
					>
						习惯打卡
					</Button>
				</div>
				<div className="htt-habit-header-row-view">
					<Radio
						size="small"
						direction="horizontal"
						className="htt-view-radio"
						value={currentView}
						options={[
							{ label: '月', value: 'month' },
							{ label: '年', value: 'year' },
						]}
						onChange={(value) => setCurrentView(value as HeatmapViewType)}
					/>
				</div>
				<div className="htt-habit-header-row-period">
					{currentView === 'month' && (
						<HabitPeriodPicker
							mode="year-month"
							year={viewMonth.getFullYear()}
							month={viewMonth.getMonth() + 1}
							onChange={(year, month) =>
								setViewMonth(new Date(year, month - 1, 1))
							}
						/>
					)}
					{currentView === 'year' && (
						<HabitPeriodPicker
							mode="year"
							year={viewYear}
							onChange={setViewYear}
						/>
					)}
				</div>
				{currentView === 'year' && (
					<div className="htt-habit-header-row-year-meta">
						{habits.length > 0 ? (
							<HabitDropdown
								options={habits.map((h) => h.name)}
								value={currentHabit}
								onChange={setCurrentHabit}
								placeholder="选择习惯"
							/>
						) : (
							<span className="htt-empty-inline">暂无习惯</span>
						)}
						{habitDef && (
							<div className="htt-habit-stats">
								<span className="htt-stat-chip">
									连续 {getHabitStreak(
										records,
										habitDef.name,
										getStreakReferenceDate(viewYear)
									)} 天
								</span>
								<span className="htt-stat-chip">
									{getYearProgress(records, habitDef, viewYear).label}
								</span>
							</div>
						)}
					</div>
				)}
			</div>

			{habits.length === 0 && (
				<span className="htt-empty-inline">请先在设置中添加习惯</span>
			)}

			{habits.length > 0 && (
				<PanelSection className="htt-heatmap-section">
					<div
						className="htt-habit-month-view-host"
						hidden={currentView !== 'month'}
						aria-hidden={currentView !== 'month'}
					>
						<HabitMonthGrid
							key={habitsKey}
							plugin={plugin}
							habits={habits}
							records={records}
							manager={manager}
							viewMonth={viewMonth}
							onRecordsChange={handleRecordsChange}
						/>
					</div>
					{habitDef && (
						<div
							className="htt-habit-year-view-host"
							hidden={currentView !== 'year'}
							aria-hidden={currentView !== 'year'}
						>
							<HabitHeatmapCanvas
								habit={habitDef}
								records={records}
								view="year"
								viewYear={viewYear}
								active={currentView === 'year'}
								onCellClick={handleCellClick}
							/>
						</div>
					)}
				</PanelSection>
			)}
		</div>
	);
}
