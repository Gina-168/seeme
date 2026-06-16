import { Button, Checkbox } from 'animal-island-ui';
import { useEffect, useState } from 'react';
import { openModal } from '../../react/modalPortal';
import {
	KANBAN_CARD_FIELD_ORDER,
	type KanbanCardFieldKey,
	type KanbanCardFieldVisibility,
} from '../../utils/kanbanCardDisplay';
import { TASK_TABLE_COLUMN_DEFS } from '../taskTableColumns';
import { AnimalModal } from './AnimalModal';
import {
	COMPACT_MODAL_WIDTH_PX,
	useCompactAnimalModalLayout,
} from './useCompactAnimalModalLayout';

interface KanbanDisplayConfigDialogProps {
	open: boolean;
	visibility: KanbanCardFieldVisibility;
	onClose: () => void;
	onSave: (visibility: KanbanCardFieldVisibility) => void;
}

function visibilityToCheckedKeys(visibility: KanbanCardFieldVisibility): KanbanCardFieldKey[] {
	return KANBAN_CARD_FIELD_ORDER.filter((key) => visibility[key]);
}

function checkedKeysToVisibility(keys: string[]): KanbanCardFieldVisibility {
	const set = new Set(keys);
	return {
		status: set.has('status'),
		start: set.has('start'),
		end: set.has('end'),
		tags: set.has('tags'),
		category: set.has('category'),
		priority: set.has('priority'),
	};
}

function KanbanDisplayConfigDialog({
	open,
	visibility,
	onClose,
	onSave,
}: KanbanDisplayConfigDialogProps) {
	const [checkedKeys, setCheckedKeys] = useState<KanbanCardFieldKey[]>(() =>
		visibilityToCheckedKeys(visibility),
	);

	useEffect(() => {
		if (open) {
			setCheckedKeys(visibilityToCheckedKeys(visibility));
		}
	}, [open, visibility]);

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-kanban-display-config-modal',
		widthPx: COMPACT_MODAL_WIDTH_PX,
		formSelector: '.htt-kanban-display-config-form',
	});

	const checkboxOptions = KANBAN_CARD_FIELD_ORDER.map((key) => ({
		value: key,
		label: TASK_TABLE_COLUMN_DEFS[key].label,
	}));

	const handleSave = () => {
		onSave(checkedKeysToVisibility(checkedKeys));
		onClose();
	};

	return (
		<AnimalModal
			open={open}
			title="看板显示配置"
			centerTitle
			onClose={onClose}
			width={`${COMPACT_MODAL_WIDTH_PX}px`}
			className="htt-habit-management-modal htt-kanban-display-config-modal htt-compact-animal-modal"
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
			<div className="htt-kanban-display-config-form">
				<p className="htt-kanban-display-config-hint">
					勾选要在看板卡片上显示的属性（标题始终显示）。
				</p>
				<Checkbox
					size="small"
					direction="vertical"
					className="htt-kanban-display-config-checks"
					value={checkedKeys}
					options={checkboxOptions}
					onChange={(values) => setCheckedKeys(values as KanbanCardFieldKey[])}
				/>
			</div>
		</AnimalModal>
	);
}

export function openKanbanDisplayConfigModal(
	visibility: KanbanCardFieldVisibility,
	onSave: (visibility: KanbanCardFieldVisibility) => void,
): () => void {
	return openModal((close) => (
		<KanbanDisplayConfigDialog
			open
			visibility={visibility}
			onClose={close}
			onSave={onSave}
		/>
	));
}
