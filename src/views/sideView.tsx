import { ItemView, WorkspaceLeaf } from 'obsidian';
import type SeeMePlugin from '../main';
import { SidePanelApp } from '../components/SidePanelApp';
import { ReactViewRoot } from '../react/root';
import { destroyModalHost } from '../react/modalPortal';
import { preserveSettingsOnPluginUnload } from '../utils/preserveSettingsOnUnload';
import { beginViewTeardown } from '../utils/viewClose';

export const SIDE_PANEL_VIEW_TYPE = 'seeme-side-view';

export class SidePanelView extends ItemView {
	plugin: SeeMePlugin;
	private reactRoot = new ReactViewRoot();

	constructor(leaf: WorkspaceLeaf, plugin: SeeMePlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return SIDE_PANEL_VIEW_TYPE;
	}

	getDisplayText(): string {
		return 'seeme';
	}

	getIcon(): string {
		return 'calendar-heart';
	}

	async onOpen() {
		this.contentEl.addClass('htt-plugin-view', 'htt-side-plugin-view');
		this.reactRoot.mount(this.contentEl, <SidePanelApp plugin={this.plugin} />);
	}

	async onClose() {
		beginViewTeardown(this.app, this.plugin.manifest.id, this.plugin);
		preserveSettingsOnPluginUnload(this.app);

		if (this.plugin.unloading) {
			destroyModalHost();
			this.contentEl.empty();
			return;
		}

		this.contentEl.removeClass('htt-plugin-view', 'htt-side-plugin-view');
		this.reactRoot.unmount();
	}
}
