import { useCallback, useRef } from 'react';

interface LegacyPanelHostProps<T> {
	className?: string;
	onMount: (el: HTMLElement) => T;
	onUnmount?: (instance: T) => void;
}

/**
 * Mounts legacy DOM/class-based views inside a React tree.
 * Use while migrating panels to React incrementally.
 */
export function LegacyPanelHost<T>({
	className,
	onMount,
	onUnmount,
}: LegacyPanelHostProps<T>) {
	const instanceRef = useRef<T | null>(null);
	const onMountRef = useRef(onMount);
	const onUnmountRef = useRef(onUnmount);
	onMountRef.current = onMount;
	onUnmountRef.current = onUnmount;

	const ref = useCallback((node: HTMLDivElement | null) => {
		if (node) {
			instanceRef.current = onMountRef.current(node);
			return;
		}

		if (instanceRef.current !== null) {
			onUnmountRef.current?.(instanceRef.current);
			instanceRef.current = null;
		}
	}, []);

	return <div ref={ref} className={className} />;
}
