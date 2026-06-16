import { Platform } from 'obsidian';
import { useSyncExternalStore } from 'react';

/** 窄屏与手机统一走移动端单列 Tab 布局 */
export const MOBILE_LAYOUT_MAX_WIDTH = 768;

export function isMobileLayout(): boolean {
	if (typeof window === 'undefined') {
		return Platform.isMobile;
	}
	if (Platform.isMobileApp) return true;
	return window.innerWidth <= MOBILE_LAYOUT_MAX_WIDTH;
}

function subscribeMobileLayout(onStoreChange: () => void): () => void {
	window.addEventListener('resize', onStoreChange);
	return () => window.removeEventListener('resize', onStoreChange);
}

export function useMobileLayout(): boolean {
	return useSyncExternalStore(subscribeMobileLayout, isMobileLayout, () => Platform.isMobile);
}

export function prefersCoarsePointer(): boolean {
	if (typeof window === 'undefined') return Platform.isMobile;
	return window.matchMedia('(pointer: coarse)').matches || Platform.isMobile;
}
