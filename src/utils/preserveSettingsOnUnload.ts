import type { App, WorkspaceLeaf } from 'obsidian';
import { TASK_MAIN_VIEW_TYPE } from '../views/mainView';
import { SIDE_PANEL_VIEW_TYPE } from '../views/sideView';

export const SEEME_VIEW_TYPES = [TASK_MAIN_VIEW_TYPE, SIDE_PANEL_VIEW_TYPE] as const;
const SEEME_VIEWS = new Set<string>(SEEME_VIEW_TYPES);

function findNonSeeMeLeaf(app: App): WorkspaceLeaf | null {
	const { workspace } = app;
	let fallback: WorkspaceLeaf | null = null;

	workspace.iterateAllLeaves((leaf) => {
		if (fallback) return;
		const type = leaf.view?.getViewType();
		if (type && !SEEME_VIEWS.has(type)) {
			fallback = leaf;
		}
	});

	if (fallback) return fallback;

	for (const type of ['markdown', 'empty'] as const) {
		const leaves = workspace.getLeavesOfType(type);
		if (leaves[0]) return leaves[0]!;
	}

	return workspace.getMostRecentLeaf(workspace.rootSplit);
}

export function hasSeeMeWorkspaceLeaves(app: App): boolean {
	return SEEME_VIEW_TYPES.some((type) => app.workspace.getLeavesOfType(type).length > 0);
}

export function hasSeeMeOpenUi(app: App): boolean {
	return hasSeeMeWorkspaceLeaves(app) || document.getElementById('htt-modal-host') !== null;
}

/**
 * 同步拆掉工作区里的 SeeMe 视图。
 * onunload / 禁用前必须同步执行，异步 detach 来不及在插件卸载前完成。
 */
export function detachSeeMeWorkspaceLeaves(app: App): void {
	preserveSettingsOnPluginUnload(app);

	const leaves: WorkspaceLeaf[] = [];
	app.workspace.iterateAllLeaves((leaf) => {
		const type = leaf.view?.getViewType();
		if (type && SEEME_VIEWS.has(type)) leaves.push(leaf);
	});

	for (const leaf of leaves) {
		try {
			leaf.detach();
		} catch {
			// ignore
		}
	}

	for (const type of SEEME_VIEW_TYPES) {
		app.workspace.detachLeavesOfType(type);
	}
}

/**
 * Obsidian 在禁用插件时，若工作区仍聚焦该插件视图会连带关闭设置。
 * 将 activeLeaf 切到其他标签，且不抢设置弹窗焦点。
 */
export function preserveSettingsOnPluginUnload(app: App): void {
	const { workspace } = app;
	const active = workspace.activeLeaf;
	if (!active?.view) return;

	if (!SEEME_VIEWS.has(active.view.getViewType())) return;

	const fallback = findNonSeeMeLeaf(app);
	if (!fallback || fallback === active) return;

	workspace.setActiveLeaf(fallback, { focus: false });
}
