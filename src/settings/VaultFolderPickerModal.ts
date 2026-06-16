import { App, FuzzySuggestModal } from 'obsidian';
import {
	collectVaultFolderPaths,
	formatFolderPathLabel,
	folderPathFromPicker,
} from '../utils/vaultFolders';

export class VaultFolderPickerModal extends FuzzySuggestModal<string> {
	private readonly folders: string[];
	private readonly onChoose: (path: string) => void;

	constructor(app: App, onChoose: (path: string) => void) {
		super(app);
		this.folders = collectVaultFolderPaths(app);
		this.onChoose = onChoose;
	}

	getItems(): string[] {
		return this.folders;
	}

	getItemText(item: string): string {
		return formatFolderPathLabel(item);
	}

	onChooseItem(item: string, _evt: MouseEvent | KeyboardEvent): void {
		this.onChoose(folderPathFromPicker(item));
	}
}
