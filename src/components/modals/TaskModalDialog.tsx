import { Button, Checkbox, Icon } from 'animal-island-ui';
import { Notice } from 'obsidian';
import { useCallback, useEffect, useState } from 'react';
import {
	makeTaskId,
	DEFAULT_TASK_PRIORITY,
	TASK_CATEGORIES,
	TASK_PRIORITIES,
	TASK_STATUSES,
} from '../../modules/tasks/constants';
import { TaskCreateDefaults, TaskRecord, TaskStatus } from '../../types';
import { NookCalendarPicker } from '../NookCalendarPicker';
import { NookSelect } from '../NookSelect';
import { NookTimePicker } from '../NookTimePicker';
import { AnimalModal } from './AnimalModal';
import { ModalValueInput } from './ModalValueInput';
import {
	TASK_MODAL_FORM_MAX_WIDTH_PX,
	TASK_MODAL_WIDTH_PX,
	useCompactAnimalModalLayout,
} from './useCompactAnimalModalLayout';
import { useMobileLayout } from '../../utils/mobile';

interface TaskModalDialogProps {
	open: boolean;
	task: TaskRecord | null;
	createDefaults?: TaskCreateDefaults;
	forcedParentId?: string;
	onClose: () => void;
	onSave: (task: Omit<TaskRecord, 'created' | 'updated'> & { id: string }) => void;
	onDelete?: () => void;
}

function todayIso(): string {
	return new Date().toISOString().slice(0, 10);
}

function inferAllDay(task: TaskRecord | null): boolean {
	if (!task) return false;
	return !task.startTime && !task.endTime;
}

function TaskModalTitle({ editing }: { editing: boolean }) {
	return (
		<span className="htt-modal-title-with-icon">
			<Icon item={16} size={24} className="htt-modal-title-icon" />
			<span className="htt-modal-title-text">{editing ? '编辑任务' : '添加任务'}</span>
		</span>
	);
}

