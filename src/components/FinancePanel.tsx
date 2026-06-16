import { Button, Wallet } from 'animal-island-ui';

import { EventRef, TAbstractFile, TFile } from 'obsidian';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type SeeMePlugin from '../main';

import { FinanceManager } from '../modules/finance/manager';

import { FinanceRecord } from '../types';

import { formatFinanceBalance } from '../utils/financeFormat';

import { FinanceListModal } from '../views/financeListModal';

interface FinancePanelProps {

	plugin: SeeMePlugin;

}



export function FinancePanel({ plugin }: FinancePanelProps) {

	const manager = useMemo(() => new FinanceManager(plugin.app, plugin), [plugin]);

	const [records, setRecords] = useState<FinanceRecord[]>([]);



	const loadRecords = useCallback(async () => {

		setRecords(await manager.getRecords());

	}, [manager]);



	useEffect(() => {

		void loadRecords();

	}, [loadRecords]);



	useEffect(() => {

		const folder = plugin.settings.financeFolderPath.replace(/\\/g, '/');

		const onVaultChange = (file: TAbstractFile) => {

			if (file instanceof TFile && file.path.startsWith(folder)) {

				void loadRecords();

			}

		};

		const refs: EventRef[] = [

			plugin.app.vault.on('modify', onVaultChange),

			plugin.app.vault.on('create', onVaultChange),

			plugin.app.vault.on('delete', onVaultChange),

		];

		const settingsRef = plugin.app.workspace.on('seeme:settings-changed', () => void loadRecords());

		return () => {

			refs.forEach((ref) => plugin.app.vault.offref(ref));

			plugin.app.workspace.offref(settingsRef);

		};

	}, [plugin, loadRecords]);



	const balance = useMemo(

		() =>

			records.reduce(

				(sum, record) => sum + (record.type === 'income' ? record.amount : -record.amount),

				0

			),

		[records]

	);



	const openFinanceList = () => {

		new FinanceListModal(plugin, manager, records, loadRecords).open();

	};



	return (

		<div className="htt-finance-content">

			<div className="htt-section-header htt-finance-header-row">

				<Button

					type="default"

					size="small"

					className="htt-finance-title-btn"

					onClick={openFinanceList}

					title="查看记账记录"

				>

					记账

				</Button>

				<Wallet

					size="small"

					value={formatFinanceBalance(balance)}

					className="htt-finance-wallet"

				/>

			</div>

		</div>

	);

}


