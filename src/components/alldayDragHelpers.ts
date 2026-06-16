import { taskCategoryChipClass } from '../modules/tasks/constants';
import type { TaskRecord } from '../types';
import {
	cacheAlldayColumnRects,
	type AlldayColumnRect,
} from '../utils/taskDates';

export const DRAG_PREVIEW_CLASS = 'htt-task-week-allday-drag-preview';
export const FIXED_GHOST_CLASS = 'htt-drag-ghost-fixed';
export const DRAG_THRESHOLD_PX = 4;
export const MIN_RESIZE_WIDTH_PX = 24;
export const MIN_RESIZE_HEIGHT_PX = 22;

export interface CachedSpanRect {
	left: number;
	right: number;
	top: number;
	height: number;
	width: number;
}

export function getAlldayColumnScope(source: HTMLElement): ParentNode {
	const monthBoard = source.closest('.htt-task-month-board');
	if (monthBoard) return monthBoard;
	const weekBoard = source.closest('.htt-task-week-board--chrome');
	if (weekBoard) return weekBoard;
	return document;
}

export function isMonthDragContext(source: HTMLElement): boolean {
	return !!source.closest('.htt-task-month-board');
}

export function cacheSpanRect(rect: DOMRect): CachedSpanRect {
	return {
		left: rect.left,
		right: rect.right,
		top: rect.top,
		height: rect.height,
		width: rect.width,
	};
}

export function overlayBoundsFromColumns(
	columns: AlldayColumnRect[],
	hostLeft: number,
	hostRight: number,
): { left: number; right: number } {
	if (columns.length === 0) {
		return { left: 0, right: hostRight - hostLeft };
	}
	return {
		left: columns[0]!.left - hostLeft,
		right: columns[columns.length - 1]!.right - hostLeft,
	};
}

export function createFixedSpanGhost(
	rect: CachedSpanRect,
	task: TaskRecord,
	edgeClass: string,
	kindClass: string,
	extraClass?: string,
): HTMLDivElement {
	const categoryClass = taskCategoryChipClass(task.category);
	const ghost = document.createElement('div');
	ghost.className = [
		FIXED_GHOST_CLASS,
		DRAG_PREVIEW_CLASS,
		'htt-task-week-allday-span',
		edgeClass,
		kindClass,
		extraClass,
	]
		.filter(Boolean)
		.join(' ');
	ghost.innerHTML = `<div class="htt-task-week-allday-bar-bg htt-task-calendar-chip htt-task-calendar-chip--cat-${categoryClass} ${edgeClass} ${kindClass}" aria-hidden="true"></div>`;
	ghost.style.position = 'fixed';
	ghost.style.left = `${rect.left}px`;
	ghost.style.top = `${rect.top}px`;
	ghost.style.width = `${rect.width}px`;
	ghost.style.height = `${rect.height}px`;
	ghost.style.transform = '';
	ghost.style.zIndex = '10060';
	ghost.style.margin = '0';
	ghost.style.pointerEvents = 'none';
	document.body.appendChild(ghost);
	return ghost;
}

export function createFixedElementGhost(
	el: HTMLElement,
	rect: DOMRect,
	extraClass?: string,
): HTMLDivElement {
	const ghost = el.cloneNode(true) as HTMLDivElement;
	ghost.classList.add(FIXED_GHOST_CLASS, DRAG_PREVIEW_CLASS);
	if (extraClass) ghost.classList.add(extraClass);
	ghost.style.position = 'fixed';
	ghost.style.left = `${rect.left}px`;
	ghost.style.top = `${rect.top}px`;
	ghost.style.width = `${rect.width}px`;
	ghost.style.height = `${rect.height}px`;
	ghost.style.transform = '';
	ghost.style.zIndex = '10060';
	ghost.style.margin = '0';
	ghost.style.pointerEvents = 'none';
	ghost.style.boxSizing = 'border-box';
	document.body.appendChild(ghost);
	return ghost;
}

export function moveFixedGhost(ghost: HTMLElement, dx: number, dy: number) {
	ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
}

