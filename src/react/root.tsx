import { createRoot, Root } from 'react-dom/client';
import type { ReactElement } from 'react';

export class ReactViewRoot {
	private root: Root | null = null;

	mount(container: HTMLElement, element: ReactElement): void {
		this.unmount();
		container.empty();
		this.root = createRoot(container);
		this.root.render(element);
	}

	unmount(): void {
		this.root?.unmount();
		this.root = null;
	}
}
