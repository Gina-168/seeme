import { HabitNumericModalDialog } from '../components/modals/HabitNumericModalDialog';
import { App } from 'obsidian';
import { openModal } from '../react/modalPortal';

export class HabitNumericModal {
	private dispose?: () => void;

	constructor(
		_app: App,
		private title: string,
		private defaultValue: number,
		private onSubmit: (value: number) => void
	) {}

	open(): void {
		this.dispose = openModal((close) => (
			<HabitNumericModalDialog
				open
				title={this.title}
				defaultValue={this.defaultValue}
				onClose={close}
				onSubmit={this.onSubmit}
			/>
		));
	}

	close(): void {
		this.dispose?.();
		this.dispose = undefined;
	}
}