export function moveFixedGhostSized(
	ghost: HTMLElement,
	dx: number,
	dy: number,
	width: number,
	height: number,
) {
	ghost.style.width = `${width}px`;
	ghost.style.height = `${height}px`;
	ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
}

export function clearFixedDragStyles(el: HTMLElement) {
	clearFixedElementStyles(el);
}

export function clearSpanDragStyles(el: HTMLElement) {
	el.classList.remove('is-dragging', 'is-resizing', 'is-resizing-source');
	el.style.removeProperty('transform');
	el.style.removeProperty('transform-origin');
	el.style.removeProperty('width');
	el.style.removeProperty('min-width');
	el.style.removeProperty('max-width');
	el.style.removeProperty('height');
	el.style.removeProperty('z-index');
	el.style.removeProperty('justify-self');
	el.style.removeProperty('position');
	el.style.removeProperty('left');
	el.style.removeProperty('top');
	el.style.removeProperty('right');
	el.style.removeProperty('margin');
	el.style.removeProperty('background');
	el.style.removeProperty('visibility');
	el.style.removeProperty('min-height');
	el.style.removeProperty('display');
	el.style.removeProperty('box-sizing');
	const bar = el.querySelector('.htt-task-week-allday-bar-bg') as HTMLElement | null;
	if (bar) {
		clearFixedBarStyles(bar);
	}
}

export function hideDragSource(el: HTMLElement) {
	el.classList.add('is-dragging', 'is-dragging-source');
}

export function showDragSource(el: HTMLElement) {
	el.classList.remove('is-dragging', 'is-dragging-source');
}

/** 在原元素上平移（保持可见，不建幽灵层、不挂 body） */
export function applySpanMoveTransform(el: HTMLElement, dx: number, dy: number) {
	el.style.zIndex = '10050';
	el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
}

export interface MonthTimedDragSession {
	el: HTMLElement;
	parent: HTMLElement;
	placeholder: Comment;
	pointerOffsetX: number;
	pointerOffsetY: number;
}

/**
 * 月历时段任务拖拽：挂到 body + 固定像素尺寸，避免 width:100% 撑满视口，
 * 并脱离日格列层叠上下文（右拖不会被右侧列盖住）。
 */
export function beginMonthTimedDrag(
	el: HTMLElement,
	clientX: number,
	clientY: number,
): MonthTimedDragSession | null {
	const parent = el.parentElement;
	if (!parent) return null;

	const rect = el.getBoundingClientRect();
	const placeholder = document.createComment('htt-month-timed-drag');
	parent.insertBefore(placeholder, el);
	document.body.appendChild(el);

	el.classList.add('is-dragging');
	el.style.setProperty('position', 'fixed', 'important');
	el.style.setProperty('left', `${rect.left}px`, 'important');
	el.style.setProperty('top', `${rect.top}px`, 'important');
	el.style.setProperty('width', `${rect.width}px`, 'important');
	el.style.setProperty('height', `${rect.height}px`, 'important');
	el.style.setProperty('margin', '0', 'important');
	el.style.setProperty('transform', 'none', 'important');
	el.style.setProperty('z-index', '10050', 'important');
	el.style.setProperty('box-sizing', 'border-box', 'important');
	el.style.setProperty('max-width', 'none', 'important');
	el.style.setProperty('min-width', '0', 'important');
	el.style.setProperty('display', 'block', 'important');
	syncSpanBarLayout(el);

	return {
		el,
		parent,
		placeholder,
		pointerOffsetX: clientX - rect.left,
		pointerOffsetY: clientY - rect.top,
	};
}

export function updateMonthTimedDrag(
	session: MonthTimedDragSession,
	clientX: number,
	clientY: number,
) {
	const left = clientX - session.pointerOffsetX;
	const top = clientY - session.pointerOffsetY;
	session.el.style.setProperty('left', `${left}px`, 'important');
	session.el.style.setProperty('top', `${top}px`, 'important');
	syncSpanBarLayout(session.el);
}

export function endMonthTimedDrag(session: MonthTimedDragSession | null) {
	if (!session) return;
	const { el, parent, placeholder } = session;
	clearSpanDragStyles(el);
	if (placeholder.parentNode === parent) {
		parent.insertBefore(el, placeholder);
		placeholder.remove();
	} else if (el.parentElement === document.body) {
		parent.appendChild(el);
	}
}

