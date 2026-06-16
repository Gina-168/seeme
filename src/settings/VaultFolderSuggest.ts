import { AbstractInputSuggest, App } from 'obsidian';
import {
	collectVaultFolderPaths,
	filterFolderPaths,
	formatFolderPathLabel,
	folderPathFromPicker,
} from '../utils/vaultFolders';

export class VaultFolderSuggest extends AbstractInputSuggest<string> {
	private folders: string[];
	private onPick?: (path: string) => void;

	constructor(app: App, inputEl: HTMLInputElement, onPick?: (path: string) => void) {
		super(app, inputEl);
		this.folders = collectVaultFolderPaths(app);
		this.onPick = onPick;
		this.limit = 50;
	}

	getSuggestions(query: string): string[] {
		return filterFolderPaths(this.folders, query, this.limit);
	}

	renderSuggestion(folder: string, el: HTMLElement): void {
		el.setText(formatFolderPathLabel(folder));
	}

	selectSuggestion(folder: string, evt: MouseEvent | KeyboardEvent): void {
		const value = folderPathFromPicker(folder);
		this.setValue(value);
		this.close();
		this.onPick?.(value);
	}
}
