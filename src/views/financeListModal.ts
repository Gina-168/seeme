import { openFinanceListModal } from '../components/modals/FinanceListModals';
import type SeeMePlugin from '../main';
import { FinanceManager } from '../modules/finance/manager';
import { FinanceRecord } from '../types';

export class FinanceListModal {
	private dispose?: () => void;

	constructor(
		private plugin: SeeMePlugin,
		private manager: FinanceManager,
		private records: FinanceRecord[],
		private onRefresh: () => Promise<void>
	) {}

	open(): void {
		this.dispose = openFinanceListModal(
			this.plugin,
			this.manager,
			this.records,
			this.onRefresh
		);
	}

	close(): void {
		this.dispose?.();
		this.dispose = undefined;
	}
}