/** 拖拽/拉伸时把彩色条铺满 span 可视宽度 */
export function syncSpanBarLayout(span: HTMLElement) {
	const bar = span.querySelector('.htt-task-week-allday-bar-bg') as HTMLElement | null;
	if (!bar) return;

	const spanRect = span.getBoundingClientRect();
	const barCs = getComputedStyle(bar);
	const marginLeft = parseFloat(barCs.marginLeft) || 0;
	const marginRight = parseFloat(barCs.marginRight) || 0;
	const barHeight = parseFloat(barCs.height) || 18;
	const barTop = Math.max(0, (spanRect.height - barHeight) / 2);
	const barWidth = Math.max(4, spanRect.width - marginLeft - marginRight);

	bar.style.setProperty('position', 'absolute', 'important');
	bar.style.setProperty('display', 'block', 'important');
	bar.style.setProperty('left', `${marginLeft}px`, 'important');
	bar.style.setProperty('top', `${barTop}px`, 'important');
	bar.style.setProperty('width', `${barWidth}px`, 'important');
	bar.style.setProperty('height', `${barHeight}px`, 'important');
	bar.style.setProperty('margin', '0', 'important');
	bar.style.setProperty('right', 'auto', 'important');
	bar.style.setProperty('z-index', '1', 'important');
	bar.style.setProperty('box-sizing', 'border-box', 'important');
}

export function pinSpanDragFrame(span: HTMLElement, rect: CachedSpanRect) {
	span.style.justifySelf = 'start';
	span.style.width = `${rect.width}px`;
	span.style.height = `${rect.height}px`;
	span.style.minHeight = `${rect.height}px`;
	span.style.zIndex = '10050';
	syncSpanBarLayout(span);
}

export function clearTimedDragStyles(el: HTMLElement) {
	el.classList.remove('is-dragging', 'is-resizing');
	el.style.removeProperty('transform');
	el.style.removeProperty('z-index');
}

export interface TimedVerticalResizeState {
	el: HTMLElement;
	mode: 'top' | 'bottom';
	anchorTop: number;
	anchorBottom: number;
	pointerOffsetY: number;
	hostTop: number;
}

/** 时间轴任务垂直拉伸：留在列容器内，直接改 top/height（px） */
export function beginTimedVerticalResize(
	el: HTMLElement,
	mode: 'top' | 'bottom',
	clientY: number,
): TimedVerticalResizeState {
	const rect = el.getBoundingClientRect();
	const hostTop = el.parentElement?.getBoundingClientRect().top ?? rect.top;
	el.classList.add('is-resizing');
	el.style.zIndex = '10';
	const pointerOffsetY =
		mode === 'top' ? clientY - rect.top : clientY - rect.bottom;
	return {
		el,
		mode,
		anchorTop: rect.top,
		anchorBottom: rect.bottom,
		pointerOffsetY,
		hostTop,
	};
}

export function updateTimedVerticalResize(
	state: TimedVerticalResizeState,
	clientY: number,
	bounds: { top: number; bottom: number },
): VerticalResizeEdges {
	const { el, mode, pointerOffsetY, anchorTop, anchorBottom, hostTop } = state;

	if (mode === 'top') {
		let top = clientY - pointerOffsetY;
		top = Math.max(
			bounds.top,
			Math.min(top, anchorBottom - MIN_RESIZE_HEIGHT_PX),
		);
		const height = anchorBottom - top;
		el.style.top = `${top - hostTop}px`;
		el.style.height = `${height}px`;
		return { top, bottom: anchorBottom };
	}

	let bottom = clientY - pointerOffsetY;
	bottom = Math.min(
		bounds.bottom,
		Math.max(bottom, anchorTop + MIN_RESIZE_HEIGHT_PX),
	);
	const height = bottom - anchorTop;
	el.style.top = `${anchorTop - hostTop}px`;
	el.style.height = `${height}px`;
	return { top: anchorTop, bottom };
}

export function endTimedVerticalResize(state: TimedVerticalResizeState | null) {
	if (!state) return;
	state.el.classList.remove('is-resizing');
}

