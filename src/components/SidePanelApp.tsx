import { useEffect } from 'react';
import type SeeMePlugin from '../main';
import { ensureViewUiStyles, releaseViewUiStyles } from '../styles/animalIslandUi';
import { useMobileLayout } from '../utils/mobile';
import { MobileLayoutProvider } from './MobileLayoutContext';
import { SideMobileTabLayout } from './SideMobileTabLayout';
import { SidePanelLayout } from './SidePanelLayout';

interface SidePanelAppProps {
	plugin: SeeMePlugin;
}

export function SidePanelApp({ plugin }: SidePanelAppProps) {
	const isMobile = useMobileLayout();

	useEffect(() => {
		ensureViewUiStyles();
		return () => releaseViewUiStyles();
	}, []);

	return (
		<MobileLayoutProvider value={isMobile}>
			<div className={`htt-side-container${isMobile ? ' htt-side-container--mobile' : ''}`}>
				{isMobile ? (
					<SideMobileTabLayout plugin={plugin} />
				) : (
					<SidePanelLayout plugin={plugin} />
				)}
			</div>
		</MobileLayoutProvider>
	);
}
