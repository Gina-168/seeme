import { useCallback, useEffect, useRef, useState } from 'react';
import { HabitDefinition, HabitRecord, HeatmapViewType } from '../types';
import { HabitThemeColors } from '../utils/habitColors';
import { prefersCoarsePointer, useMobileLayout } from '../utils/mobile';
import {
	drawHabitHeatmap,
	getHeatmapTooltipText,
	getYearViewScrollLeft,
	HeatmapLayout,
} from '../utils/habitHeatmapEngine';

interface HabitHeatmapCanvasProps {
	habit: HabitDefinition;
	records: HabitRecord[];
	view: HeatmapViewType;
	viewYear: number;
	active?: boolean;
	onCellClick: (date: string) => void;
}

export function HabitHeatmapCanvas({
	habit,
	records,
	view,
	viewYear,
	active = true,
	onCellClick,
}: HabitHeatmapCanvasProps) {
	const isMobile = useMobileLayout();
	const preferTouch = prefersCoarsePointer();
	const wrapRef = useRef<HTMLDivElement>(null);
	const scrollContentRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const colorsRef = useRef<HabitThemeColors | null>(null);
	const layoutRef = useRef<HeatmapLayout | null>(null);
	const onCellClickRef = useRef(onCellClick);
	const shouldAutoScrollYear = useRef(true);
	const [tooltip, setTooltip] = useState<{ text: string; left: number; top: number } | null>(null);

	onCellClickRef.current = onCellClick;

	useEffect(() => {
		if (!active) return;
		shouldAutoScrollYear.current = true;
	}, [active, view, habit.name, viewYear]);

	const redraw = useCallback(() => {
		if (!active) return;
		const canvas = canvasRef.current;
		const wrap = wrapRef.current;
		const scrollContent = scrollContentRef.current;
		if (!canvas || !wrap) return;

		colorsRef.current = new HabitThemeColors(wrap);

		layoutRef.current = drawHabitHeatmap(canvas, colorsRef.current, habit, records, view, {
			onHover: (hit) => {
				if (!hit || !layoutRef.current) {
					setTooltip(null);
					return;
				}
				setTooltip({
					text: getHeatmapTooltipText(hit, habit, records, view, layoutRef.current),
					left: hit.localX + 12,
					top: hit.localY + 12,
				});
			},
			onCellClick: (date) => onCellClickRef.current(date),
		}, { viewYear, touchFriendly: isMobile, preferTouch });

		if (view === 'year' && layoutRef.current && scrollContent) {
			const { contentWidth, contentHeight } = layoutRef.current;
			if (contentWidth) {
				scrollContent.style.width = `${contentWidth}px`;
				scrollContent.style.minWidth = `${contentWidth}px`;
			}
			if (contentHeight) {
				scrollContent.style.height = `${contentHeight}px`;
				scrollContent.style.minHeight = `${contentHeight}px`;
			}
		} else if (scrollContent) {
			scrollContent.style.width = '';
			scrollContent.style.minWidth = '';
			scrollContent.style.height = '';
			scrollContent.style.minHeight = '';
		}

		if (view === 'year' && layoutRef.current && wrap && shouldAutoScrollYear.current) {
			const currentYear = new Date().getFullYear();
			const scrollRef =
				viewYear === currentYear ? new Date() : new Date(viewYear, 0, 1);
			wrap.scrollLeft = getYearViewScrollLeft(layoutRef.current, wrap.clientWidth, scrollRef);
			shouldAutoScrollYear.current = false;
		}
	}, [active, habit, records, view, viewYear, isMobile, preferTouch]);

	useEffect(() => {
		if (!active) {
			setTooltip(null);
			return;
		}
		redraw();
	}, [active, redraw]);

	useEffect(() => {
		if (!active) return;
		const wrap = wrapRef.current;
		if (!wrap) return;
		const observer = new ResizeObserver(() => redraw());
		observer.observe(wrap);
		return () => observer.disconnect();
	}, [active, redraw]);

	return (
		<div
			ref={wrapRef}
			className={`htt-heatmap-canvas-wrap${view === 'year' ? ' htt-heatmap-canvas-wrap--year' : ''}`}
		>
			<div
				ref={scrollContentRef}
				className={view === 'year' ? 'htt-heatmap-year-scroll-content' : undefined}
			>
				<canvas ref={canvasRef} className="htt-heatmap-canvas htt-heatmap-canvas--touch" />
			</div>
			{tooltip && (
				<div
					className="htt-tooltip"
					style={{ display: 'block', left: tooltip.left, top: tooltip.top }}
				>
					{tooltip.text}
				</div>
			)}
		</div>
	);
}
