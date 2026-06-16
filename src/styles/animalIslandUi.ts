import animalIslandCss from 'animal-island-ui/style';
import { ANIMAL_ISLAND_THEME_CSS } from './animalIslandTheme';
import { HABIT_MODAL_CSS } from './habitModalStyles';

const STYLE_ID = 'animal-island-ui-styles';
const BODY_STYLE_ID = 'animal-island-ui-body-styles';
const HABIT_MODAL_STYLE_ID = 'htt-habit-modal-styles';

let viewStyleRefCount = 0;
let modalStylesMounted = false;
let isUnloading = false;

function injectViewStyles(): void {
	if (document.getElementById(STYLE_ID)) return;
	const style = document.createElement('style');
	style.id = STYLE_ID;
	style.textContent =
		animalIslandCss.replace(/:root/g, '.htt-plugin-view') + ANIMAL_ISLAND_THEME_CSS;
	document.head.appendChild(style);
}

function injectModalStyles(): void {
	if (!document.getElementById(BODY_STYLE_ID)) {
		const bodyStyle = document.createElement('style');
		bodyStyle.id = BODY_STYLE_ID;
		bodyStyle.textContent =
			animalIslandCss.replace(/:root/g, 'body') +
			ANIMAL_ISLAND_THEME_CSS.replace(/\.htt-plugin-view/g, 'body');
		document.head.appendChild(bodyStyle);
	}

	let habitModalEl = document.getElementById(HABIT_MODAL_STYLE_ID);
	if (!habitModalEl) {
		habitModalEl = document.createElement('style');
		habitModalEl.id = HABIT_MODAL_STYLE_ID;
		document.head.appendChild(habitModalEl);
	}
	habitModalEl.textContent = HABIT_MODAL_CSS;
}

export function markPluginUnloading(): void {
	isUnloading = true;
}

export function resetPluginUnloadingState(): void {
	isUnloading = false;
}

export function isPluginUnloading(): boolean {
	return isUnloading;
}

/** 任务/侧边栏视图：仅注入 .htt-plugin-view 作用域样式 */
export function ensureViewUiStyles(): void {
	if (isUnloading) return;
	viewStyleRefCount += 1;
	injectViewStyles();
}

export function releaseViewUiStyles(): void {
	if (isUnloading) return;
	viewStyleRefCount = Math.max(0, viewStyleRefCount - 1);
	if (viewStyleRefCount > 0) return;
	document.getElementById(STYLE_ID)?.remove();
}

/** 设置页/习惯管理等 body 弹窗：仅首次挂载时注入 body 样式（样式内容不变） */
export function ensureModalUiStyles(): void {
	if (isUnloading || modalStylesMounted) return;
	modalStylesMounted = true;
	injectModalStyles();
}

/** 插件卸载：移除全部注入样式 */
export function forceCleanupPluginUi(): void {
	isUnloading = true;
	viewStyleRefCount = 0;
	modalStylesMounted = false;
	document.getElementById(STYLE_ID)?.remove();
	document.getElementById(BODY_STYLE_ID)?.remove();
	document.getElementById(HABIT_MODAL_STYLE_ID)?.remove();
}

/** @deprecated 使用 ensureViewUiStyles */
export function ensureAnimalIslandUiStyles(): void {
	ensureViewUiStyles();
	ensureModalUiStyles();
}

/** @deprecated 使用 releaseViewUiStyles；不再移除 body 弹窗样式 */
export function removeAnimalIslandUiStyles(): void {
	releaseViewUiStyles();
}
