function ChevronLeft() {
	return (
		<svg
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden
		>
			<path d="M14 8l-4 4 4 4" />
		</svg>
	);
}

function ChevronRight() {
	return (
		<svg
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden
		>
			<path d="M10 8l4 4-4 4" />
		</svg>
	);
}

export interface PeriodStepperProps {
	label: string;
	display: string;
	onPrev: () => void;
	onNext: () => void;
	canPrev: boolean;
	canNext: boolean;
	wide?: boolean;
	className?: string;
}

export function PeriodStepper({
	label,
	display,
	onPrev,
	onNext,
	canPrev,
	canNext,
	wide,
	className,
}: PeriodStepperProps) {
	return (
		<div
			className={[
				'htt-period-stepper',
				wide && 'htt-period-stepper--wide',
				className,
			]
				.filter(Boolean)
				.join(' ')}
			aria-label={`${label}选择`}
		>
			<button
				type="button"
				className="htt-period-step-btn"
				onClick={onPrev}
				disabled={!canPrev}
				aria-label={`上一${label}`}
			>
				<ChevronLeft />
			</button>
			<span className="htt-period-step-value">{display}</span>
			<button
				type="button"
				className="htt-period-step-btn"
				onClick={onNext}
				disabled={!canNext}
				aria-label={`下一${label}`}
			>
				<ChevronRight />
			</button>
		</div>
	);
}
