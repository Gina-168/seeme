/** Canvas cannot use CSS variables — resolve Nook theme colors from the plugin view root. */
export class HabitThemeColors {
	private readonly scope: HTMLElement;

	constructor(root: HTMLElement) {
		this.scope = root.closest('.htt-plugin-view') ?? root;
	}

	get empty(): string {
		return this.resolve('--htt-nook-sub-interactive', '#dbead8');
	}

	get border(): string {
		return this.resolve('--htt-nook-border', '#e8dfcc');
	}

	get accent(): string {
		return this.resolve('--htt-nook-interactive', '#50b163');
	}

	get textMuted(): string {
		return this.resolve('--htt-nook-text-secondary', 'rgba(147, 134, 102, 0.7)');
	}

	/** 年视图：未打卡格子 */
	get yearEmpty(): string {
		return this.resolve('--nook-receipt-paper', '#ffffff');
	}

	/** 年视图：月份 / 星期标签 */
	get yearLabel(): string {
		return this.resolve('--htt-nook-text-secondary', 'rgba(147, 134, 102, 0.7)');
	}

	booleanDone(alpha = 0.9): string {
		return withAlpha(this.resolve('--htt-nook-interactive', '#50b163'), alpha);
	}

	/** 年视图打卡格：更浅的 Nook 绿 */
	booleanDoneSoft(): string {
		return withAlpha(this.resolve('--htt-nook-interactive', '#50b163'), 0.42);
	}

	numericDone(ratio: number): string {
		const alpha = 0.25 + Math.min(1, Math.max(0, ratio)) * 0.75;
		return withAlpha(this.resolve('--htt-nook-interactive', '#50b163'), alpha);
	}

	paddingDay(): string {
		return this.resolve('--htt-nook-app-surface', '#ffffff');
	}

	private resolve(varName: string, fallback: string): string {
		let el: HTMLElement | null = this.scope;
		while (el) {
			const value = getComputedStyle(el).getPropertyValue(varName).trim();
			if (value) return value;
			el = el.parentElement;
		}
		return fallback;
	}
}

function withAlpha(color: string, alpha: number): string {
	const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
	if (hex) {
		let h = hex[1]!;
		if (h.length === 3) {
			h = h.split('').map((c) => c + c).join('');
		}
		const r = Number.parseInt(h.slice(0, 2), 16);
		const g = Number.parseInt(h.slice(2, 4), 16);
		const b = Number.parseInt(h.slice(4, 6), 16);
		return `rgba(${r}, ${g}, ${b}, ${alpha})`;
	}

	const rgb = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
	if (rgb) {
		return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
	}

	return color;
}
