import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

const STORAGE_PREFIX = 'seeme-table-column-order:';

export function useReorderableTableColumns<T extends string>(
	storageKey: string,
	defaultOrder: readonly T[],
): {
	order: T[];
	setOrder: Dispatch<SetStateAction<T[]>>;
	moveColumn: (fromIndex: number, toIndex: number) => void;
} {
	const fullKey = STORAGE_PREFIX + storageKey;

	const [order, setOrder] = useState<T[]>(() => {
		try {
			const raw = localStorage.getItem(fullKey);
			if (!raw) return [...defaultOrder];
			const parsed = JSON.parse(raw) as unknown;
			if (!Array.isArray(parsed)) return [...defaultOrder];
			const valid = parsed.filter((key): key is T =>
				defaultOrder.includes(key as T),
			);
			if (valid.length === 0) return [...defaultOrder];
			const merged = [...valid];
			for (const key of defaultOrder) {
				if (!merged.includes(key)) merged.push(key);
			}
			return merged;
		} catch {
			return [...defaultOrder];
		}
	});

	useEffect(() => {
		localStorage.setItem(fullKey, JSON.stringify(order));
	}, [fullKey, order]);

	const moveColumn = useCallback((fromIndex: number, toIndex: number) => {
		if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
		setOrder((prev) => {
			const next = [...prev];
			const [removed] = next.splice(fromIndex, 1);
			if (!removed) return prev;
			next.splice(toIndex, 0, removed);
			return next;
		});
	}, []);

	return { order, setOrder, moveColumn };
}
