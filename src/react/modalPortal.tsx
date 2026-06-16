import { Fragment, useSyncExternalStore, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ensureModalUiStyles } from '../styles/animalIslandUi';

type ModalEntry = {
	id: number;
	node: ReactElement;
};

let entries: ModalEntry[] = [];
let nextId = 0;
let root: Root | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

function getSnapshot(): ModalEntry[] {
	return entries;
}

function emit(): void {
	listeners.forEach((listener) => listener());
}

function ModalHost() {
	const stack = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
	return (
		<>
			{stack.map((entry) => (
				<Fragment key={entry.id}>{entry.node}</Fragment>
			))}
		</>
	);
}

function ensureHost(): void {
	ensureModalUiStyles();
	if (root) return;

	const host = document.createElement('div');
	host.id = 'htt-modal-host';
	document.body.appendChild(host);
	root = createRoot(host);
	root.render(<ModalHost />);
}

/** 插件卸载时销毁 body 上的弹窗宿主（仅卸载 React，不移除 DOM 节点） */
export function destroyModalHost(): void {
	entries = [];
	emit();
	root?.unmount();
	root = null;

	const host = document.getElementById('htt-modal-host');
	if (!host) return;
	host.replaceChildren();
	host.style.display = 'none';
}

/** Mount a React modal; returns dispose. Supports stacking (e.g. edit inside management). */
export function openModal(render: (close: () => void) => ReactElement): () => void {
	ensureHost();
	const id = nextId++;
	const close = () => {
		entries = entries.filter((entry) => entry.id !== id);
		emit();
	};

	entries = [...entries, { id, node: render(close) }];
	emit();
	return close;
}
