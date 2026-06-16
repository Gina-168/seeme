import { ItemView, WorkspaceLeaf } from 'obsidian';
import type SeeMePlugin from '../main';
import { SEEME_RIBBON_ICON } from '../icons/seemeRibbonIcon';
import { TaskMainApp } from '../components/TaskMainApp';
import { ReactViewRoot } from '../react/root';
import { destroyModalHost } from '../react/modalPortal';
import { preserveSettingsOnPluginUnload } from '../utils/preserveSettingsOnUnload';
import { beginViewTeardown } from '../utils/viewClose';

export const TASK_MAIN_VIEW_TYPE = 'seeme-task-view';

export class SeeMeTaskView extends ItemView {
	plugin: SeeMePlugin;
	private reactRoot = new ReactViewRoot();

	constructor(leaf: WorkspaceLeaf, plugin: SeeMePlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return TASK_MAIN_VIEW_TYPE;
	}

	getDisplayText(): string {
		return 'SeeMe';
	}

	getIcon(): string {
		return SEEME_RIBBON_ICON;
	}

	async onOpen() {
		this.contentEl.addClass('htt-plugin-view', 'htt-task-plugin-view');
		this.reactRoot.mount(this.contentEl, <TaskMainApp plugin={this.plugin} />);
	}

	async onClose() {
		beginViewTeardown(this.app, this.plugin.manifest.id, this.plugin);
		preserveSettingsOnPluginUnload(this.app);

		if (this.plugin.unloading) {
			destroyModalHost();
			this.contentEl.empty();
			return;
		}

		this.contentEl.removeClass('htt-plugin-view', 'htt-task-plugin-view');
		this.reactRoot.unmount();
	}
}
