import type SeeMePlugin from '../main';
import { FinancePanel } from './FinancePanel';
import { TodayTasksPanel } from './TodayTasksPanel';

interface SideLowerPanelProps {
	plugin: SeeMePlugin;
}

export function SideLowerPanel({ plugin }: SideLowerPanelProps) {
	return (
		<div className="htt-side-lower">
			<FinancePanel plugin={plugin} />
			<TodayTasksPanel plugin={plugin} />
		</div>
	);
}
