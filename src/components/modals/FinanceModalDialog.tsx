import { Button } from 'animal-island-ui';
import { Notice } from 'obsidian';
import { useState } from 'react';
import { NookCalendarPicker } from '../NookCalendarPicker';
import { NookSelect } from '../NookSelect';
import { FinanceRecord } from '../../types';
import { AnimalModal } from './AnimalModal';
import { ModalValueInput } from './ModalValueInput';
import {
	COMPACT_MODAL_WIDTH_PX,
	useCompactAnimalModalLayout,
} from './useCompactAnimalModalLayout';

interface FinanceModalDialogProps {
	open: boolean;
	record: FinanceRecord | null;
	onClose: () => void;
	onSave: (record: Omit<FinanceRecord, 'id' | 'created' | 'updated'> & { id?: string }) => void;
}

export function FinanceModalDialog({ open, record, onClose, onSave }: FinanceModalDialogProps) {
	const [date, setDate] = useState(record?.date ?? new Date().toISOString().slice(0, 10));
	const [type, setType] = useState<'income' | 'expense'>(record?.type ?? 'expense');
	const [category, setCategory] = useState(record?.category ?? '');
	const [amount, setAmount] = useState(record ? String(record.amount) : '');
	const [note, setNote] = useState(record?.note ?? '');
	const id = record?.id ?? `fin-${Date.now()}`;

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-finance-record-modal',
		widthPx: COMPACT_MODAL_WIDTH_PX,
		formSelector: '.htt-finance-edit-form',
	});

	const handleSave = () => {
		const parsed = Number(amount);
		if (!category.trim() || Number.isNaN(parsed)) {
			new Notice('请填写类别和有效金额');
			return;
		}
		onSave({
			id,
			date,
			type,
			category: category.trim(),
			amount: parsed,
			note: note.trim() || undefined,
		});
		onClose();
	};

	return (
		<AnimalModal
			open={open}
			title={record ? '编辑记账记录' : '新增记账记录'}
			centerTitle
			onClose={onClose}
			width={`${COMPACT_MODAL_WIDTH_PX}px`}
			className="htt-finance-modal htt-finance-record-modal htt-compact-animal-modal"
			footer={
				<div className="htt-modal-footer-center">
					<Button type="default" size="small" onClick={onClose}>
						取消
					</Button>
					<Button type="primary" size="small" onClick={handleSave}>
						保存
					</Button>
				</div>
			}
		>
			<div className="htt-habit-edit-form htt-finance-edit-form">
				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">日期：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--calendar">
						<NookCalendarPicker value={date} onChange={setDate} />
					</div>
				</div>
				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">类型：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--select">
						<NookSelect
							value={type}
							options={[
								{ value: 'expense', label: '支出' },
								{ value: 'income', label: '收入' },
							]}
							onChange={setType}
						/>
					</div>
				</div>
				<div className="htt-habit-edit-form-row htt-finance-category-amount-row">
					<span className="htt-habit-edit-label">类别：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput value={category} onChange={setCategory} />
					</div>
					<span className="htt-habit-edit-label">金额：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput type="number" value={amount} onChange={setAmount} />
					</div>
				</div>
				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">备注：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput value={note} onChange={setNote} />
					</div>
				</div>
			</div>
		</AnimalModal>
	);
}
