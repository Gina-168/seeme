import { useCallback, useEffect, useState } from 'react';
import {
	DEFAULT_KANBAN_CARD_VISIBILITY,
	loadKanbanCardVisibility,
	saveKanbanCardVisibility,
	type KanbanCardFieldVisibility,
} from '../utils/kanbanCardDisplay';

export function useKanbanCardVisibility(): {
	visibility: KanbanCardFieldVisibility;
	setVisibility: (next: KanbanCardFieldVisibility) => void;
} {
	const [visibility, setVisibilityState] = useState<KanbanCardFieldVisibility>(
		loadKanbanCardVisibility,
	);

	useEffect(() => {
		saveKanbanCardVisibility(visibility);
	}, [visibility]);

	const setVisibility = useCallback((next: KanbanCardFieldVisibility) => {
		setVisibilityState(next);
	}, []);

	return { visibility, setVisibility };
}
