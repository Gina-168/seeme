import { useEffect, type RefObject } from 'react';

function collectViewportTargets(root: HTMLElement): HTMLElement[] {
	const targets = new Set<HTMLElement>();
	targets.add(root);

	const viewContent = root.closest('.view-content');
	if (viewContent instanceof HTMLElement) targets.add(viewContent);

	const leaf = root.closest('.workspace-leaf-content');
	if (leaf instanceof HTMLElement) targets.add(leaf);

	return [...targets];
}

function lockWindowScroll(): void {
	if (window.scrollY !== 0 || window.scrollX !== 0) {
		window.scrollTo(0, 0);
	}
	if (document.documentElement.scrollTop !== 0) {
		document.documentElement.scrollTop = 0;
	}
	if (document.body.scrollTop !== 0) {
		document.body.scrollTop = 0;
	}
}

/**
 * 移动端键盘弹出时同步插件根节点与 Obsidian leaf 高度，并压制 iOS 整页滚动。
 */
export function useMobileKeyboardViewport(
	rootRef: RefObject<HTMLElement | null>,
	enabled: boolean,
): void {
	useEffect(() => {
		if (!enabled) return;
		const root = rootRef.current;
		const vv = window.visualViewport;
		if (!root || !vv) return;

		const targets = collectViewportTargets(root);

		const apply = () => {
			const height = vv.height;
			const top = vv.offsetTop;
			const width = vv.width;
			const left = vv.offsetLeft;

			root.style.setProperty('--htt-vv-height', `${height}px`);
			root.style.setProperty('--htt-vv-offset-top', `${top}px`);
			root.style.setProperty('--htt-vv-width', `${width}px`);
			root.style.setProperty('--htt-vv-offset-left', `${left}px`);

			for (const el of targets) {
				el.style.position = 'fixed';
				el.style.top = `${top}px`;
				el.style.left = `${left}px`;
				el.style.width = `${width}px`;
				el.style.height = `${height}px`;
				el.style.maxHeight = `${height}px`;
				el.style.overflow = 'hidden';
				el.style.boxSizing = 'border-box';
			}

			lockWindowScroll();
		};

		const onViewportChange = () => {
			lockWindowScroll();
			apply();
		};

		vv.addEventListener('resize', onViewportChange);
		vv.addEventListener('scroll', onViewportChange);
		window.addEventListener('scroll', onViewportChange, { passive: true });
		onViewportChange();

		const intervalId = window.setInterval(onViewportChange, 120);

		return () => {
			window.clearInterval(intervalId);
			vv.removeEventListener('resize', onViewportChange);
			vv.removeEventListener('scroll', onViewportChange);
			window.removeEventListener('scroll', onViewportChange);

			root.style.removeProperty('--htt-vv-height');
			root.style.removeProperty('--htt-vv-offset-top');
			root.style.removeProperty('--htt-vv-width');
			root.style.removeProperty('--htt-vv-offset-left');

			for (const el of targets) {
				el.style.position = '';
				el.style.top = '';
				el.style.left = '';
				el.style.width = '';
				el.style.height = '';
				el.style.maxHeight = '';
				el.style.overflow = '';
			}
		};
	}, [enabled, rootRef]);
}

export function resetScrollAncestors(element: HTMLElement): void {
	lockWindowScroll();

	const viewContent = element.closest('.view-content');
	if (viewContent instanceof HTMLElement && viewContent.scrollTop !== 0) {
		viewContent.scrollTop = 0;
	}

	let parent: HTMLElement | null = element.parentElement;
	while (parent) {
		if (parent.scrollTop !== 0) parent.scrollTop = 0;
		parent = parent.parentElement;
	}
}
