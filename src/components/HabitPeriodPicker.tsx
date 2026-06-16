import { useCallback } from 'react';
import { PeriodStepper } from './PeriodStepper';

interface HabitPeriodPickerBaseProps {
	className?: string;
}

interface YearMonthPickerProps extends HabitPeriodPickerBaseProps {
	mode: 'year-month';
	year: number;
	month: number;
	onChange: (year: number, month: number) => void;
}

interface YearPickerProps extends HabitPeriodPickerBaseProps {
	mode: 'year';
	year: number;
	onChange: (year: number) => void;
}

export type HabitPeriodPickerProps = YearMonthPickerProps | YearPickerProps;

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

function clampYear(year: number): number {
	return Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
}

export function HabitPeriodPicker(props: HabitPeriodPickerProps) {
	const stepYear = useCallback(
		(delta: number) => {
			if (props.mode !== 'year') return;
			props.onChange(clampYear(props.year + delta));
		},
		[props]
	);

	const stepMonth = useCallback(
		(delta: number) => {
			if (props.mode !== 'year-month') return;
			let { year, month } = props;
			month += delta;
			if (month < 1) {
				month = 12;
				year = clampYear(year - 1);
			} else if (month > 12) {
				month = 1;
				year = clampYear(year + 1);
			}
			props.onChange(year, month);
		},
		[props]
	);

	const rootClass = ['htt-period-picker-root', props.className].filter(Boolean).join(' ');

	if (props.mode === 'year-month') {
		const atMin = props.year <= MIN_YEAR && props.month <= 1;
		const atMax = props.year >= MAX_YEAR && props.month >= 12;

		return (
			<div className={rootClass}>
				<PeriodStepper
					label="月"
					display={`${props.year}年 ${props.month}月`}
					wide
					canPrev={!atMin}
					canNext={!atMax}
					onPrev={() => stepMonth(-1)}
					onNext={() => stepMonth(1)}
				/>
			</div>
		);
	}

	return (
		<div className={rootClass}>
			<PeriodStepper
				label="年"
				display={`${props.year}年`}
				canPrev={props.year > MIN_YEAR}
				canNext={props.year < MAX_YEAR}
				onPrev={() => stepYear(-1)}
				onNext={() => stepYear(1)}
			/>
		</div>
	);
}
