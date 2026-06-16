/**
 * 动森 / Nook 主配色（参考 acnh.creamywave.studio）
 * 所有 token 作用域限定在 .htt-plugin-view（任务主视图与侧边栏共用）
 * 背景与文字优先跟随 Obsidian 主题变量，保留 Nook 品牌色作为点缀
 * Nunito 字体由 animal-island-ui 内置 @font-face 提供，勿在此使用 @import（须置顶且会触发控制台警告）
 */
export const ANIMAL_ISLAND_THEME_CSS = `
.htt-plugin-view {
  --animal-primary-color: #19c8b9;
  --animal-primary-color-hover: #3dd4c6;
  --animal-primary-color-active: #50b9ab;
  --animal-primary-color-bg: #e6f9f6;
  --animal-success-color: #6fba2c;
  --animal-warning-color: #f5c31c;
  --animal-error-color: #e05a5a;
  --animal-text-color: var(--text-normal, #794f27);
  --animal-text-color-secondary: var(--text-muted, #9f927d);
  --animal-text-color-muted: var(--text-muted, #794f27);
  --animal-border-color: var(--background-modifier-border-hover, #aaa69d);
  --animal-border-color-light: var(--background-modifier-border, #e8e2d6);
  --htt-app-bg: var(--background-primary, #f8f8f0);
  --animal-bg-color: var(--background-primary, #f8f8f0);
  --animal-bg-color-secondary: var(--background-secondary, #f0e8d8);
  --animal-font-family: Nunito, "Noto Sans SC", "Zen Maru Gothic", "HarmonyOS Sans SC",
    "MiSans", -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;

  /* ── Nook 主配色图 ── */
  --nook-brand-primary: #f3d369;
  --nook-brand-primary-shadow: #c09c24;
  --nook-brand-ink: #4d3906;
  --nook-brand-ink-muted: rgba(147, 134, 102, 0.7);
  --nook-receipt-paper: var(--background-primary, #ffffff);
  --nook-receipt-ink: var(--text-normal, #3a2e20);
  --nook-receipt-brand: var(--text-normal, #3a2e20);
  --nook-receipt-change: #50b163;
  --nook-receipt-border: var(--text-normal, #3a2e20);
  --nook-app-bg: var(--background-primary, #f8f8f0);
  --nook-app-surface: var(--background-primary, #ffffff);
  --nook-app-border: var(--background-modifier-border, #e8dfcc);
  --nook-app-border-focus: #c09c24;
  --nook-app-text-primary: var(--text-normal, #3a2e20);
  --nook-app-text-secondary: var(--text-muted, rgba(147, 134, 102, 0.7));
  --nook-app-text-footer: var(--text-faint, #9a9a9a);
  --nook-at-limit: #d14b4b;
  --color-bg: var(--background-modifier-hover, #dbead8);
  --color-container-bg-primary: transparent;
  --color-container-bg-secondary: var(--background-secondary-alt, var(--background-secondary, #f5ebca));
  --color-interactive: #50b163;
  --color-interactive-hover: #3c894c;
  --color-brand: #50b163;
  --color-sub-interactive: var(--background-modifier-hover, #dbead8);
  --color-btn-light: var(--background-modifier-form-field, #edf1e7);
  --color-display: var(--background-primary, #ffffff);
  --color-placeholder: var(--text-muted, rgb(147 134 102 / 0.7));
  --color-divider: var(--background-modifier-border, rgb(77 57 6 / 0.1));

  /* ── 插件内别名（习惯面板等组件引用）── */
  --htt-nook-text-primary: var(--nook-app-text-primary);
  --htt-nook-text-secondary: var(--nook-app-text-secondary);
  --htt-nook-interactive: var(--color-interactive);
  --htt-nook-interactive-hover: var(--color-interactive-hover);
  --htt-nook-border: var(--nook-app-border);
  --htt-nook-surface: var(--color-container-bg-secondary);
  --htt-nook-app-bg: var(--nook-app-bg);
  --htt-nook-app-surface: var(--nook-app-surface);
  --htt-nook-container-primary: var(--color-container-bg-primary);
  --htt-nook-divider: var(--color-divider);
  --htt-nook-radius: 0.5rem;
  --htt-nook-sub-interactive: var(--color-sub-interactive);
  --htt-nook-brand-primary: var(--nook-brand-primary);
  --htt-nook-brand-shadow: var(--nook-brand-primary-shadow);
  --htt-nook-display-on-brand: var(--color-display);
  --htt-nook-today: #9b7be8;

  font-family: var(--animal-font-family) !important;
  color: var(--animal-text-color);
  background: transparent;
}

.htt-plugin-view * {
  font-family: inherit;
}
`;
