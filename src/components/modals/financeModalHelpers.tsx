import { FinanceRecord } from '../../types';
import { openModal } from '../../react/modalPortal';
import { FinanceModalDialog } from './FinanceModalDialog';

export function openFinanceEditModal(
	record: FinanceRecord | null,
	onSave: (
		record: Omit<FinanceRecord, 'id' | 'created' | 'updated'> & { id?: string }
	) => void | Promise<void>
): void {
	openModal((close) => (
		<FinanceModalDialog
			open
			record={record}
			onClose={close}
			onSave={(next) => {
				void Promise.resolve(onSave(next));
			}}
		/>
	));
}