export interface SpanResizeEdges {
	left: number;
	right: number;
}

export interface SpanResizeSession {
	span: HTMLElement;
	mode: 'left' | 'right';
	anchorLeft: number;
	anchorRight: number;
	pointerOffsetX: number;
}

export interface VerticalResizeEdges {
	top: number;
	bottom: number;
}

function clearFixedElementStyles(el: HTMLElement) {
	const props = [
		'position',
		'left',
		'top',
		'width',
		'height',
		'margin',
		'margin-left',
		'margin-right',
		'right',
		'z-index',
		'box-sizing',
		'min-width',
		'max-width',
		'transform',
	];
	for (const prop of props) {
		el.style.removeProperty(prop);
		el.style.setProperty(prop, '', 'important');
	}
	for (const prop of props) {
		el.style.removeProperty(prop);
	}
}

function clearFixedBarStyles(bar: HTMLElement) {
	clearFixedElementStyles(bar);
}

/**
 * 周/月跨天拉伸：留在 grid 内，width + transform 跟手（原元素可见且随手移动）。
 */
export function beginSpanResize(
	span: HTMLElement,
	mode: 'left' | 'right',
	clientX: number,
): SpanResizeSession | null {
	const rect = span.getBoundingClientRect();
	span.classList.add('is-resizing');
	pinSpanDragFrame(span, cacheSpanRect(rect));

	const pointerOffsetX =
		mode === 'left' ? clientX - rect.left : clientX - rect.right;

	return {
		span,
		mode,
		anchorLeft: rect.left,
		anchorRight: rect.right,
		pointerOffsetX,
	};
}

export function updateSpanResize(
	session: SpanResizeSession,
	clientX: number,
	bounds: { left: number; right: number },
): SpanResizeEdges {
	const { span, mode, pointerOffsetX, anchorLeft, anchorRight } = session;

	if (mode === 'left') {
		let left = clientX - pointerOffsetX;
		left = Math.max(
			bounds.left,
			Math.min(left, anchorRight - MIN_RESIZE_WIDTH_PX),
		);
		const width = anchorRight - left;
		span.style.width = `${width}px`;
		span.style.transform = `translate3d(${left - anchorLeft}px, 0, 0)`;
		syncSpanBarLayout(span);
		return { left, right: anchorRight };
	}

	let right = clientX - pointerOffsetX;
	right = Math.min(
		bounds.right,
		Math.max(right, anchorLeft + MIN_RESIZE_WIDTH_PX),
	);
	const width = right - anchorLeft;
	span.style.width = `${width}px`;
	span.style.transform = 'translate3d(0, 0, 0)';
	syncSpanBarLayout(span);
	return { left: anchorLeft, right };
}

export function endSpanResize(session: SpanResizeSession | null) {
	if (!session) return;
	session.span.classList.remove('is-resizing');
}

export function removeDragPreviews() {
	document
		.querySelectorAll(
			`.${DRAG_PREVIEW_CLASS}, .${FIXED_GHOST_CLASS}, .htt-task-week-allday-span--drag-layer`,
		)
		.forEach((node) => node.remove());
}

export function cacheScopedAlldayColumnRects(source: HTMLElement): AlldayColumnRect[] {
	return cacheAlldayColumnRects(getAlldayColumnScope(source));
}

export function positionFixedResizeGhost(
	ghost: HTMLElement,
	mode: 'left' | 'right',
	clientX: number,
	baseRect: CachedSpanRect,
	weekBounds: { left: number; right: number },
) {
	const anchorLeft = baseRect.left;
	const anchorRight = baseRect.right;

	if (mode === 'left') {
		const left = Math.max(
			weekBounds.left,
			Math.min(clientX, anchorRight - MIN_RESIZE_WIDTH_PX),
		);
		moveFixedGhostSized(ghost, left - anchorLeft, 0, anchorRight - left, baseRect.height);
		return;
	}

	const right = Math.min(
		weekBounds.right,
		Math.max(clientX, anchorLeft + MIN_RESIZE_WIDTH_PX),
	);
	moveFixedGhostSized(ghost, 0, 0, right - anchorLeft, baseRect.height);
}