export function TaskModalDialog({
	open,
	task,
	createDefaults,
	forcedParentId,
	onClose,
	onSave,
	onDelete,
}: TaskModalDialogProps) {
	const [title, setTitle] = useState(task?.title ?? '');
	const [taskId, setTaskId] = useState(task?.id ?? makeTaskId());
	const [start, setStart] = useState(
		task?.start ?? createDefaults?.start ?? todayIso(),
	);
	const [startTime, setStartTime] = useState(
		task?.startTime ?? createDefaults?.startTime ?? '',
	);
	const [end, setEnd] = useState(
		task?.end ??
			task?.due ??
			task?.start ??
			createDefaults?.end ??
			createDefaults?.start ??
			todayIso(),
	);
	const [endTime, setEndTime] = useState(task?.endTime ?? createDefaults?.endTime ?? '');
	const [allDay, setAllDay] = useState(() => {
		if (task) return inferAllDay(task);
		if (createDefaults?.allDay != null) return createDefaults.allDay;
		return false;
	});
	const [priority, setPriority] = useState<TaskRecord['priority']>(
		task?.priority ?? DEFAULT_TASK_PRIORITY,
	);
	const [category, setCategory] = useState(task?.category ?? '');
	const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo');
	const [tags, setTags] = useState(task?.tags?.join(', ') ?? '');
	const [deleteConfirm, setDeleteConfirm] = useState(false);
	const isEditing = task != null;
	const isMobile = useMobileLayout();

	useEffect(() => {
		if (!open) return;
		setTitle(task?.title ?? '');
		setTaskId(task?.id ?? makeTaskId());
		setStart(task?.start ?? createDefaults?.start ?? todayIso());
		setStartTime(task?.startTime ?? createDefaults?.startTime ?? '');
		setEnd(
			task?.end ??
				task?.due ??
				task?.start ??
				createDefaults?.end ??
				createDefaults?.start ??
				todayIso(),
		);
		setEndTime(task?.endTime ?? createDefaults?.endTime ?? '');
		if (task) {
			setAllDay(inferAllDay(task));
		} else if (createDefaults?.allDay != null) {
			setAllDay(createDefaults.allDay);
		} else {
			setAllDay(false);
		}
		setPriority(task?.priority ?? DEFAULT_TASK_PRIORITY);
		setCategory(task?.category ?? '');
		setStatus(task?.status ?? 'todo');
		setTags(task?.tags?.join(', ') ?? '');
		setDeleteConfirm(false);
	}, [open, task, createDefaults]);

	useCompactAnimalModalLayout(open, {
		rootSelector: '.htt-task-record-modal',
		widthPx: isMobile ? Math.min(window.innerWidth - 24, TASK_MODAL_WIDTH_PX) : TASK_MODAL_WIDTH_PX,
		formSelector: '.htt-task-edit-form',
		formMaxWidthPx: isMobile ? Math.min(window.innerWidth - 48, 480) : TASK_MODAL_FORM_MAX_WIDTH_PX,
		formFitContent: !isMobile,
	});

	const handleStartChange = useCallback(
		(date: string) => {
			setStart(date);
			if (!allDay) {
				setEnd(date);
			} else if (!end || end < date) {
				setEnd(date);
			}
		},
		[allDay, end],
	);

	const handleAllDayToggle = useCallback(
		(values: Array<string | number>) => {
			const next = values.includes('allDay');
			setAllDay(next);
			if (next) {
				setStartTime('');
				setEndTime('');
				if (!end) setEnd(start);
			} else {
				setEnd(start);
			}
		},
		[end, start],
	);

	const handleSave = () => {
		if (!title.trim()) {
			new Notice('请填写任务标题');
			return;
		}
		if (!taskId.trim()) {
			new Notice('请填写任务 ID');
			return;
		}

		const endDate = allDay ? end || start : start;

		onSave({
			id: taskId.trim(),
			title: title.trim(),
			status,
			start: start || undefined,
			startTime: allDay ? undefined : startTime || undefined,
			end: endDate || undefined,
			endTime: allDay ? undefined : endTime || undefined,
			due: endDate || undefined,
			priority,
			category: category ? (category as TaskRecord['category']) : undefined,
			tags: tags
				.split(',')
				.map((tag) => tag.trim())
				.filter(Boolean),
			parent: task?.parent ?? forcedParentId ?? undefined,
		});
		onClose();
	};

	const handleClose = () => {
		setDeleteConfirm(false);
		onClose();
	};

	const handleConfirmDelete = () => {
		onDelete?.();
	};

	return (
		<AnimalModal
			open={open}
			title={<TaskModalTitle editing={isEditing} />}
			centerTitle
			onClose={handleClose}
			width={isMobile ? 'min(100vw - 24px, 520px)' : `${TASK_MODAL_WIDTH_PX}px`}
			className={`htt-task-modal htt-task-record-modal${isMobile ? ' htt-task-record-modal--mobile' : ''}`}
			footer={
				<div className="htt-modal-footer-center">
					{deleteConfirm ? (
						<>
							<Button
								type="default"
								size={isMobile ? 'middle' : 'small'}
								onClick={() => setDeleteConfirm(false)}
							>
								返回
							</Button>
							<Button type="primary" size={isMobile ? 'middle' : 'small'} onClick={handleConfirmDelete}>
								确认删除
							</Button>
						</>
					) : (
						<>
							{isEditing && onDelete ? (
								<Button
									type="default"
									size={isMobile ? 'middle' : 'small'}
									onClick={() => setDeleteConfirm(true)}
								>
									删除
								</Button>
							) : null}
							<Button type="default" size={isMobile ? 'middle' : 'small'} onClick={handleClose}>
								取消
							</Button>
							<Button type="primary" size={isMobile ? 'middle' : 'small'} onClick={handleSave}>
								保存
							</Button>
						</>
					)}
				</div>
			}
		>
			{deleteConfirm ? (
				<div className="htt-task-delete-confirm">
					确定删除任务「{title.trim() || '未命名'}」吗？此操作不可撤销。
				</div>
			) : null}
			<div className="htt-habit-edit-form htt-task-edit-form">
				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">标题：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput value={title} placeholder="标题" onChange={setTitle} />
					</div>
				</div>

				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">任务 ID：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput
							value={taskId}
							placeholder="task-xxx"
							disabled={isEditing}
							onChange={setTaskId}
						/>
					</div>
				</div>

				<div className="htt-habit-edit-field htt-habit-edit-field--full htt-task-date-row">
					<span className="htt-habit-edit-label">开始日期：</span>
					<div className="htt-task-date-field-body">
						<div className="htt-habit-edit-control htt-habit-edit-control--calendar">
							<NookCalendarPicker value={start} onChange={handleStartChange} />
						</div>
						<div className="htt-task-allday-check">
							<Checkbox
								size="small"
								direction="horizontal"
								value={allDay ? ['allDay'] : []}
								options={[{ label: '全天', value: 'allDay' }]}
								onChange={handleAllDayToggle}
							/>
						</div>
					</div>
				</div>

				{allDay ? (
					<div className="htt-habit-edit-field htt-habit-edit-field--full htt-task-date-row">
						<span className="htt-habit-edit-label">结束日期：</span>
						<div className="htt-habit-edit-control htt-habit-edit-control--calendar">
							<NookCalendarPicker value={end || start} onChange={setEnd} />
						</div>
					</div>
				) : (
					<div className="htt-habit-edit-form-row htt-task-time-row">
						<span className="htt-habit-edit-label">开始时间：</span>
						<div className="htt-habit-edit-control htt-habit-edit-control--time">
							<NookTimePicker value={startTime} onChange={setStartTime} />
						</div>
						<span className="htt-habit-edit-label">结束时间：</span>
						<div className="htt-habit-edit-control htt-habit-edit-control--time">
							<NookTimePicker value={endTime} onChange={setEndTime} />
						</div>
					</div>
				)}

				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">分类：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--select">
						<NookSelect
							value={category}
							options={[
								{ value: '', label: '未分类' },
								...TASK_CATEGORIES.map((c) => ({ value: c, label: c })),
							]}
							onChange={setCategory}
						/>
					</div>
				</div>

				<div className="htt-habit-edit-form-row htt-task-meta-row">
					<span className="htt-habit-edit-label">优先级：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--select">
						<NookSelect
							value={priority ?? DEFAULT_TASK_PRIORITY}
							options={TASK_PRIORITIES.map((p) => ({
								value: p.id,
								label: p.label,
							}))}
							onChange={(value) => setPriority(value as TaskRecord['priority'])}
						/>
					</div>
					<span className="htt-habit-edit-label">状态：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--select">
						<NookSelect
							value={status}
							options={TASK_STATUSES.map((s) => ({
								value: s.id,
								label: s.label,
							}))}
							onChange={(value) => setStatus(value as TaskStatus)}
						/>
					</div>
				</div>

				<div className="htt-habit-edit-field htt-habit-edit-field--full">
					<span className="htt-habit-edit-label">标签：</span>
					<div className="htt-habit-edit-control htt-habit-edit-control--input">
						<ModalValueInput
							value={tags}
							placeholder="逗号分隔"
							onChange={setTags}
						/>
					</div>
				</div>
			</div>
		</AnimalModal>
	);
}
