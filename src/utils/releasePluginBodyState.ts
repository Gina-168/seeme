const BODY_DRAG_CLASSES = [
	'htt-task-month-dragging-timed',
	'htt-task-week-dragging-span-move',
	'htt-task-week-dragging-span-resize',
	'htt-task-week-dragging-move',
	'htt-task-week-dragging-resize',
	'htt-task-table-col-resizing',
] as const;

/** Undo global side effects from animal-island Modal (body overflow) and drag helpers. */
export function releasePluginBodyState(): void {
	document.body.style.overflow = '';
	for (const cls of BODY_DRAG_CLASSES) {
		document.body.classList.remove(cls);
	}
}
