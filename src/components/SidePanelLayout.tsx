import { useCallback, useEffect, useRef, useState } from 'react';
import type SeeMePlugin from '../main';
import type { HabitMonthLayoutPayload } from '../types/obsidian-events';
import { isPluginUnloading } from '../styles/animalIslandUi';
import { FinancePanel } from './FinancePanel';
import { HabitPanel } from './HabitPanel';
import { TodayTasksPanel } from './TodayTasksPanel';

interface SidePanelLayoutProps {
	plugin: SeeMePlugin;
}

const ROW_RATIO_MIN = 0.2;
const ROW_RATIO_MAX = 0.85;
const RATIO_EPSILON = 0.008;
const MONTH_LAYOUT_PERSIST_MS = 200;
/** 侧栏底部保留高度：记账行 + 今日任务区（避免被习惯月历挤没） */
const SIDE_BOTTOM_STACK_PX = 156;

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function SidePanelLayout({ plugin }: SidePanelLayoutProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const userResizedRef = useRef(false);
	const topRatioRef = useRef(plugin.settings.sideTopRatio);
	const preMonthTopRatioRef = useRef<number | null>(null);
	const monthLayoutActiveRef = useRef(false);
	const monthLayoutPersistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const [topRatio, setTopRatio] = useState(plugin.settings.sideTopRatio);
	topRatioRef.current = topRatio;

	useEffect(() => {
		const ref = plugin.app.workspace.on('seeme:settings-changed', () => {
			setTopRatio(plugin.settings.sideTopRatio);
		});
		return () => plugin.app.workspace.offref(ref);
	}, [plugin]);

	const persistTopRatio = useCallback(
		async (next: number) => {
			if (isPluginUnloading()) return;
			plugin.settings.sideTopRatio = next;
			await plugin.saveSettings();
			setTopRatio(next);
		},
		[plugin]
	);

	const applyTopRatio = useCallback((next: number, persist: boolean) => {
		topRatioRef.current = next;
		containerRef.current?.style.setProperty('--htt-side-top-ratio', String(next));
		setTopRatio(next);
		if (persist) void persistTopRatio(next);
	}, [persistTopRatio]);

	const scheduleMonthLayoutPersist = useCallback(
		(next: number) => {
			if (monthLayoutPersistTimerRef.current) {
				clearTimeout(monthLayoutPersistTimerRef.current);
			}
			topRatioRef.current = next;
			containerRef.current?.style.setProperty('--htt-side-top-ratio', String(next));
			setTopRatio(next);
			monthLayoutPersistTimerRef.current = setTimeout(() => {
				monthLayoutPersistTimerRef.current = null;
				if (isPluginUnloading()) return;
				void persistTopRatio(next);
			}, MONTH_LAYOUT_PERSIST_MS);
		},
		[persistTopRatio]
	);

	useEffect(() => {
		const onRowUnlock = () => {
			userResizedRef.current = false;
		};

		const onHabitMonthLayout = (payload: HabitMonthLayoutPayload) => {
			const container = containerRef.current;

			if (!payload.active) {
				if (monthLayoutActiveRef.current) {
					if (
						!isPluginUnloading() &&
						!userResizedRef.current &&
						preMonthTopRatioRef.current !== null &&
						container
					) {
						applyTopRatio(preMonthTopRatioRef.current, true);
					}
					preMonthTopRatioRef.current = null;
					monthLayoutActiveRef.current = false;
				}
				if (monthLayoutPersistTimerRef.current) {
					clearTimeout(monthLayoutPersistTimerRef.current);
					monthLayoutPersistTimerRef.current = null;
				}
				userResizedRef.current = false;
				return;
			}

			if (!container) return;

			if (!monthLayoutActiveRef.current) {
				preMonthTopRatioRef.current = topRatioRef.current;
				monthLayoutActiveRef.current = true;
				userResizedRef.current = false;
			}

			if (userResizedRef.current) return;

			if (isPluginUnloading()) return;

			const habitBudget = Math.max(
				120,
				container.clientHeight - 6 - SIDE_BOTTOM_STACK_PX,
			);
			const needed = payload.contentHeight + 8;
			const ratio = clamp(needed / habitBudget, ROW_RATIO_MIN, ROW_RATIO_MAX);
			if (Math.abs(ratio - topRatioRef.current) < RATIO_EPSILON) return;
			scheduleMonthLayoutPersist(ratio);
		};

		const layoutRef = plugin.app.workspace.on('htt:habit-month-layout', onHabitMonthLayout);
		const unlockRef = plugin.app.workspace.on('htt:habit-month-row-unlock', onRowUnlock);
		return () => {
			plugin.app.workspace.offref(layoutRef);
			plugin.app.workspace.offref(unlockRef);
			if (monthLayoutPersistTimerRef.current) {
				clearTimeout(monthLayoutPersistTimerRef.current);
			}
		};
	}, [plugin, applyTopRatio, scheduleMonthLayoutPersist]);

	const startRowResize = useCallback(
		(e: React.PointerEvent) => {
			e.preventDefault();
			const container = containerRef.current;
			if (!container) return;
			const rect = container.getBoundingClientRect();
			const habitBudget = Math.max(120, rect.height - 6 - SIDE_BOTTOM_STACK_PX);
			const startY = e.clientY;
			const startRatio = topRatio;

			const onMove = (ev: PointerEvent) => {
				const next = clamp(
					startRatio + (ev.clientY - startY) / habitBudget,
					ROW_RATIO_MIN,
					ROW_RATIO_MAX,
				);
				container.style.setProperty('--htt-side-top-ratio', String(next));
			};

			const onUp = (ev: PointerEvent) => {
				document.removeEventListener('pointermove', onMove);
				document.removeEventListener('pointerup', onUp);
				userResizedRef.current = true;
				const next = clamp(
					startRatio + (ev.clientY - startY) / habitBudget,
					ROW_RATIO_MIN,
					ROW_RATIO_MAX,
				);
				void persistTopRatio(next);
			};

			document.addEventListener('pointermove', onMove);
			document.addEventListener('pointerup', onUp);
		},
		[topRatio, persistTopRatio]
	);

	return (
		<div
			ref={containerRef}
			className="htt-side-layout"
			style={{ '--htt-side-top-ratio': topRatio } as React.CSSProperties}
		>
			<div className="htt-side-cell htt-side-cell-habit">
				<HabitPanel plugin={plugin} />
			</div>
			<div className="htt-splitter htt-splitter-row htt-side-splitter" onPointerDown={startRowResize} />
			<div className="htt-side-cell htt-side-cell-finance">
				<FinancePanel plugin={plugin} />
			</div>
			<div className="htt-side-cell htt-side-cell-today">
				<TodayTasksPanel plugin={plugin} />
			</div>
		</div>
	);
}
