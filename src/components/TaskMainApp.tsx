import { useEffect, useRef, useState } from 'react';
import type SeeMePlugin from '../main';
import {
	ensureModalUiStyles,
	ensureViewUiStyles,
	releaseViewUiStyles,
} from '../styles/animalIslandUi';
import { useMobileLayout } from '../utils/mobile';
import { useMobileKeyboardViewport } from '../utils/useMobileVisualViewport';
import { MobileLayoutProvider } from './MobileLayoutContext';
import { MobileSearchViewportProvider } from './MobileSearchViewportContext';
import { TaskPanel } from './TaskPanel';

interface TaskMainAppProps {
	plugin: SeeMePlugin;
}

export function TaskMainApp({ plugin }: TaskMainAppProps) {
	const isMobile = useMobileLayout();
	const containerRef = useRef<HTMLDivElement | null>(null);
	const pluginRootRef = useRef<HTMLElement | null>(null);
	const [searchViewportActive, setSearchViewportActive] = useState(false);

	const bindContainerRef = (node: HTMLDivElement | null) => {
		containerRef.current = node;
		pluginRootRef.current =
			node?.closest('.htt-task-plugin-view') ?? node?.parentElement ?? null;
	};

	useMobileKeyboardViewport(
		pluginRootRef,
		isMobile && searchViewportActive,
	);

	useEffect(() => {
		ensureViewUiStyles();
		ensureModalUiStyles();
		return () => releaseViewUiStyles();
	}, []);

	return (
		<MobileLayoutProvider value={isMobile}>
			<MobileSearchViewportProvider setSearchViewportActive={setSearchViewportActive}>
				<div
					ref={bindContainerRef}
					className={`htt-main-container htt-task-main${isMobile ? ' htt-main-container--mobile' : ''}`}
				>
					<TaskPanel plugin={plugin} />
				</div>
			</MobileSearchViewportProvider>
		</MobileLayoutProvider>
	);
}
