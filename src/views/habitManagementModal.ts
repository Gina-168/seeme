import type SeeMePlugin from '../main';
import { openHabitManagementModal } from '../components/modals/HabitManagementModals';

export class HabitManagementModal {
	private dispose?: () => void;

	constructor(
		private plugin: SeeMePlugin,
		private onSaved: () => void
	) {}

	open(): void {
		this.dispose = openHabitManagementModal(this.plugin, this.onSaved);
	}

	close(): void {
		this.dispose?.();
		this.dispose = undefined;
	}
}
