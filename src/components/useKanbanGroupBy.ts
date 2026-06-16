import { useCallback, useEffect, useState } from 'react';
import {
	loadKanbanGroupBy,
	saveKanbanGroupBy,
	type KanbanGroupByKey,
} from '../utils/kanbanCardDisplay';

export function useKanbanGroupBy(): {
	groupBy: KanbanGroupByKey;
	setGroupBy: (next: KanbanGroupByKey) => void;
} {
	const [groupBy, setGroupByState] = useState<KanbanGroupByKey>(loadKanbanGroupBy);

	useEffect(() => {
		saveKanbanGroupBy(groupBy);
	}, [groupBy]);

	const setGroupBy = useCallback((next: KanbanGroupByKey) => {
		setGroupByState(next);
	}, []);

	return { groupBy, setGroupBy };
}
