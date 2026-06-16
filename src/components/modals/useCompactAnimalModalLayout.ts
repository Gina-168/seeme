import { useLayoutEffect } from 'react';

export const COMPACT_MODAL_WIDTH_PX = 350;
export const COMPACT_MODAL_FORM_MAX_WIDTH_PX = 228;
export const TASK_MODAL_WIDTH_PX = 520;
export const TASK_MODAL_FORM_MAX_WIDTH_PX = 300;

export interface CompactModalLayoutOptions {
	/** CSS selector for the modal root (e.g. `.htt-habit-numeric-modal`). */
	rootSelector: string;
	widthPx?: number;
	/** Inner content block to cap width; omit to skip form sizing. */
	formSelector?: string;
	formMaxWidthPx?: number;
	/** Shrink form to content width and center in modal body. */
	formFitContent?: boolean;
}

export function useCompactAnimalModalLayout(
	open: boolean,
	{
		rootSelector,
		widthPx = COMPACT_MODAL_WIDTH_PX,
		formSelector,
		formMaxWidthPx = COMPACT_MODAL_FORM_MAX_WIDTH_PX,
		formFitContent = false,
	}: CompactModalLayoutOptions
): void {
	useLayoutEffect(() => {
		if (!open) return;

		let cancelled = false;
		let frames = 0;
		let resizeObserver: ResizeObserver | undefined;

		const applyModalLayout = (): HTMLElement | null => {
			const nodes = document.querySelectorAll<HTMLElement>(rootSelector);
			const root = nodes[nodes.length - 1];
			if (!root) return null;

			const width = `${widthPx}px`;
			root.style.setProperty('width', width, 'important');
			root.style.setProperty('max-width', `min(${width}, calc(100vw - 32px))`, 'important');
			root.style.setProperty('min-width', '0', 'important');
			root.style.setProperty('flex', '0 0 auto', 'important');
			root.style.setProperty('box-sizing', 'border-box', 'important');
			root.style.setProperty('overflow', 'hidden', 'important');

			const clipped = root.querySelector<HTMLElement>('[class*="modalClipped"]');
			if (clipped) {
				clipped.style.setProperty('width', '100%', 'important');
				clipped.style.setProperty('max-width', '100%', 'important');
				clipped.style.setProperty('min-width', '0', 'important');
				clipped.style.setProperty('box-sizing', 'border-box', 'important');
				clipped.style.setProperty('padding-left', '16px', 'important');
				clipped.style.setProperty('padding-right', '16px', 'important');
				clipped.style.setProperty('padding-top', '36px', 'important');
				clipped.style.setProperty('padding-bottom', '24px', 'important');
			}

			if (formSelector) {
				const form = root.querySelector<HTMLElement>(formSelector);
				if (form) {
					form.style.setProperty(
						'width',
						formFitContent ? 'fit-content' : '100%',
						'important',
					);
					form.style.setProperty('min-width', '0', 'important');
					if (formMaxWidthPx != null) {
						form.style.setProperty('max-width', `${formMaxWidthPx}px`, 'important');
					} else {
						form.style.removeProperty('max-width');
					}
				}
			}

			return root;
		};

		const ensureLayout = () => {
			if (cancelled) return;
			const root = applyModalLayout();
			if (!root) {
				if (frames < 12) {
					frames += 1;
					requestAnimationFrame(ensureLayout);
				}
				return;
			}

			resizeObserver?.disconnect();
			resizeObserver = new ResizeObserver(() => {
				applyModalLayout();
			});
			resizeObserver.observe(root);
		};

		ensureLayout();

		return () => {
			cancelled = true;
			resizeObserver?.disconnect();
		};
	}, [open, rootSelector, widthPx, formSelector, formMaxWidthPx, formFitContent]);
}
