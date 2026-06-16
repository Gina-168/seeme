import type { CSSProperties, ReactNode } from 'react';

interface PanelSectionProps {
	children: ReactNode;
	className?: string;
	title?: string;
	style?: CSSProperties;
}

export function PanelSection({ children, className, title, style }: PanelSectionProps) {
	return (
		<div
			className={['htt-section-block', className].filter(Boolean).join(' ')}
			style={style}
		>
			{title && <h4 className="htt-section-title">{title}</h4>}
			{children}
		</div>
	);
}
