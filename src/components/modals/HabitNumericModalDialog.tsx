import { Button } from 'animal-island-ui';
import { Notice } from 'obsidian';
import { useEffect, useState } from 'react';
import { AnimalModal } from './AnimalModal';
import { ModalValueInput } from './ModalValueInput';
import {
	COMPACT_MODAL_WIDTH_PX,
	useCompactAnimalModalLayout,
} from './useCompactAnimalModalLayout';

interface HabitNumericModalDialogProps {
	open: boolean;
	title: string;
	defaultValue: number;
	onClose: () => void;
	onSubmit: (value: number) => void;
}

export function HabitNumericModalDialog({
	open,
	title,
	defaultValue,
	onClose,
	onSubmit,
}: HabitNumericModalDialogProps) {
	const [value, setValue] = useState(String(defaultValue));

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-habit-numeric-modal',
		widthPx: COMPACT_MODAL_WIDTH_PX,
		formSelector: '.htt-habit-edit-form',
	});

	useEffect(() => {
		if (open) setValue(String(defaultValue));
	}, [open, defaultValue]);

	const handleSave = () => {
		const num = Number(value);
		if (Number.isNaN(num)) {
			new Notice('请输入有效数值');
			return;
		}
		onSubmit(num);
		onClose();
	};

	return (
		<AnimalModal
			open={open}
			title={title}
			centerTitle
			onClose={onClose}
			width={`${COMPACT_MODAL_WIDTH_PX}px`}
			className="htt-habit-numeric-modal htt-compact-animal-modal"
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
					<span className="htt-habit-edit-label">数值：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput type="number" value={value} onChange={setValue} />
					</div>
				</div>
			</div>
		</AnimalModal>
	);
}
