import { Button } from 'animal-island-ui';
import { NookSelect } from '../NookSelect';
import { ModalValueInput } from './ModalValueInput';
import { Notice } from 'obsidian';
import { useState } from 'react';
import type SeeMePlugin from '../../main';
import { HabitDefinition } from '../../types';
import { openModal } from '../../react/modalPortal';
import { AnimalModal } from './AnimalModal';
import {
	COMPACT_MODAL_WIDTH_PX,
	useCompactAnimalModalLayout,
} from './useCompactAnimalModalLayout';

const HABIT_MANAGEMENT_MODAL_WIDTH_PX = 520;

function formatHabitMeta(habit: HabitDefinition): string {
	const typeLabel = habit.type === 'boolean' ? '布尔' : '数字';
	return habit.unit ? `（${typeLabel}·${habit.unit}）` : `（${typeLabel}）`;
}

interface HabitEditDialogProps {
	open: boolean;
	habit: HabitDefinition | null;
	onClose: () => void;
	onSave: (habit: HabitDefinition) => void;
}

function HabitEditDialog({ open, habit, onClose, onSave }: HabitEditDialogProps) {
	const [name, setName] = useState(habit?.name ?? '');
	const [type, setType] = useState<'boolean' | 'numeric'>(habit?.type ?? 'boolean');
	const [unit, setUnit] = useState(habit?.unit ?? '');

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-habit-edit-modal',
		widthPx: COMPACT_MODAL_WIDTH_PX,
		formSelector: '.htt-habit-edit-form',
	});

	const handleSave = () => {
		if (!name.trim()) {
			new Notice('请填写习惯名称');
			return;
		}
		const { defaultValue: _dv, targetValue: _tv, ...rest } = habit ?? {};
		onSave({
			...rest,
			name: name.trim(),
			type,
			unit: unit.trim() || undefined,
		});
		onClose();
	};

	return (
		<AnimalModal
			open={open}
			title={habit ? '编辑习惯' : '添加习惯'}
			centerTitle
			onClose={onClose}
			width={`${COMPACT_MODAL_WIDTH_PX}px`}
			className="htt-habit-management-modal htt-habit-edit-modal htt-compact-animal-modal"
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
					<span className="htt-habit-edit-label">习惯名称</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput value={name} onChange={setName} />
					</div>
				</div>
				<div className="htt-habit-edit-form-row">
					<div className="htt-habit-edit-field">
						<span className="htt-habit-edit-label">类型</span>
						<div className="htt-habit-edit-control htt-habit-edit-control--select">
							<NookSelect
								value={type}
								options={[
									{ value: 'boolean', label: '布尔' },
									{ value: 'numeric', label: '数字' },
								]}
								onChange={setType}
							/>
						</div>
					</div>
					<div className="htt-habit-edit-field">
						<span className="htt-habit-edit-label">单位</span>
						<div className="htt-habit-edit-control htt-habit-edit-control--input">
							<ModalValueInput value={unit} onChange={setUnit} />
						</div>
					</div>
				</div>
			</div>
		</AnimalModal>
	);
}

function openHabitEditModal(
	habit: HabitDefinition | null,
	onSave: (habit: HabitDefinition) => void
): void {
	openModal((close) => (
		<HabitEditDialog open habit={habit} onClose={close} onSave={onSave} />
	));
}

interface HabitManagementDialogProps {
	open: boolean;
	plugin: SeeMePlugin;
	onClose: () => void;
	onSaved: () => void;
}

function HabitManagementDialog({ open, plugin, onClose, onSaved }: HabitManagementDialogProps) {
	const [, setVersion] = useState(0);
	const refresh = () => setVersion((v) => v + 1);
	const habits = plugin.settings.habits;

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-habit-management-list-modal',
		widthPx: HABIT_MANAGEMENT_MODAL_WIDTH_PX,
		formSelector: '.htt-habit-modal-body',
		formMaxWidthPx: undefined,
	});

	const persist = async (next: HabitDefinition[]) => {
		plugin.settings.habits = next;
		await plugin.saveSettings();
		plugin.app.workspace.trigger('seeme:habits-changed');
		onSaved();
		refresh();
	};

	return (
		<AnimalModal
			open={open}
			title="习惯管理"
			centerTitle
			onClose={onClose}
			width={`${HABIT_MANAGEMENT_MODAL_WIDTH_PX}px`}
			footer={null}
			className="htt-habit-management-modal htt-habit-management-list-modal"
		>
			<div className="htt-habit-modal-body">
				<div className="htt-habit-modal-list">
					{habits.map((habit, index) => (
						<div key={habit.name} className="htt-habit-modal-item">
							<span className="htt-habit-modal-item-label">
								<span className="htt-habit-modal-item-title">{habit.name}</span>
								<span className="htt-habit-modal-item-meta">{formatHabitMeta(habit)}</span>
							</span>
							<div className="htt-habit-modal-item-actions">
								<Button
									type="primary"
									size="small"
									onClick={() => {
										openHabitEditModal(habit, async (updated) => {
											const next = [...habits];
											next[index] = updated;
											await persist(next);
											new Notice('习惯已更新');
										});
									}}
								>
									编辑
								</Button>
								<Button
									type="primary"
									size="small"
									danger
									onClick={async () => {
										const next = habits.filter((_, i) => i !== index);
										await persist(next);
										new Notice('习惯已删除');
									}}
								>
									删除
								</Button>
							</div>
						</div>
					))}
				</div>
				<div className="htt-habit-modal-footer">
					<Button
						type="primary"
						size="small"
						onClick={() => {
							openHabitEditModal(null, async (habit) => {
								await persist([...habits, habit]);
								new Notice('习惯已添加');
							});
						}}
					>
						添加习惯
					</Button>
					<Button type="default" size="small" onClick={onClose}>
						关闭
					</Button>
				</div>
			</div>
		</AnimalModal>
	);
}

export function openHabitManagementModal(
	plugin: SeeMePlugin,
	onSaved: () => void
): () => void {
	return openModal((close) => (
		<HabitManagementDialog open plugin={plugin} onClose={close} onSaved={onSaved} />
	));
}
