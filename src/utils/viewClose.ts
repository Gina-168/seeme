import type { App } from 'obsidian';
import { markPluginUnloading } from '../styles/animalIslandUi';
import {
	handleViewCloseWhileDisabling,
	isPluginBeingDisabled,
} from './obsidianSettings';

type UnloadingPlugin = { unloading?: boolean };

/** 视图 onClose 时若插件正在被禁用，尽早标记卸载并记住设置页 */
export function beginViewTeardown(
	app: App,
	pluginId: string,
	plugin?: UnloadingPlugin
): void {
	const disabling = Boolean(plugin?.unloading) || isPluginBeingDisabled(app, pluginId);
	if (!disabling) return;

	if (plugin) plugin.unloading = true;
	markPluginUnloading();
	handleViewCloseWhileDisabling(app, pluginId);
}
