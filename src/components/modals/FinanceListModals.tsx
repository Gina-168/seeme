import { Button } from 'animal-island-ui';
import { Notice } from 'obsidian';
import { useMemo, useState } from 'react';
import { FinanceManager } from '../../modules/finance/manager';
import type SeeMePlugin from '../../main';
import { FinanceRecord } from '../../types';
import { exportFinanceExcelFile } from '../../utils/export';
import { openModal } from '../../react/modalPortal';
import { AnimalModal } from './AnimalModal';
import { ModalValueInput } from './ModalValueInput';
import { openFinanceEditModal } from './financeModalHelpers';
import {
	FINANCE_LIST_COL_COUNT,
	FINANCE_LIST_COLUMN_WIDTHS_PX,
	FINANCE_LIST_MODAL_WIDTH_PX,
	FINANCE_LIST_TABLE_WIDTH_PX,
} from './financeListTableLayout';

function formatTypeLabel(type: FinanceRecord['type']): string {
	return type === 'income' ? '收入' : '支出';
}

function formatAmountCell(record: FinanceRecord): string {
	const value = record.amount.toFixed(2);
	return record.type === 'income' ? `+${value}` : value;
}

function matchesFinanceSearch(record: FinanceRecord, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (!q) return true;
	const haystack = [
		record.date,
		formatTypeLabel(record.type),
		record.category,
		record.amount.toFixed(2),
		record.note ?? '',
	]
		.join(' ')
		.toLowerCase();
	return haystack.includes(q);
}

interface FinanceListDialogProps {
	open: boolean;
	manager: FinanceManager;
	records: FinanceRecord[];
	onClose: () => void;
	onRefresh: () => Promise<void>;
}

function FinanceListDialog({
	open,
	manager,
	records,
	onClose,
	onRefresh,
}: FinanceListDialogProps) {
	const [, setVersion] = useState(0);
	const [searchQuery, setSearchQuery] = useState('');
	const refresh = () => setVersion((v) => v + 1);

	const sorted = useMemo(
		() => [...records].sort((a, b) => b.date.localeCompare(a.date)),
		[records]
	);

	const filtered = useMemo(
		() => sorted.filter((record) => matchesFinanceSearch(record, searchQuery)),
		[sorted, searchQuery]
	);

	const openCreate = () => {
		openFinanceEditModal(null, async (record) => {
			await manager.createRecord(record);
			await onRefresh();
			refresh();
			new Notice('记账记录已添加');
		});
	};

	const openEdit = (record: FinanceRecord) => {
		openFinanceEditModal(record, async (updated) => {
			await manager.saveRecord({ ...record, ...updated, id: record.id });
			await onRefresh();
			refresh();
			new Notice('记账记录已更新');
		});
	};

	const handleDelete = async (record: FinanceRecord) => {
		await manager.deleteRecord(record);
		await onRefresh();
		refresh();
		new Notice('记账记录已删除');
	};

	const handleExport = () => {
		if (records.length === 0) {
			new Notice('暂无记账记录可导出');
			return;
		}
		exportFinanceExcelFile(records);
		new Notice('记账记录已导出');
	};

	return (
		<AnimalModal
			open={open}
			title="记账"
			centerTitle
			onClose={onClose}
			width={FINANCE_LIST_MODAL_WIDTH_PX}
			footer={null}
			className="htt-finance-list-modal htt-finance-list-modal--centered-title"
		>
			{sorted.length > 0 ? (
				<div className="htt-finance-table-toolbar">
					<ModalValueInput
						value={searchQuery}
						onChange={setSearchQuery}
						placeholder="搜索记录"
					/>
				</div>
			) : null}
			<div className="htt-finance-table-wrap">
				{sorted.length === 0 ? (
					<div className="htt-finance-table-empty">暂无记账记录</div>
				) : (
					<table
						className="htt-finance-table"
						style={{
							width: FINANCE_LIST_TABLE_WIDTH_PX,
							tableLayout: 'fixed',
						}}
					>
						<colgroup>
							{FINANCE_LIST_COLUMN_WIDTHS_PX.map((width, index) => (
								<col key={index} style={{ width }} />
							))}
						</colgroup>
						<thead>
							<tr>
								<th>日期</th>
								<th>类型</th>
								<th>类别</th>
								<th>支出</th>
								<th>备注</th>
								<th className="htt-finance-table-actions-head" aria-label="操作">
									操作
								</th>
							</tr>
						</thead>
						<tbody>
							{filtered.length === 0 ? (
								<tr>
									<td colSpan={FINANCE_LIST_COL_COUNT} className="htt-finance-table-no-match">
										无匹配记录
									</td>
								</tr>
							) : (
								filtered.map((record) => (
									<tr key={record.id}>
										<td>{record.date}</td>
										<td>{formatTypeLabel(record.type)}</td>
										<td>{record.category}</td>
										<td
											className={
												record.type === 'income'
													? 'htt-finance-amount-income htt-finance-table-col-amount'
													: 'htt-finance-amount-expense htt-finance-table-col-amount'
											}
										>
											{formatAmountCell(record)}
										</td>
										<td>{record.note || ''}</td>
										<td className="htt-finance-table-actions">
											<Button
												type="primary"
												size="small"
												onClick={() => openEdit(record)}
											>
												编辑
											</Button>
											<Button
												type="primary"
												size="small"
												danger
												onClick={() => void handleDelete(record)}
											>
												删除
											</Button>
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				)}
			</div>
			<div className="htt-finance-table-footer">
				<Button type="primary" size="small" onClick={openCreate}>
					新增记录
				</Button>
				<Button type="default" size="small" onClick={handleExport}>
					导出
				</Button>
				<Button type="default" size="small" onClick={onClose}>
					关闭
				</Button>
			</div>
		</AnimalModal>
	);
}

export function openFinanceListModal(
	plugin: SeeMePlugin,
	manager: FinanceManager,
	records: FinanceRecord[],
	onRefresh: () => Promise<void>
): () => void {
	return openModal((close) => (
		<FinanceListDialog
			open
			manager={manager}
			records={records}
			onClose={close}
			onRefresh={onRefresh}
		/>
	));
}
