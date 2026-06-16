import { FinanceRecord } from '../types';
import { openFinanceEditModal } from '../components/modals/financeModalHelpers';

export class FinanceModal {
	constructor(
		private record: FinanceRecord | null,
		private onSave: (
			record: Omit<FinanceRecord, 'id' | 'created' | 'updated'> & { id?: string }
		) => void | Promise<void>
	) {}

	open(): void {
		openFinanceEditModal(this.record, this.onSave);
	}

	close(): void {
		/* stacked modal — dispose handled per openModal instance */
	}
}
