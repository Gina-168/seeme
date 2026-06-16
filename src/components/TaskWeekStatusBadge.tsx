import type { MouseEvent, PointerEvent } from 'react';
import { TASK_STATUSES } from '../modules/tasks/constants';
import type { TaskStatus } from '../types';
import { NookSelect } from './NookSelect';

interface TaskWeekStatusBadgeProps {
	status: TaskStatus;
	onChange: (status: TaskStatus) => void;
}

export function TaskWeekStatusBadge({ status, onChange }: TaskWeekStatusBadgeProps) {
	const stopBubble = (event: MouseEvent | PointerEvent) => {
		event.stopPropagation();
	};

	return (
		<div
			className={`htt-task-week-status-badge htt-task-week-status-badge--${status}`}
			onPointerDown={stopBubble}
			onMouseDown={stopBubble}
			onClick={stopBubble}
		>
			<span className="htt-task-week-status-dot" aria-hidden />
			<NookSelect
				className="htt-task-week-status-select"
				menuMinWidth={80}
				value={status}
				options={TASK_STATUSES.map((item) => ({
					value: item.id,
					label: item.label,
				}))}
				onChange={(value) => onChange(value as TaskStatus)}
			/>
		</div>
	);
}
