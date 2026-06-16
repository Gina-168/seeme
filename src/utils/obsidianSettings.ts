import type { App } from 'obsidian';

const REOPEN_SETTINGS_TAB_KEY = 'seeme-reopen-settings-tab';
const WANT_SETTINGS_REOPEN_KEY = 'seeme-want-settings-reopen';
const GLOBAL_APP_KEY = '__seemeObsidianApp';

type ObsidianSettingApi = {
	open(): Promise<void> | void;
	openTabById(id: string): unknown;
	activeTab?: { id?: string };
	containerEl?: HTMLElement;
	isOpen?: boolean;
};

type AppWithInternals = App & {
	setting?: ObsidianSettingApi;
	commands?: { executeCommandById?: (id: string) => boolean; listCommands?: () => Array<{ id: string }> };
	plugins?: {
		enabledPlugins?: Set<string> | Record<string, boolean>;
		getPlugin?: (id: string) => unknown;
		plugins?: Record<string, unknown>;
	};
};

/** 插件正在被禁用（视图 onClose 可能早于 onunload） */
export function isPluginBeingDisabled(app: App, pluginId: string): boolean {
	const plugins = (app as AppWithInternals).plugins;
	if (!plugins) return false;

	if (typeof plugins.getPlugin === 'function') {
		const instance = plugins.getPlugin(pluginId);
		if (!instance) return true;
	}

	const enabled = plugins.enabledPlugins;
	if (enabled instanceof Set) return !enabled.has(pluginId);
	if (enabled && typeof enabled === 'object') {
		return !Boolean((enabled as Record<string, boolean>)[pluginId]);
	}
	return false;
}

/** Obsidian 1.12：设置弹窗 DOM 是否可见 */
export function isSettingsModalVisible(): boolean {
	const tabHeader = document.querySelector(
		'.vertical-tab-header-group, .vertical-tabs-outer, .vertical-tab-header'
	);
	if (tabHeader instanceof HTMLElement) {
		const root =
			tabHeader.closest('.modal, .modal-container, .mod-settings') ?? tabHeader.parentElement;
		if (root instanceof HTMLElement && isElementVisible(root)) return true;
	}

	for (const el of Array.from(
		document.querySelectorAll('.modal.mod-settings, .modal-container.mod-settings, .mod-settings')
	)) {
		if (el instanceof HTMLElement && isElementVisible(el)) return true;
	}

	return false;
}

function isElementVisible(el: HTMLElement): boolean {
	const style = window.getComputedStyle(el);
	if (style.display === 'none' || style.visibility === 'hidden') return false;
	const rect = el.getBoundingClientRect();
	return rect.width > 40 && rect.height > 40;
}

/** Obsidian 1.12：设置弹窗是否仍打开（优先内部 API，再回退 DOM） */
export function isSettingsOpenViaApi(app: App): boolean {
	if (isSettingsModalVisible()) return true;

	const setting = (app as AppWithInternals).setting;
	if (setting?.isOpen === true) return true;

	const container = setting?.containerEl;
	if (container?.isConnected) {
		const style = window.getComputedStyle(container);
		if (style.display !== 'none' && style.visibility !== 'hidden') return true;
	}

	if (setting?.activeTab) return true;

	return (
		document.querySelector('.modal.mod-settings') !== null ||
		document.querySelector('.modal-container.mod-settings') !== null
	);
}

/** @deprecated 使用 isSettingsOpenViaApi */
export function isObsidianSettingsOpen(app?: App): boolean {
	if (app) return isSettingsOpenViaApi(app);
	return (
		document.querySelector('.modal.mod-settings') !== null ||
		document.querySelector('.modal-container.mod-settings') !== null ||
		document.querySelector('.mod-settings') !== null
	);
}

function resolveReopenTabId(app: App, pluginId: string): string {
	const setting = (app as AppWithInternals).setting;
	const activeId = setting?.activeTab?.id;
	if (activeId && activeId !== pluginId) return activeId;
	return 'community-plugins';
}

export function markWantSettingsReopen(): void {
	try {
		sessionStorage.setItem(WANT_SETTINGS_REOPEN_KEY, '1');
	} catch {
		// ignore
	}
}

export function consumeWantSettingsReopen(): boolean {
	try {
		const want = sessionStorage.getItem(WANT_SETTINGS_REOPEN_KEY) === '1';
		sessionStorage.removeItem(WANT_SETTINGS_REOPEN_KEY);
		return want;
	} catch {
		return false;
	}
}

export function rememberSettingsTabForReopen(app: App, pluginId: string): void {
	try {
		const tab = isSettingsOpenViaApi(app)
			? resolveReopenTabId(app, pluginId)
			: 'community-plugins';
		sessionStorage.setItem(REOPEN_SETTINGS_TAB_KEY, tab);
		markWantSettingsReopen();
	} catch {
		// ignore
	}
}

export function consumeRememberedSettingsTab(): string | null {
	try {
		const tab = sessionStorage.getItem(REOPEN_SETTINGS_TAB_KEY);
		sessionStorage.removeItem(REOPEN_SETTINGS_TAB_KEY);
		return tab;
	} catch {
		return null;
	}
}

function stashAppForSettingsReopen(app: App): void {
	(window as unknown as Record<string, App>)[GLOBAL_APP_KEY] = app;
}

function getStashedApp(fallback: App): App {
	return (window as unknown as Record<string, App | undefined>)[GLOBAL_APP_KEY] ?? fallback;
}

function findOpenSettingsCommand(app: App): string | null {
	const commands = (app as AppWithInternals).commands;
	if (!commands?.listCommands || !commands.executeCommandById) return null;

	const candidates = commands
		.listCommands()
		.map((cmd) => cmd.id)
		.filter((id) => /open.*setting|setting.*open/i.test(id));

	return candidates[0] ?? null;
}

async function reopenSettingsOnce(app: App, tabId: string): Promise<boolean> {
	if (isObsidianSettingsOpen(app)) return true;

	const appAny = app as AppWithInternals;
	const setting = appAny.setting;

	if (setting?.open) {
		try {
			await Promise.resolve(setting.open());
			setting.openTabById(tabId);
			if (isObsidianSettingsOpen(app)) return true;
		} catch {
			// fall through
		}
	}

	const commandId = findOpenSettingsCommand(app);
	const commandIds = [
		commandId,
		'app:open-settings',
		'settings:open',
		'app:show-settings',
	].filter((id): id is string => Boolean(id));

	for (const id of commandIds) {
		try {
			if (!appAny.commands?.executeCommandById?.(id)) continue;
			await new Promise((resolve) => window.setTimeout(resolve, 150));
			appAny.setting?.openTabById?.(tabId);
			if (isObsidianSettingsOpen(app)) return true;
		} catch {
			// try next
		}
	}

	return isObsidianSettingsOpen(app);
}

/** 插件卸载后重新打开设置（Obsidian 1.12 兜底，定时器不随插件 register 清理） */
export function scheduleReopenSettings(app: App, tabId: string): void {
	stashAppForSettingsReopen(app);
	const delays = [0, 80, 200, 400, 800, 1500, 2500];

	for (const delay of delays) {
		window.setTimeout(() => {
			void reopenSettingsOnce(getStashedApp(app), tabId);
		}, delay);
	}
}

export function handleViewCloseWhileDisabling(app: App, pluginId: string): void {
	if (!isPluginBeingDisabled(app, pluginId)) return;
	rememberSettingsTabForReopen(app, pluginId);
}
