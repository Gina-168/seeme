import { TaskModalDialog } from '../components/modals/TaskModalDialog';
import type SeeMePlugin from '../main';
import { openModal } from '../react/modalPortal';
import { TaskCreateDefaults, TaskRecord } from '../types';

export class TaskModal {
	private dispose?: () => void;

	constructor(
		_plugin: SeeMePlugin,
		private task: TaskRecord | null,
		private onSave: (task: Omit<TaskRecord, 'created' | 'updated'> & { id: string }) => void,
		private forcedParentId?: string,
		private onDelete?: () => void,
		private createDefaults?: TaskCreateDefaults
	) {}

	open(): void {
		this.dispose = openModal((close) => (
			<TaskModalDialog
				open
				task={this.task}
				createDefaults={this.createDefaults}
				forcedParentId={this.forcedParentId}
				onClose={close}
				onSave={this.onSave}
				onDelete={
					this.task && this.onDelete
						? () => {
								this.onDelete?.();
								close();
							}
						: undefined
				}
			/>
		));
	}

	close(): void {
		this.dispose?.();
		this.dispose = undefined;
	}
}
