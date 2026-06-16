import { useCallback, useEffect, useRef, useState } from 'react';

const RESIZING_BODY_CLASS = 'htt-task-table-col-resizing';

export type ColumnWidthMap = Record<string, number>;

export interface ColumnResizeStartOptions {
	startWidth: number;
	neighborKey?: string;
	neighborStartWidth?: number;
}

export interface UseResizableTableColumnsOptions {
	minWidth?: number;
	onResizeEnd?: (widths: ColumnWidthMap) => void;
}

/** Scale column widths so their sum matches the container (avoids sticky horizontal scrollbar). */
export function fitTableColumnWidthsToContainer(
	containerWidth: number,
	order: string[],
	current: ColumnWidthMap,
	minWidth = 48,
): ColumnWidthMap | null {
	if (containerWidth <= 0 || order.length === 0) return null;

	const widths = order.map((key) => current[key] ?? minWidth);
	const total = widths.reduce((sum, width) => sum + width, 0);
	if (total <= 0) return null;

	const delta = containerWidth - total;
	if (delta === 0) return null;

	if (Math.abs(delta) <= 1) {
		const firstKey = order[0]!;
		const next = { ...current };
		next[firstKey] = (next[firstKey] ?? minWidth) + delta;
		return next;
	}

	const scale = containerWidth / total;
	const next: ColumnWidthMap = { ...current };
	let newTotal = 0;

	for (const key of order) {
		const scaled = Math.max(minWidth, Math.round((current[key] ?? minWidth) * scale));
		next[key] = scaled;
		newTotal += scaled;
	}

	const remainder = containerWidth - newTotal;
	if (remainder !== 0) {
		const lastKey = order[order.length - 1]!;
		next[lastKey] = Math.max(minWidth, (next[lastKey] ?? minWidth) + remainder);
	}

	return next;
}

export function useResizableTableColumns(
	initialWidths: ColumnWidthMap,
	options?: UseResizableTableColumnsOptions,
): {
	widths: ColumnWidthMap;
	applyWidths: (next: ColumnWidthMap) => void;
	onResizeStart: (
		columnKey: string,
		clientX: number,
		options?: ColumnResizeStartOptions,
	) => void;
} {
	const minWidth = options?.minWidth ?? 48;
	const onResizeEndRef = useRef(options?.onResizeEnd);
	onResizeEndRef.current = options?.onResizeEnd;

	const [widths, setWidths] = useState(initialWidths);
	const widthsRef = useRef(widths);
	widthsRef.current = widths;

	const resizeRef = useRef<{
		columnKey: string;
		neighborKey?: string;
		startX: number;
		startWidth: number;
		neighborStartWidth?: number;
	} | null>(null);

	const applyWidths = useCallback((next: ColumnWidthMap) => {
		widthsRef.current = next;
		setWidths(next);
	}, []);

	useEffect(() => {
		const onMouseMove = (event: MouseEvent) => {
			const active = resizeRef.current;
			if (!active) return;
			const delta = event.clientX - active.startX;

			if (active.neighborKey && active.neighborStartWidth != null) {
				const maxGrow = active.neighborStartWidth - minWidth;
				const maxShrink = active.startWidth - minWidth;
				const clampedDelta = Math.max(-maxShrink, Math.min(maxGrow, delta));
				const nextWidth = active.startWidth + clampedDelta;
				const neighborWidth = active.neighborStartWidth - clampedDelta;
				setWidths((prev) => {
					if (
						prev[active.columnKey] === nextWidth &&
						prev[active.neighborKey!] === neighborWidth
					) {
						return prev;
					}
					const next = {
						...prev,
						[active.columnKey]: nextWidth,
						[active.neighborKey!]: neighborWidth,
					};
					widthsRef.current = next;
					return next;
				});
				return;
			}

			const nextWidth = Math.max(minWidth, active.startWidth + delta);
			setWidths((prev) => {
				if (prev[active.columnKey] === nextWidth) return prev;
				const next = { ...prev, [active.columnKey]: nextWidth };
				widthsRef.current = next;
				return next;
			});
		};

		const endResize = () => {
			if (!resizeRef.current) return;
			resizeRef.current = null;
			document.body.classList.remove(RESIZING_BODY_CLASS);
			onResizeEndRef.current?.(widthsRef.current);
		};

		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', endResize);
		return () => {
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('mouseup', endResize);
			document.body.classList.remove(RESIZING_BODY_CLASS);
		};
	}, [minWidth]);

	const onResizeStart = useCallback(
		(columnKey: string, clientX: number, options?: ColumnResizeStartOptions) => {
			resizeRef.current = {
				columnKey,
				neighborKey: options?.neighborKey,
				startX: clientX,
				startWidth: options?.startWidth ?? widthsRef.current[columnKey] ?? minWidth,
				neighborStartWidth: options?.neighborStartWidth,
			};
			document.body.classList.add(RESIZING_BODY_CLASS);
		},
		[minWidth],
	);

	return { widths, applyWidths, onResizeStart };
}
