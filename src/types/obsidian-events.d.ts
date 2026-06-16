import 'obsidian';

export interface HabitMonthLayoutPayload {
	contentHeight: number;
	active: boolean;
}

declare module 'obsidian' {
	interface Workspace {
		on(name: 'seeme:settings-changed', callback: () => void): EventRef;
		on(name: 'seeme:tasks-changed', callback: () => void): EventRef;
		on(name: 'seeme:habits-changed', callback: () => void): EventRef;
		on(name: 'seeme:habit-records-changed', callback: () => void): EventRef;
		on(name: 'htt:habit-month-layout', callback: (payload: HabitMonthLayoutPayload) => void): EventRef;
		on(name: 'htt:habit-month-row-unlock', callback: () => void): EventRef;
		trigger(name: 'seeme:settings-changed'): void;
		trigger(name: 'seeme:tasks-changed'): void;
		trigger(name: 'seeme:habits-changed'): void;
		trigger(name: 'seeme:habit-records-changed'): void;
		trigger(name: 'htt:habit-month-layout', payload: HabitMonthLayoutPayload): void;
		trigger(name: 'htt:habit-month-row-unlock'): void;
	}
}
